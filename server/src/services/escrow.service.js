import { Op } from "sequelize";
import db from "../database/index.js";
import { sequelize } from "../configs/database.js";
import { PLATFORM_FEE_RATE } from "../configs/serverConfig.js";
import {
  AUDIT_LOGS_CONSTANTS,
  NOTIFICATION_EVENTS,
} from "../configs/constants.js";
import { AppError } from "../utils/error.class.js";
import auditLogsRepository from "../modules/auditLogs/auditLogs.repository.js";
import notificationQueue from "../jobs/queues/notification.queue.js";
import { errorLogger, infoLogger } from "../utils/loggers.js";

/**
 * Older dev/test fixtures stored order amounts in euros. Real Stripe orders
 * store integer cents. Keep this conversion local so releasing an old fixture
 * does not create a 100x too-small payout.
 */
export function orderAmountCents(order) {
  const amount = Number(order?.amount) || 0;
  const paymentIntentId = String(order?.stripePaymentIntentId || "");
  if (/^pi_(dev|test)_/.test(paymentIntentId)) {
    return Math.round(amount * 100);
  }
  return Math.round(amount);
}

export function splitPayout(grossCents) {
  const gross = Math.max(Math.round(Number(grossCents) || 0), 0);
  const rate = Number.isFinite(PLATFORM_FEE_RATE)
    ? Math.min(Math.max(PLATFORM_FEE_RATE, 0), 1)
    : 0.2;
  const net = Math.round(gross * (1 - rate));
  return { gross, fee: gross - net, net };
}

/**
 * Marks an order as completed and creates (or returns) the provider payout.
 * A payout row is the provider's available balance until it is withdrawn.
 */
export async function releaseOrderToPayout({
  orderId,
  actorType = AUDIT_LOGS_CONSTANTS.ACTOR_SYSTEM,
  actorId = null,
  reason = "Escrow released",
  notify = true,
}) {
  const transaction = await sequelize.transaction();
  try {
    const order = await db.Order.findByPk(orderId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!order) {
      throw new AppError(404, "Order not found", true, "Order not found");
    }

    if (order.status === "completed") {
      const payout = await db.Payout.findOne({
        where: { orderId: order.id },
        transaction,
      });
      await transaction.commit();
      return { order, payout, alreadyReleased: true };
    }

    if (order.status !== "pending_completion") {
      throw new AppError(
        409,
        "Only orders awaiting completion can be released",
        true,
        "Order is not awaiting completion",
      );
    }

    const openDispute = await db.Dispute.findOne({
      where: {
        orderId: order.id,
        status: { [Op.in]: ["open", "in_review"] },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (openDispute) {
      throw new AppError(
        409,
        "Funds cannot be released while a dispute is open",
        true,
        "This order has an open dispute",
      );
    }

    const oldValue = order.toJSON();
    const { gross, net } = splitPayout(orderAmountCents(order));
    await order.update({ status: "completed" }, { transaction });

    const [payout, created] = await db.Payout.findOrCreate({
      where: { orderId: order.id },
      defaults: {
        orderId: order.id,
        amount: gross,
        amountToPay: net,
        currency: order.currency || "eur",
        status: "pending",
        serviceProviderId: order.serviceProviderId,
      },
      transaction,
    });

    await auditLogsRepository.createNewLogRecord(
      {
        orderId: order.id,
        action: AUDIT_LOGS_CONSTANTS.ORDER_UPDATE,
        reason,
        oldValue,
        newValue: order.toJSON(),
        actorType,
        actorId,
      },
      transaction,
    );

    await transaction.commit();

    if (created && notify) {
      await notificationQueue
        .add(NOTIFICATION_EVENTS.ORDER.COMPLETED, { orderId: order.id })
        .catch((error) =>
          errorLogger("Failed to queue order completion notification:", error),
        );
    }
    infoLogger(
      `Order ${order.id} released to payout ${payout.id} (${net} cents net)`,
    );
    return { order, payout, alreadyReleased: !created };
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
}

export const escrowService = {
  releaseOrderToPayout,
  orderAmountCents,
  splitPayout,
};

export default escrowService;
