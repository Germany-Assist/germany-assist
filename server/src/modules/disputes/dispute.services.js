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
import { errorLogger, infoLogger } from "../../utils/loggers.js";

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
      where: {
        orderId,
        status: { [Op.in]: ["open", "in_review"] },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (existing) {
      throw new AppError(
        409,
        "This order already has an open dispute",
        true,
        "This order already has an open dispute",
      );
    }

    dispute = await db.Dispute.create(
      {
        userId: auth.id,
        serviceProviderId: order.serviceProviderId,
        orderId,
        reason,
        description,
      },
      { transaction },
    );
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

export async function providerResponse({ body, disputeId, auth }) {
  const filters = {};
  const { response } = body;
  filters.serviceProviderId = auth.relatedId;
  filters.id = disputeId;
  const existing = await disputeRepository.findById(disputeId);
  if (!existing) {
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
  const dispute = await disputeRepository.updateDispute(filters, {
    providerResponse: response,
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

  if (role === "client") {
    filters.userId = auth.id;
    if (query.serviceProviderId)
      filters.serviceProviderId = query.serviceProviderId;
  } else if (
    role === "service_provider_root" ||
    role === "service_provider_rep"
  ) {
    filters.serviceProviderId = auth.relatedId;
    if (query.userId)
      filters.userId = query.userId
        ? hashIdUtil.hashIdDecode(query.userId)
        : undefined;
  } else if (role === "admin" || role === "super_admin") {
    if (query.userId) filters.userId = hashIdUtil.hashIdDecode(query.userId);
    if (query.serviceProviderId)
      filters.serviceProviderId = query.serviceProviderId;
  } else {
    throw new AppError(403, "Unauthorized", false, "Unauthorized");
  }
  const result = await disputeRepository.findAll({
    page: query.page,
    limit: query.limit,
    filters,
  });

  return result;
}

export async function markInReview(id, user) {
  const dispute = await disputeRepository.findById(id);
  if (!dispute)
    throw new AppError(404, "Dispute not found", true, "Dispute not found");
  if (dispute.status !== "open") {
    throw new AppError(
      403,
      "Only open disputes can be reviewed",
      false,
      "Only open disputes can be reviewed",
    );
  }
  dispute.status = "in_review";
  dispute.resolvedBy = user?.id || null;
  await dispute.save();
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

  // Load first so a real Stripe refund can fail before any local state changes.
  const preDispute = await db.Dispute.findByPk(disputeId);
  if (!preDispute) {
    throw new AppError(404, "Dispute not found", true, "Dispute not found");
  }
  if (preDispute.status === "resolved") {
    throw new AppError(
      409,
      "Dispute is already resolved",
      true,
      "Dispute is already resolved",
    );
  }
  const preOrder = await db.Order.findByPk(preDispute.orderId);
  if (!preOrder) {
    throw new AppError(404, "Order not found", true, "Order not found");
  }

  let refund = null;
  let refundError = null;
  if (resolution === "buyer_won") {
    const paymentIntentId = String(preOrder.stripePaymentIntentId || "");
    const canRefund =
      stripeUtils.isStripeConfigured() &&
      paymentIntentId.startsWith("pi_") &&
      !/^pi_(dev|test)_/.test(paymentIntentId);
    if (canRefund) {
      try {
        refund = await stripeUtils.createRefund({
          paymentIntentId,
          amount: escrowService.orderAmountCents(preOrder),
          metadata: {
            orderId: preOrder.id,
            disputeId: preDispute.id,
          },
          idempotencyKey: `refund:dispute:${preDispute.id}`,
        });
        infoLogger(`Refund ${refund.id} created for dispute ${preDispute.id}`);
      } catch (error) {
        errorLogger(`Refund failed for dispute ${preDispute.id}:`, error);
        throw new AppError(
          502,
          `Stripe refund failed: ${error?.message || "unknown error"}`,
          true,
          "Stripe refund failed; the dispute was not resolved",
        );
      }
    } else {
      refundError =
        "Manual refund required: no Stripe test payment is attached to this order";
    }
  }

  const transaction = await sequelize.transaction();
  let dispute;
  let order;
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
        "Dispute is already resolved",
        true,
        "Dispute is already resolved",
      );
    }
    order = await db.Order.findByPk(dispute.orderId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!order) {
      throw new AppError(404, "Order not found", true, "Order not found");
    }
    const oldOrder = order.toJSON();

    await dispute.update(
      {
        status: "resolved",
        resolution,
        resolvedAt: new Date(),
        resolutionNote: note || null,
        resolvedBy: adminId,
      },
      { transaction },
    );

    if (resolution === "buyer_won") {
      await order.update({ status: "refunded" }, { transaction });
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
    } else if (
      resolution === "cancelled" &&
      order.status === "pending_completion"
    ) {
      await order.update({ status: "active" }, { transaction });
    }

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
      // Keep the dispute actionable so an admin can retry after fixing the
      // order state instead of leaving it resolved but unpaid.
      await dispute.update({
        status: "in_review",
        resolution: null,
        resolvedAt: null,
        resolutionNote: [note, `Escrow release failed: ${releaseError}`]
          .filter(Boolean)
          .join("\n"),
      });
    }
  }

  if (refundError) {
    await dispute.update({
      resolutionNote: [note, refundError].filter(Boolean).join("\n"),
    });
  }

  await notificationQueue.add(NOTIFICATION_EVENTS.DISPUTE.UPDATED, {
    disputeId: dispute.id,
    status: releaseError ? "in_review" : "resolved",
    resolution,
  });
  return { dispute, refund, refundError, release, releaseError };
}

export async function cancelDispute(disputeId, clientId) {
  const dispute = await db.Dispute.findOne({
    where: { id: disputeId, userId: clientId },
  });
  if (!dispute) {
    throw new AppError(404, "Dispute not found", true, "Dispute not found");
  }
  if (dispute.status === "resolved") {
    throw new AppError(
      409,
      "Resolved disputes cannot be cancelled",
      true,
      "Resolved disputes cannot be cancelled",
    );
  }
  await dispute.update({
    status: "resolved",
    resolution: "cancelled",
    resolvedAt: new Date(),
    resolutionNote: "Cancelled by the client",
  });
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
