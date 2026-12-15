import { Op } from "sequelize";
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
import stripeUtils from "../../utils/stripe.util.js";
import escrowService from "../../services/escrow.service.js";
import ledgerService from "../../services/ledger.service.js";
import {
  uploadAttachments,
  validateAttachments,
} from "../../utils/attachment.util.js";
import { errorLogger, infoLogger } from "../../utils/loggers.js";
import { maskContactInfo } from "../../utils/contactMask.util.js";

/**
 * Open a dispute for an order.
 * @param {object} data - data object containing the order id, reason and description.
 * @param {object} auth - auth object containing the user id.
 * @throws {AppError} if the order is invalid or the user is not the buyer.
 * @throws {AppError} if the order status is not active or pending completion.
 * @returns {Promise<void>}
 */
export async function openDispute(data, auth) {
  const { description, reason } = data;
  const orderId = hashIdUtil.hashIdDecode(data.orderId);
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

    if (existing) {
      // One dispute row per order: reopening a resolved/cancelled dispute
      // resets the existing row instead of creating a second one.
      await existing.update(
        {
          userId: auth.id,
          serviceProviderId: order.serviceProviderId,
          reason: maskContactInfo(reason).text,
          description: maskContactInfo(description).text,
          status: "open",
          providerResponse: null,
          providerResponseAttachments: null,
          resolution: null,
          resolvedAt: null,
          resolutionNote: null,
          resolvedBy: null,
          refundId: null,
          refundStatus: null,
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
          reason: maskContactInfo(reason).text,
          description: maskContactInfo(description).text,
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
  const filters = {};
  const response = String(body?.response ?? "").trim();
  const uploads = Array.isArray(files) ? files : [];
  filters.serviceProviderId = auth.relatedId;
  filters.id = disputeId;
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
  validateAttachments(uploads);
  const uploaded = uploads.length
    ? await uploadAttachments(`disputes/${disputeId}`, uploads)
    : [];
  const previous = Array.isArray(existing.providerResponseAttachments)
    ? existing.providerResponseAttachments
    : [];
  const dispute = await disputeRepository.updateDispute(filters, {
    providerResponse: maskContactInfo(response).text,
    ...(uploaded.length
      ? { providerResponseAttachments: [...previous, ...uploaded] }
      : {}),
  });
  await notificationQueue.add(NOTIFICATION_EVENTS.DISPUTE.UPDATED, {
    disputeId: dispute.id,
  });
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
    await dispute.update({ status: "in_review" }, { transaction });
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  await notificationQueue.add(NOTIFICATION_EVENTS.DISPUTE.UPDATED, {
    disputeId: dispute.id,
    status: "in_review",
  });
  return dispute;
}

export async function resolveDispute(
  disputeId,
  resolution,
  { adminId = null, note = "" } = {},
) {
  const validResolutions = ["buyer_won", "provider_won", "cancelled"];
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
  let refund = null;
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

    let breakdown = null;
    if (resolution === "buyer_won") {
      if (order.status === "refunded") {
        throw new AppError(
          409,
          "Order is already refunded",
          true,
          "Order is already refunded",
        );
      }
      breakdown = await ledgerService.getOrderCheckoutBreakdown(
        order,
        transaction,
      );
      const cardCents = Math.round(breakdown.cardEuros * 100);
      const paymentIntentId = String(order.stripePaymentIntentId || "");
      const canRefund =
        cardCents > 0 &&
        stripeUtils.isStripeConfigured() &&
        paymentIntentId.startsWith("pi_") &&
        !/^pi_(dev|test)_/.test(paymentIntentId);
      if (canRefund) {
        try {
          refund = await stripeUtils.createRefund({
            paymentIntentId,
            amount: cardCents,
            metadata: {
              orderId: order.id,
              disputeId: dispute.id,
            },
            idempotencyKey: `refund:dispute:${dispute.id}`,
          });
          infoLogger(`Refund ${refund.id} created for dispute ${dispute.id}`);
        } catch (error) {
          errorLogger(`Refund failed for dispute ${dispute.id}:`, error);
          throw new AppError(
            502,
            `Stripe refund failed: ${error?.message || "unknown error"}`,
            true,
            "Stripe refund failed; the dispute was not resolved",
          );
        }
      }
    }

    const oldOrder = order.toJSON();
    await dispute.update(
      {
        status: "resolved",
        resolution,
        resolvedAt: new Date(),
        resolutionNote: note || null,
        resolvedBy: adminId,
        refundId: refund?.id || null,
        refundStatus: refund?.status || null,
      },
      { transaction },
    );

    if (resolution === "buyer_won") {
      await order.update({ status: "refunded" }, { transaction });
      if (refund?.id) {
        await ledgerService.recordCardRefund(
          {
            order,
            amount: breakdown.cardEuros,
            reason: note || "Dispute resolved in favour of the client",
            actorType: "admin",
            actorId: adminId,
            stripeRefundId: refund.id,
          },
          transaction,
        );
        if (breakdown.creditEuros > 0) {
          await ledgerService.postEntry(
            {
              userId: order.userId,
              orderId: order.id,
              kind: "refund",
              amount: breakdown.creditEuros,
              currency: order.currency || "eur",
              description:
                note || "Dispute resolved in favour of the client",
              reference: `order:${order.id}:refund-credit`,
              metadata: { stripeRefundId: refund.id },
              actorType: "admin",
              actorId: adminId,
            },
            transaction,
          );
        }
      } else if (breakdown.totalEuros > 0) {
        await ledgerService.recordRefundCredit(
          {
            order,
            amount: breakdown.totalEuros,
            reason: note || "Dispute resolved in favour of the client",
            actorType: "admin",
            actorId: adminId,
          },
          transaction,
        );
      }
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
    // "cancelled" deliberately leaves the order status unchanged. A
    // pending_completion order can still be confirmed or released by cron.

    await auditLogsRepository.createNewLogRecord(
      {
        orderId: order.id,
        action: AUDIT_LOGS_CONSTANTS.ORDER_UPDATE,
        reason: `Dispute #${dispute.id} resolved: ${resolution}`,
        oldValue: oldOrder,
        newValue: order.toJSON(),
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

  let release = null;
  let releaseError = null;
  if (resolution === "provider_won") {
    try {
      const result = await escrowService.releaseOrderToPayout({
        orderId: order.id,
        actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
        actorId: adminId,
        reason: "Dispute resolved in favour of the provider",
      });
      release = result.payout;
    } catch (error) {
      releaseError = error?.message || "Escrow release failed";
      errorLogger(`Escrow release failed for dispute ${dispute.id}:`, error);
      const revertNote = [note, `Escrow release failed: ${releaseError}`]
        .filter(Boolean)
        .join("\n");
      await dispute.update({
        status: "in_review",
        resolution: null,
        resolvedAt: null,
        resolutionNote: revertNote,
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

  await notificationQueue.add(NOTIFICATION_EVENTS.DISPUTE.UPDATED, {
    disputeId: dispute.id,
    status: releaseError ? "in_review" : "resolved",
    resolution,
  });
  return { dispute, refund, release, releaseError };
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
      },
      { transaction },
    );
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  await notificationQueue.add(NOTIFICATION_EVENTS.DISPUTE.UPDATED, {
    disputeId: dispute.id,
    status: "resolved",
    resolution: "cancelled",
  });
  return dispute;
}
const disputeService = {
  resolveDispute,
  markInReview,
  listDisputes,
  openDispute,
  cancelDispute,
  providerResponse,
};
export default disputeService;
