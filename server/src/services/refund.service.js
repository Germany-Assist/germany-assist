import { Op } from "sequelize";
import db from "../database/index.js";
import ledgerService from "./ledger.service.js";
import affiliateCommissionService from "./affiliateCommission.service.js";
import stripeUtils from "../utils/stripe.util.js";
import { AppError } from "../utils/error.class.js";
import { errorLogger, infoLogger } from "../utils/loggers.js";

const toCents = (value) => Math.round((Number(value) || 0) * 100);
const toEuros = (cents) => Math.round(Number(cents) || 0) / 100;

/**
 * Current refund position for an order, derived from the ledger. Legacy orders
 * created before ledger checkout rows fall back to the full order amount.
 */
export async function getOrderRefundState(order, transaction = null) {
  if (!order) {
    return {
      cardEuros: 0,
      creditEuros: 0,
      totalEuros: 0,
      cardRefundedCents: 0,
      creditRefundedCents: 0,
      remainingCardCents: 0,
      remainingCreditCents: 0,
      remainingTotalCents: 0,
      remainingTotalEuros: 0,
      existingMethod: "none",
    };
  }
  const breakdown = await ledgerService.getOrderCheckoutBreakdown(
    order,
    transaction,
  );
  const refundEntries = await db.LedgerEntry.findAll({
    where: {
      orderId: order.id,
      kind: { [Op.in]: ["refund_card", "refund"] },
    },
    attributes: ["kind", "amount", "metadata", "createdAt"],
    order: [["createdAt", "ASC"]],
    transaction,
  });
  let cardRefundedCents = 0;
  let creditRefundedCents = 0;
  let lastCardRefundId = null;
  let lastCardRefundStatus = null;
  for (const entry of refundEntries) {
    const cents = toCents(Math.abs(Number(entry.amount) || 0));
    if (entry.kind === "refund_card") {
      cardRefundedCents += cents;
      lastCardRefundId = entry.metadata?.stripeRefundId || lastCardRefundId;
      lastCardRefundStatus = entry.metadata?.stripeRefundStatus || "succeeded";
    } else {
      creditRefundedCents += cents;
    }
  }
  const cardCents = toCents(breakdown.cardEuros);
  const creditCents = toCents(breakdown.creditEuros);
  // Legacy orders have no checkout rows, so a fallback credit refund can
  // exceed the (zero) credit bucket. Treat that overflow as reducing the
  // remaining card/total amount so an already-refunded order reports zero.
  const creditOverflowCents = Math.max(
    creditRefundedCents - creditCents,
    0,
  );
  const effectiveCardRefundedCents = cardRefundedCents + creditOverflowCents;
  const effectiveCreditRefundedCents = Math.min(
    creditRefundedCents,
    creditCents,
  );
  const remainingCardCents = Math.max(
    cardCents - effectiveCardRefundedCents,
    0,
  );
  const remainingCreditCents = Math.max(
    creditCents - effectiveCreditRefundedCents,
    0,
  );
  const remainingTotalCents = remainingCardCents + remainingCreditCents;
  const existingMethod =
    cardRefundedCents > 0
      ? creditRefundedCents > 0
        ? "mixed"
        : "card"
      : creditRefundedCents > 0
        ? "credit"
        : "none";
  return {
    ...breakdown,
    cardRefundedCents,
    creditRefundedCents,
    remainingCardCents,
    remainingCreditCents,
    remainingTotalCents,
    remainingTotalEuros: toEuros(remainingTotalCents),
    lastCardRefundId,
    lastCardRefundStatus,
    existingMethod,
  };
}

/**
 * Refund up to the remaining paid amount. Card money is returned through
 * Stripe when possible; credit already used at checkout is returned as credit.
 * If Stripe is unavailable or fails, the fallback is recorded explicitly as
 * credit and reported to the caller instead of failing silently.
 *
 * `amountEuros` omitted refunds everything still unrefunded. Used by provider
 * decline/cancel/expiry and dispute resolutions.
 */
