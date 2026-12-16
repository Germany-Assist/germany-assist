import { Op } from "sequelize";
import { randomUUID } from "node:crypto";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import {
  AUDIT_LOGS_CONSTANTS,
  NOTIFICATION_EVENTS,
} from "../../configs/constants.js";
import disputeRepository from "./dispute.repository.js";
import notificationQueue from "../../jobs/queues/notification.queue.js";
import auditLogsRepository from "../auditLogs/auditLogs.repository.js";
import escrowService from "../../services/escrow.service.js";
import refundService from "../../services/refund.service.js";
import {
  uploadAttachments,
  validateAttachments,
} from "../../utils/attachment.util.js";
import { errorLogger } from "../../utils/loggers.js";
import { maskContactInfo } from "../../utils/contactMask.util.js";
import { DISPUTE_RESPONSE_DAYS } from "../../configs/serverConfig.js";
import { orderAmountCents } from "../../utils/money.util.js";

const MAX_TOTAL_ATTACHMENTS = 10;

function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * 24 * 60 * 60 * 1000);
}

function historyEvent(type, actor, extra = {}) {
  return {
    id: randomUUID(),
    type,
    actor,
    at: new Date().toISOString(),
    ...extra,
  };
}

function normalizeHistory(history) {
  return Array.isArray(history) ? history : [];
}

function collectAttachmentIds(dispute) {
  const ids = new Set();
  const add = (list) => {
    if (!Array.isArray(list)) return;
    list.forEach((attachment) => {
      const key = attachment?.id || attachment?.key || attachment?.name;
      if (key) ids.add(String(key));
    });
  };
  add(dispute.clientAttachments);
  add(dispute.clientResponseAttachments);
  add(dispute.providerResponseAttachments);
  normalizeHistory(dispute.history).forEach((event) => add(event.attachments));
  return ids;
}

function assertAttachmentBudget(dispute, newUploads) {
  const existing = collectAttachmentIds(dispute);
  const additions = (newUploads || []).filter((attachment) => {
    const key = attachment?.id || attachment?.key || attachment?.name;
    return key && !existing.has(String(key));
  });
  if (existing.size + additions.length > MAX_TOTAL_ATTACHMENTS) {
    throw new AppError(
      422,
      `A dispute can include at most ${MAX_TOTAL_ATTACHMENTS} attachments in total`,
      true,
      "Too many dispute attachments",
    );
  }
}

async function queueDisputeUpdated(dispute, extra = {}) {
  await notificationQueue
    .add(NOTIFICATION_EVENTS.DISPUTE.UPDATED, {
      disputeId: dispute.id,
      status: dispute.status,
      resolution: dispute.resolution || null,
      ...extra,
    })
    .catch((error) =>
      errorLogger("Failed to queue dispute update notification:", error),
    );
}

/**
 * Open a dispute for an order. Supports reopening a previously resolved
 * dispute while preserving the earlier case in `history`.
 */
