import { Op } from "sequelize";
import db from "../database/index.js";
import { sequelize } from "../configs/database.js";
import {
  AUDIT_LOGS_CONSTANTS,
  NOTIFICATION_EVENTS,
} from "../configs/constants.js";
import { AppError } from "../utils/error.class.js";
import auditLogsRepository from "../modules/auditLogs/auditLogs.repository.js";
import notificationQueue from "../jobs/queues/notification.queue.js";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import { orderAmountCents, splitPayout } from "../utils/money.util.js";
import ledgerService from "./ledger.service.js";
import refundService from "./refund.service.js";
import affiliateCommissionService from "./affiliateCommission.service.js";

export { orderAmountCents, splitPayout };

/**
 * Marks an order as completed and creates (or returns) the provider payout.
 * A payout row is the provider's available balance until it is withdrawn.
 *
 * Pass `transaction` to run inside an existing transaction (the caller then
 * owns commit/rollback and completion notifications). `grossCents` overrides
 * the payout base after a partial refund while leaving order.amount intact for
 * invoices and history.
 */
export async function releaseOrderToPayout({
  orderId,
  actorType = AUDIT_LOGS_CONSTANTS.ACTOR_SYSTEM,
  actorId = null,
  reason = "Escrow released",
  notify = true,
  transaction: externalTransaction = null,
  grossCents = null,
}) {
  const ownsTransaction = !externalTransaction;
  const transaction = externalTransaction || (await sequelize.transaction());
  let order;
  let payout = null;
  let created = false;
  try {
    order = await db.Order.findByPk(orderId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!order) {
      throw new AppError(404, "Order not found", true, "Order not found");
    }

    if (order.status === "completed") {
      payout = await db.Payout.findOne({
        where: { orderId: order.id },
        transaction,
      });
      if (ownsTransaction) await transaction.commit();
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
    if (order.cancelledAt) {
      throw new AppError(
        409,
        "A cancelled order cannot be released to payout",
        true,
        "Order was cancelled",
      );
    }

    // Re-check the ledger refund state under the order lock. A normal escrow
    // release must have no refund entries at all; the only legitimate release
    // with a prior refund is a partial-refund dispute that passes grossCents,
    // and even then the order must not be fully refunded.
    const refundState = await refundService.getOrderRefundState(
      order,
      transaction,
    );
    if (
      grossCents === null ||
      grossCents === undefined
    ) {
      if (
        order.refundedAt ||
        (refundState.existingMethod && refundState.existingMethod !== "none")
      ) {
        throw new AppError(
          409,
          "A refunded or cancelled order cannot be released to payout",
          true,
          "Order was refunded",
        );
      }
    } else if (refundState.remainingTotalCents <= 0) {
      throw new AppError(
        409,
        "A fully refunded order cannot be released to payout",
        true,
        "Order was fully refunded",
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
    const baseCents =
      grossCents === null || grossCents === undefined
        ? orderAmountCents(order)
        : Math.max(Math.round(Number(grossCents) || 0), 0);
    const { gross, net } = splitPayout(baseCents);
    await order.update({ status: "completed" }, { transaction });

    if (gross > 0) {
      [payout, created] = await db.Payout.findOrCreate({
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
      if (created) {
        await ledgerService.recordProviderEarning(
          {
            order,
            netCents: net,
            reference: `order:${order.id}:earning`,
          },
          transaction,
        );
      }
    }

    // Affiliate commission (ADR 0014 D3): 1% of the gross order amount from
    // the platform's fee share, in the same transaction as the release. A
    // no-op for orders whose client was not referred by an active affiliate.
    await affiliateCommissionService.createAffiliateCommission(
      { order, grossCents: baseCents, transaction },
      { notify },
    );

    await auditLogsRepository.createNewLogRecord(
      {
        orderId: order.id,
        action: AUDIT_LOGS_CONSTANTS.ORDER_UPDATE,
        reason,
        oldValue,
        newValue: {
          ...order.toJSON(),
          payoutGrossCents: gross,
          payoutNetCents: net,
        },
        actorType,
        actorId,
      },
      transaction,
    );

    if (ownsTransaction) await transaction.commit();

    if (created && notify) {
      await notificationQueue
        .add(NOTIFICATION_EVENTS.ORDER.COMPLETED, { orderId: order.id })
        .catch((error) =>
          errorLogger("Failed to queue order completion notification:", error),
        );
    }
    infoLogger(
      payout
        ? `Order ${order.id} released to payout ${payout.id} (${net} cents net)`
        : `Order ${order.id} completed with no payout (zero-value order)`,
    );
    return { order, payout, alreadyReleased: !created, payoutCreated: created };
  } catch (error) {
    if (ownsTransaction && !transaction.finished) await transaction.rollback();
    throw error;
  }
}

export const escrowService = {
  releaseOrderToPayout,
  orderAmountCents,
  splitPayout,
};

export default escrowService;