export async function refundOrderToClient({
  order,
  amountEuros = null,
  reason,
  actorType = "system",
  actorId = null,
  transaction = null,
  idempotencyKey = null,
  metadata = {},
}) {
  if (!order) {
    throw new AppError(404, "Order not found", true, "Order not found");
  }
  const state = await getOrderRefundState(order, transaction);
  if (state.remainingTotalCents <= 0) {
    return {
      method: state.existingMethod || "none",
      amountEuros: 0,
      cardEuros: 0,
      creditEuros: 0,
      refundId: state.lastCardRefundId || null,
      refundStatus: state.lastCardRefundStatus || null,
      alreadyRefunded: true,
      fallbackToCredit: false,
    };
  }

  const targetCents =
    amountEuros === null || amountEuros === undefined
      ? state.remainingTotalCents
      : toCents(amountEuros);
  if (!Number.isFinite(targetCents) || targetCents <= 0) {
    throw new AppError(
      422,
      "Refund amount must be greater than zero",
      true,
      "Invalid refund amount",
    );
  }
  if (targetCents > state.remainingTotalCents) {
    throw new AppError(
      409,
      "Refund amount exceeds the remaining paid amount",
      true,
      "Refund exceeds paid amount",
    );
  }

  let cardCents = Math.min(targetCents, state.remainingCardCents);
  let creditCents = targetCents - cardCents;
  const paymentIntentId = String(order.stripePaymentIntentId || "");
  const canUseStripe =
    cardCents > 0 &&
    stripeUtils.isStripeConfigured() &&
    /^pi_/.test(paymentIntentId) &&
    !/^pi_(dev|test)_/.test(paymentIntentId);

  let refund = null;
  let stripeError = null;
  let fallbackToCredit = false;
  if (canUseStripe) {
    const cardTotalAfter = state.cardRefundedCents + cardCents;
    const key =
      idempotencyKey ||
      (state.cardRefundedCents === 0 && cardCents === toCents(state.cardEuros)
        ? `order-${order.id}-refund`
        : `order-${order.id}-refund-${cardTotalAfter}`);
    try {
      refund = await stripeUtils.createRefund({
        paymentIntentId,
        amount: cardCents,
        reason: reason || "requested_by_customer",
        metadata: { ...metadata, orderId: order.id },
        idempotencyKey: key,
      });
      infoLogger(`Refund ${refund.id} created for order ${order.id}`);
    } catch (error) {
      stripeError = error?.message || "Stripe refund failed";
      errorLogger(
        `Stripe refund failed for order ${order.id}; issuing account credit instead:`,
        error,
      );
    }
  }

  if (cardCents > 0 && !refund) {
    // No Stripe refund happened (not configured, unsupported intent, or a
    // transient error). Return the full requested amount as account credit.
    creditCents = targetCents;
    cardCents = 0;
    fallbackToCredit = true;
  } else if (cardCents === 0 && creditCents > 0) {
    fallbackToCredit = Boolean(stripeError);
  }

  if (cardCents > 0) {
    const reference =
      state.cardRefundedCents === 0 && cardCents === toCents(state.cardEuros)
        ? null
        : `order:${order.id}:refund-card:${state.cardRefundedCents + cardCents}`;
    await ledgerService.recordCardRefund({
      order,
      amount: toEuros(cardCents),
      reason: reason || "Refund to card",
      actorType,
      actorId,
      stripeRefundId: refund?.id || null,
      reference,
      metadata: { ...metadata, refundMethod: "card" },
      transaction,
    });
  }
  if (creditCents > 0) {
    let reference = null;
    if (refund && state.creditRefundedCents === 0) {
      reference = `order:${order.id}:refund-credit`;
    } else if (state.creditRefundedCents > 0) {
      reference = `order:${order.id}:refund:${state.creditRefundedCents + creditCents}`;
    }
    if (refund) {
      await ledgerService.postEntry(
        {
          userId: order.userId,
          orderId: order.id,
          kind: "refund",
          amount: toEuros(creditCents),
          currency: order.currency || "eur",
          description: reason || "Refund to account credit",
          reference,
          metadata: {
            ...metadata,
            stripeRefundId: refund.id,
            refundMethod: "credit",
          },
          actorType,
          actorId,
        },
        transaction,
      );
    } else {
      await ledgerService.recordRefundCredit({
        order,
        amount: toEuros(creditCents),
        reason: reason || "Refund to account credit",
        actorType,
        actorId,
        stripeRefundId: refund?.id || null,
        reference:
          state.creditRefundedCents > 0
            ? `order:${order.id}:refund:${state.creditRefundedCents + creditCents}`
            : null,
        metadata: { ...metadata, refundMethod: "credit" },
        transaction,
      });
    }
  }

  const method =
    cardCents > 0 && creditCents > 0
      ? "mixed"
      : cardCents > 0
        ? "card"
        : creditCents > 0
          ? "credit"
          : "none";

  // Affiliate commission clawback (ADR 0014 D3): a refunded order reverses
  // its commission in the same transaction as the refund. No-op when the
  // order never generated a commission.
  await affiliateCommissionService.clawbackAffiliateCommission(
    { orderId: order.id, reason: reason || "Order refunded", transaction },
  );

  return {
    method,
    amountEuros: toEuros(targetCents),
    cardEuros: toEuros(cardCents),
    creditEuros: toEuros(creditCents),
    refundId: refund?.id || null,
    refundStatus: refund?.status || null,
    alreadyRefunded: false,
    fallbackToCredit,
    stripeError,
  };
}

const refundService = {
  getOrderRefundState,
  refundOrderToClient,
};

export default refundService;