export async function openDispute(data, auth, files = []) {
  const { description, reason } = data;
  const orderId = hashIdUtil.hashIdDecode(data.orderId);
  const uploads = Array.isArray(files) ? files : [];
  validateAttachments(uploads);
  if (uploads.length > MAX_TOTAL_ATTACHMENTS) {
    throw new AppError(
      422,
      `A dispute can include at most ${MAX_TOTAL_ATTACHMENTS} attachments`,
      true,
      "Too many dispute attachments",
    );
  }
  const uploaded = uploads.length
    ? await uploadAttachments(`disputes/${orderId}`, uploads)
    : [];
  const maskedDescription = maskContactInfo(description).text;

  const transaction = await sequelize.transaction();
  let dispute;
  try {
    // Lock the order so escrow release and dispute creation cannot interleave.
    const order = await db.Order.findByPk(orderId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!order) {
      throw new AppError(404, "invalid order", false, "invalid order");
    }
    if (order.userId !== auth.id) {
      throw new AppError(403, "invalid buyer", false, "invalid buyer");
    }
    if (order.status !== "active" && order.status !== "pending_completion") {
      throw new AppError(404, "invalid action", true, "invalid action");
    }

    const existing = await db.Dispute.findOne({
      where: { orderId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (existing && ["open", "in_review"].includes(existing.status)) {
      throw new AppError(
        409,
        "This order already has an open dispute",
        true,
        "This order already has an open dispute",
      );
    }

    const now = new Date();
    const responseDeadline = addDays(now, DISPUTE_RESPONSE_DAYS);
    const openedEvent = historyEvent("opened", "client", {
      text: maskedDescription,
      attachments: uploaded,
      meta: { reason },
    });

    if (existing) {
      // One dispute row per order: reopening resets the live fields but keeps
      // the full earlier case in history instead of wiping it.
      const previousHistory = normalizeHistory(existing.history);
      const reopenedEvent = historyEvent("reopened", "client", {
        meta: {
          previousReason: existing.reason,
          previousDescription: existing.description,
          previousStatus: existing.status,
          previousResolution: existing.resolution || null,
          previousResolutionNote: existing.resolutionNote || null,
          previousResolvedAt: existing.resolvedAt || null,
          previousProviderResponse: existing.providerResponse || null,
          previousProviderResponseAttachments:
            existing.providerResponseAttachments || [],
          previousClientAttachments: existing.clientAttachments || [],
          previousClientResponse: existing.clientResponse || null,
          previousClientResponseAttachments:
            existing.clientResponseAttachments || [],
        },
      });
      await existing.update(
        {
          userId: auth.id,
          serviceProviderId: order.serviceProviderId,
          reason,
          description: maskedDescription,
          status: "open",
          clientAttachments: uploaded,
          clientResponse: null,
          clientResponseAttachments: null,
          providerResponse: null,
          providerResponseAttachments: null,
          resolution: null,
          resolvedAt: null,
          resolutionNote: null,
          resolvedBy: null,
          resolutionAmount: null,
          refundId: null,
          refundStatus: null,
          responseDeadline,
          reopenCount: (Number(existing.reopenCount) || 0) + 1,
          history: [...previousHistory, reopenedEvent, openedEvent],
        },
        { transaction },
      );
      dispute = existing;
    } else {
      dispute = await db.Dispute.create(
        {
          userId: auth.id,
          serviceProviderId: order.serviceProviderId,
          orderId,
          reason,
          description: maskedDescription,
          clientAttachments: uploaded,
          responseDeadline,
          history: [openedEvent],
        },
        { transaction },
      );
    }
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }

  await notificationQueue.add(NOTIFICATION_EVENTS.DISPUTE.RAISED, {
    disputeId: dispute.id,
  });
  return dispute;
}

export async function providerResponse({ body, disputeId, auth, files = [] }) {
  const response = String(body?.response ?? "").trim();
  const uploads = Array.isArray(files) ? files : [];
  const existing = await disputeRepository.findById(disputeId);
  if (!existing) {
    throw new AppError(404, "Dispute not found", true, "Dispute not found");
  }
  if (Number(existing.serviceProviderId) !== Number(auth.relatedId)) {
    throw new AppError(404, "Dispute not found", true, "Dispute not found");
  }
  if (existing.status === "resolved") {
    throw new AppError(
      409,
      "Resolved disputes cannot be updated",
      true,
      "Resolved disputes cannot be updated",
    );
  }
  if (!response && uploads.length === 0) {
    throw new AppError(422, "Response is required", true, "Response is required");
  }
  validateAttachments(uploads);
  assertAttachmentBudget(existing, uploads);
  const uploaded = uploads.length
    ? await uploadAttachments(`disputes/${disputeId}`, uploads)
    : [];
  const maskedResponse = response ? maskContactInfo(response).text : "";

  const transaction = await sequelize.transaction();
  let dispute;
  try {
    dispute = await db.Dispute.findByPk(disputeId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!dispute) {
      throw new AppError(404, "Dispute not found", true, "Dispute not found");
    }
    if (dispute.status === "resolved") {
      throw new AppError(
        409,
        "Resolved disputes cannot be updated",
        true,
        "Resolved disputes cannot be updated",
      );
    }
    const previousAttachments = Array.isArray(dispute.providerResponseAttachments)
      ? dispute.providerResponseAttachments
      : [];
    const history = [
      ...normalizeHistory(dispute.history),
      historyEvent("provider_response", "provider", {
        text: maskedResponse,
        attachments: uploaded,
      }),
    ];
    await dispute.update(
      {
        providerResponse: maskedResponse || dispute.providerResponse || null,
        ...(uploaded.length
          ? { providerResponseAttachments: [...previousAttachments, ...uploaded] }
          : {}),
        history,
      },
      { transaction },
    );
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  await queueDisputeUpdated(dispute);
  return dispute;
}

export async function clientResponse({ body, disputeId, auth, files = [] }) {
  const response = String(body?.response ?? "").trim();
  const uploads = Array.isArray(files) ? files : [];
  const existing = await disputeRepository.findById(disputeId);
  if (!existing) {
    throw new AppError(404, "Dispute not found", true, "Dispute not found");
  }
  if (Number(existing.userId) !== Number(auth.id)) {
    throw new AppError(404, "Dispute not found", true, "Dispute not found");
  }
  if (existing.status === "resolved") {
    throw new AppError(
      409,
      "Resolved disputes cannot be updated",
      true,
      "Resolved disputes cannot be updated",
    );
  }
  if (!response && uploads.length === 0) {
    throw new AppError(422, "Response is required", true, "Response is required");
  }
  validateAttachments(uploads);
  assertAttachmentBudget(existing, uploads);
  const uploaded = uploads.length
    ? await uploadAttachments(`disputes/${disputeId}`, uploads)
    : [];
  const maskedResponse = response ? maskContactInfo(response).text : "";

  const transaction = await sequelize.transaction();
  let dispute;
  try {
    dispute = await db.Dispute.findByPk(disputeId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!dispute) {
      throw new AppError(404, "Dispute not found", true, "Dispute not found");
    }
    if (dispute.status === "resolved") {
      throw new AppError(
        409,
        "Resolved disputes cannot be updated",
        true,
        "Resolved disputes cannot be updated",
      );
    }
    const previousAttachments = Array.isArray(dispute.clientResponseAttachments)
      ? dispute.clientResponseAttachments
      : [];
    const history = [
      ...normalizeHistory(dispute.history),
      historyEvent("client_reply", "client", {
        text: maskedResponse,
        attachments: uploaded,
      }),
    ];
    await dispute.update(
      {
        clientResponse: maskedResponse || dispute.clientResponse || null,
        ...(uploaded.length
          ? {
              clientResponseAttachments: [...previousAttachments, ...uploaded],
            }
          : {}),
        history,
      },
      { transaction },
    );
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  await queueDisputeUpdated(dispute);
  return dispute;
}

export async function listDisputes(query, auth) {
  const role = auth.role;
  const filters = {
    status: query.status,
    orderId: query.orderId ? hashIdUtil.hashIdDecode(query.orderId) : undefined,
    resolution: query.resolution,
  };
  // A dispute cancelled by the client is stored as resolved with the
  // "cancelled" resolution. The UI exposes it as its own filter.
  if (query.status === "cancelled") {
    filters.status = "resolved";
    filters.resolution = "cancelled";
  }

  const decodeFilterId = (value) => {
    if (value === undefined || value === null || value === "") return undefined;
    if (/^\d+$/.test(String(value))) return Number(value);
    return hashIdUtil.hashIdDecode(String(value));
  };
  if (role === "client") {
    filters.userId = auth.id;
    if (query.serviceProviderId)
      filters.serviceProviderId = decodeFilterId(query.serviceProviderId);
  } else if (
    role === "service_provider_root" ||
    role === "service_provider_rep"
  ) {
    filters.serviceProviderId = auth.relatedId;
    if (query.userId) filters.userId = decodeFilterId(query.userId);
  } else if (role === "admin" || role === "super_admin") {
    if (query.userId) filters.userId = decodeFilterId(query.userId);
    if (query.serviceProviderId)
      filters.serviceProviderId = decodeFilterId(query.serviceProviderId);
  } else {
    throw new AppError(403, "Unauthorized", false, "Unauthorized");
  }
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
  const baseFilters = {};
  if (filters.userId !== undefined && filters.userId !== null) {
    baseFilters.userId = filters.userId;
  }
  if (
    filters.serviceProviderId !== undefined &&
    filters.serviceProviderId !== null
  ) {
    baseFilters.serviceProviderId = filters.serviceProviderId;
  }
  if (filters.orderId !== undefined && filters.orderId !== null) {
    baseFilters.orderId = filters.orderId;
  }
  const [result, open, inReview, resolved, cancelled] = await Promise.all([
    disputeRepository.findAll({
      page,
      limit,
      filters,
    }),
    db.Dispute.count({ where: { ...baseFilters, status: "open" } }),
    db.Dispute.count({ where: { ...baseFilters, status: "in_review" } }),
    db.Dispute.count({ where: { ...baseFilters, status: "resolved" } }),
    db.Dispute.count({
      where: {
        ...baseFilters,
        status: "resolved",
        resolution: "cancelled",
      },
    }),
  ]);

  return {
    ...result,
    meta: {
      ...result.meta,
      counts: {
        all: open + inReview + resolved,
        open,
        in_review: inReview,
        resolved,
        cancelled,
      },
    },
  };
}

export async function markInReview(id, user) {
  const transaction = await sequelize.transaction();
  let dispute;
  try {
    dispute = await db.Dispute.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!dispute) {
      throw new AppError(404, "Dispute not found", true, "Dispute not found");
    }
    if (dispute.status !== "open") {
      throw new AppError(
        409,
        "Only open disputes can be reviewed",
        true,
        "Only open disputes can be reviewed",
      );
    }
    await dispute.update(
      {
        status: "in_review",
        history: [
          ...normalizeHistory(dispute.history),
          historyEvent("in_review", "admin", {
            actorId: user?.id ?? null,
          }),
        ],
      },
      { transaction },
    );
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  await queueDisputeUpdated(dispute);
  return dispute;
}

export async function resolveDispute(
  disputeId,
  resolution,
  { adminId = null, note = "", refundAmount = null } = {},
) {
  const validResolutions = [
    "buyer_won",
    "provider_won",
    "cancelled",
    "partial_refund",
  ];
  if (!validResolutions.includes(resolution)) {
    throw new AppError(422, "Invalid resolution", true, "Invalid resolution");
  }

  const preDispute = await db.Dispute.findByPk(disputeId, {
    attributes: ["id", "orderId"],
  });
  if (!preDispute) {
    throw new AppError(404, "Dispute not found", true, "Dispute not found");
  }

  const transaction = await sequelize.transaction();
  let dispute;
  let order;
  let refundResult = null;
  let release = null;
  let releaseError = null;
  let partialRefundAmount = null;
  try {
    // Lock the order first, matching openDispute/releaseOrderToPayout, then the
    // dispute. This avoids deadlocks and serialises concurrent resolutions.
    order = await db.Order.findByPk(preDispute.orderId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!order) {
      throw new AppError(404, "Order not found", true, "Order not found");
    }
    dispute = await db.Dispute.findByPk(disputeId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!dispute || dispute.orderId !== order.id) {
      throw new AppError(404, "Dispute not found", true, "Dispute not found");
    }
    if (
      dispute.status === "resolved" ||
      dispute.resolvedAt ||
      dispute.resolution
    ) {
      throw new AppError(
        409,
        "Dispute is already resolved",
        true,
        "Dispute is already resolved",
      );
    }

    const oldOrder = order.toJSON();
    const now = new Date();
    let refundMethod = "none";
    let refundAmountEuros = null;
    let resolutionRecord = resolution;

    if (resolution === "buyer_won") {
      if (order.status === "refunded") {
        throw new AppError(
          409,
          "Order is already refunded",
          true,
          "Order is already refunded",
        );
      }
      const state = await refundService.getOrderRefundState(order, transaction);
      if (state.remainingTotalCents <= 0) {
        throw new AppError(
          409,
          "This order has already been refunded; dismiss the dispute instead",
          true,
          "Order already refunded",
        );
      }
      refundResult = await refundService.refundOrderToClient({
        order,
        reason: note || "Dispute resolved in favour of the client",
        actorType: "admin",
        actorId: adminId,
        transaction,
        idempotencyKey: `refund:dispute:${dispute.id}`,
        metadata: { disputeId: dispute.id, resolution: "buyer_won" },
      });
      refundMethod = refundResult.method;
      refundAmountEuros = refundResult.amountEuros;
      await order.update(
        {
          status: "refunded",
          refundMethod,
          refundedAt: refundMethod === "none" ? null : now,
        },
        { transaction },
      );
      await db.Payout.update(
        { status: "failed", lastError: "Order refunded after dispute" },
        {
          where: {
            orderId: order.id,
            status: { [Op.in]: ["pending", "processing"] },
          },
          transaction,
        },
      );
    }

    if (resolution === "partial_refund") {
      const parsedAmount = Number(refundAmount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        throw new AppError(
          422,
          "A refund amount is required for a partial refund",
          true,
          "Refund amount required",
        );
      }
      if (order.status !== "pending_completion") {
        throw new AppError(
          409,
          "Partial refunds are only available once the order is awaiting completion",
          true,
          "Order not awaiting completion",
        );
      }
      if (order.status === "refunded") {
        throw new AppError(
          409,
          "Order is already refunded",
          true,
          "Order is already refunded",
        );
      }
      const state = await refundService.getOrderRefundState(order, transaction);
      const targetCents = Math.round(parsedAmount * 100);
      if (targetCents <= 0 || targetCents >= state.remainingTotalCents) {
        throw new AppError(
          422,
          "Partial refund must be greater than zero and less than the remaining paid amount",
          true,
          "Invalid partial refund amount",
        );
      }
      partialRefundAmount = Math.round(parsedAmount * 100) / 100;
      refundResult = await refundService.refundOrderToClient({
        order,
        amountEuros: partialRefundAmount,
        reason: note || "Partial refund after dispute review",
        actorType: "admin",
        actorId: adminId,
        transaction,
        idempotencyKey: `refund:dispute:${dispute.id}:partial:${targetCents}`,
        metadata: { disputeId: dispute.id, resolution: "partial_refund" },
      });
      refundMethod = refundResult.method;
      refundAmountEuros = refundResult.amountEuros;
      await order.update(
        {
          refundMethod,
          refundedAt: refundMethod === "none" ? null : now,
        },
        { transaction },
      );
    }

    if (resolution === "provider_won") {
      if (order.status !== "pending_completion") {
        throw new AppError(
          409,
          "Provider wins is only available once the order is awaiting completion",
          true,
          "Order not awaiting completion",
        );
      }
    }

    const history = [
      ...normalizeHistory(dispute.history),
      historyEvent("resolved", "admin", {
        text: note || null,
        actorId: adminId,
        meta: {
          resolution: resolutionRecord,
          refundMethod,
          refundAmount: refundAmountEuros,
          reopenCount: Number(dispute.reopenCount) || 0,
        },
      }),
    ];
    await dispute.update(
      {
        status: "resolved",
        resolution: resolutionRecord,
        resolvedAt: now,
        resolutionNote: note || null,
        resolvedBy: adminId,
        resolutionAmount: refundAmountEuros,
        refundId: refundResult?.refundId || null,
        refundStatus: refundResult?.refundStatus || null,
        history,
      },
      { transaction },
    );

    if (resolution === "partial_refund") {
      // Release the remaining escrow as a reduced payout inside the same
      // transaction. The dispute is already marked resolved so the open
      // dispute guard allows the release.
      const refundCents = Math.round(partialRefundAmount * 100);
      const remainingGrossCents = Math.max(
        orderAmountCents(order) - refundCents,
        0,
      );
      release = await escrowService.releaseOrderToPayout({
        orderId: order.id,
        actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
        actorId: adminId,
        reason: "Dispute resolved with a partial refund",
        notify: false,
        transaction,
        grossCents: remainingGrossCents,
      });
    }

    // "cancelled" deliberately leaves the order status unchanged. A
    // pending_completion order can still be confirmed or released by cron.

    await auditLogsRepository.createNewLogRecord(
      {
        orderId: order.id,
        action: AUDIT_LOGS_CONSTANTS.ORDER_UPDATE,
        reason: `Dispute #${dispute.id} resolved: ${resolution}${
          refundAmountEuros ? ` (€${refundAmountEuros})` : ""
        }`,
        oldValue: oldOrder,
        newValue: {
          ...order.toJSON(),
          disputeResolution: resolution,
          refund: refundResult
            ? {
                method: refundResult.method,
                amountEuros: refundResult.amountEuros,
                fallbackToCredit: refundResult.fallbackToCredit,
              }
            : null,
        },
        actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
        actorId: adminId,
      },
      transaction,
    );
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }

  if (resolution === "provider_won") {
    try {
      const result = await escrowService.releaseOrderToPayout({
        orderId: order.id,
        actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
        actorId: adminId,
        reason: "Dispute resolved in favour of the provider",
      });
      release = result;
    } catch (error) {
      releaseError = error?.message || "Escrow release failed";
      errorLogger(`Escrow release failed for dispute ${dispute.id}:`, error);
      const latest = await db.Dispute.findByPk(dispute.id);
      const previousHistory = normalizeHistory(latest?.history);
      await latest.update({
        status: "in_review",
        resolution: null,
        resolvedAt: null,
        resolvedBy: null,
        resolutionNote: null,
        resolutionAmount: null,
        history: [
          ...previousHistory,
          historyEvent("resolution_reverted", "system"),
        ],
      });
      await auditLogsRepository.createNewLogRecord({
        orderId: order.id,
        action: AUDIT_LOGS_CONSTANTS.ORDER_UPDATE,
        reason: `Dispute #${dispute.id} resolution reverted because escrow release failed`,
        newValue: { resolution, releaseError },
        actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
        actorId: adminId,
      });
    }
  }

  if (resolution === "partial_refund" && release?.payoutCreated) {
    await notificationQueue
      .add(NOTIFICATION_EVENTS.ORDER.COMPLETED, { orderId: order.id })
      .catch((error) =>
        errorLogger("Failed to queue order completion notification:", error),
      );
  }
  if (
    (resolution === "buyer_won" || resolution === "partial_refund") &&
    refundResult
  ) {
    await notificationQueue
      .add(NOTIFICATION_EVENTS.ORDER.REFUNDED, {
        orderId: order.id,
        refundMethod: refundResult.method,
        refundAmount: refundResult.amountEuros,
        fallbackToCredit: refundResult.fallbackToCredit,
        reason:
          resolution === "partial_refund"
            ? "Partial refund after dispute review"
            : "Dispute resolved in favour of the client",
      })
      .catch((error) =>
        errorLogger("Failed to queue order refunded notification:", error),
      );
  }

  const latestDispute = await db.Dispute.findByPk(dispute.id);
  await notificationQueue
    .add(NOTIFICATION_EVENTS.DISPUTE.UPDATED, {
      disputeId: dispute.id,
      status: releaseError ? "in_review" : "resolved",
      resolution: releaseError ? null : resolution,
    })
    .catch((error) =>
      errorLogger("Failed to queue dispute resolution notification:", error),
    );

  return {
    dispute: latestDispute || dispute,
    refund: refundResult
      ? {
          id: refundResult.refundId || null,
          status: refundResult.refundStatus || null,
          method: refundResult.method,
          amountEuros: refundResult.amountEuros,
          cardEuros: refundResult.cardEuros,
          creditEuros: refundResult.creditEuros,
          fallbackToCredit: refundResult.fallbackToCredit,
          stripeError: refundResult.stripeError || null,
        }
      : null,
    release,
    releaseError,
    refundMethod: refundResult?.method || null,
    refundAmount: refundResult?.amountEuros ?? null,
    fallbackToCredit: Boolean(refundResult?.fallbackToCredit),
  };
}

export async function cancelDispute(disputeId, clientId) {
  const transaction = await sequelize.transaction();
  let dispute;
  try {
    dispute = await db.Dispute.findOne({
      where: { id: disputeId, userId: clientId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!dispute) {
      throw new AppError(404, "Dispute not found", true, "Dispute not found");
    }
    if (dispute.status !== "open") {
      throw new AppError(
        409,
        "Only open disputes can be cancelled",
        true,
        "Only open disputes can be cancelled",
      );
    }
    await dispute.update(
      {
        status: "resolved",
        resolution: "cancelled",
        resolvedAt: new Date(),
        resolutionNote: "Cancelled by the client",
        history: [
          ...normalizeHistory(dispute.history),
          historyEvent("cancelled", "client", {
            text: "Cancelled by the client",
          }),
        ],
      },
      { transaction },
    );
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  await notificationQueue
    .add(NOTIFICATION_EVENTS.DISPUTE.UPDATED, {
      disputeId: dispute.id,
      status: "resolved",
      resolution: "cancelled",
    })
    .catch((error) =>
      errorLogger("Failed to queue dispute update notification:", error),
    );
  return dispute;
}

const disputeService = {
  resolveDispute,
  markInReview,
  listDisputes,
  openDispute,
  cancelDispute,
  providerResponse,
  clientResponse,
};
export default disputeService;
