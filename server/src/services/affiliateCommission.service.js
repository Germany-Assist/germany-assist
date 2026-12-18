import db from "../database/index.js";
import { NOTIFICATION_EVENTS } from "../configs/constants.js";
import notificationQueue from "../jobs/queues/notification.queue.js";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import ledgerService from "./ledger.service.js";

/**
 * Affiliate commission engine (ADR 0014 D3).
 *
 * Commissions are 1% (AffiliateProfile.commissionRate) of the total order
 * amount paid (gross), taken from the platform's fee share — the provider's
 * 80% net is never touched. Creation happens inside
 * escrowService.releaseOrderToPayout in the same transaction, so the order's
 * idempotency check plus the unique order_id on affiliate_commissions make
 * duplicates impossible. Clawback runs inside refundOrderToClient in the same
 * transaction as the refund.
 */

/**
 * Create the commission for a completed order when the ordering client was
 * attributed to an active affiliate. No-op (returns null) for non-referred
 * orders, suspended/terminated affiliates and zero-value commissions.
 *
 * Must be called inside the release transaction.
 */
export async function createAffiliateCommission(
  { order, grossCents, transaction = null },
  { notify = true } = {},
) {
  if (!order?.userId) return null;
  const client = await db.User.findByPk(order.userId, {
    attributes: ["id", "referredByAffiliateId", "email"],
    transaction,
  });
  const affiliateId = client?.referredByAffiliateId;
  if (!affiliateId) return null;

  const profile = await db.AffiliateProfile.findByPk(affiliateId, {
    transaction,
  });
  // Only active affiliates earn; suspended/terminated ones keep historical
  // rows but earn nothing new.
  if (!profile || profile.status !== "active") return null;

  // Self-referral prevention: never pay out on the affiliate's own orders.
  if (
    client.email &&
    profile.userId &&
    client.id === profile.userId
  ) {
    return null;
  }

  const rate = Number(profile.commissionRate);
  const baseCents = Math.max(Math.round(Number(grossCents) || 0), 0);
  if (!Number.isFinite(rate) || rate <= 0 || baseCents <= 0) return null;
  const amountCents = Math.round(baseCents * rate);
  if (amountCents <= 0) return null;

  const [commission, created] = await db.AffiliateCommission.findOrCreate({
    where: { orderId: order.id },
    defaults: {
      affiliateProfileId: profile.id,
      orderId: order.id,
      clientUserId: client.id,
      orderGrossCents: baseCents,
      commissionRate: rate,
      amountCents,
      currency: order.currency || "eur",
      status: "pending",
    },
    transaction,
  });
  if (!created) return commission;

  // Signed positive credit to the affiliate's user ledger. The reference is
  // deterministic so retries stay idempotent at the ledger level too.
  await ledgerService.postEntry(
    {
      userId: profile.userId,
      orderId: order.id,
      kind: "affiliate_commission",
      amount: amountCents / 100,
      currency: order.currency || "eur",
      description: "Affiliate commission",
      reference: `order:${order.id}:affiliate-commission`,
      metadata: {
        affiliateProfileId: profile.id,
        commissionId: commission.id,
        commissionRate: rate,
        orderGrossCents: baseCents,
      },
      actorType: "system",
    },
    transaction,
  );

  if (notify) {
    await notificationQueue
      .add(NOTIFICATION_EVENTS.AFFILIATE.COMMISSION_EARNED, {
        commissionId: commission.id,
      })
      .catch((error) =>
        errorLogger("Failed to queue affiliate commission notification:", error),
      );
  }
  infoLogger(
    `Affiliate commission ${commission.id} created for order ${order.id} (${amountCents} cents)`,
  );
  return commission;
}

/**
 * Claw back the commission of a refunded order: mark the row clawed_back and
 * post a reversing (negative) ledger entry. Idempotent — a second call is a
 * no-op. Must be called inside the refund transaction.
 */
export async function clawbackAffiliateCommission(
  { orderId, reason = "Order refunded", transaction = null },
  { notify = true } = {},
) {
  const commission = await db.AffiliateCommission.findOne({
    where: { orderId },
    transaction,
    lock: transaction?.LOCK?.UPDATE,
  });
  if (!commission || commission.status === "clawed_back") return null;

  // Commissions already paid out are still clawed back on paper; the reversing
  // ledger entry makes the debit visible and the next batch simply excludes
  // the row. Pending/payable rows never get paid.
  await commission.update(
    { status: "clawed_back" },
    { transaction },
  );

  const profile = await db.AffiliateProfile.findByPk(
    commission.affiliateProfileId,
    { attributes: ["id", "userId"], transaction },
  );
  if (profile?.userId && commission.amountCents > 0) {
    await ledgerService.postEntry(
      {
        userId: profile.userId,
        orderId,
        kind: "affiliate_commission",
        amount: -(commission.amountCents / 100),
        currency: commission.currency || "eur",
        description: `Affiliate commission clawback: ${reason}`,
        reference: `order:${orderId}:affiliate-commission-clawback`,
        metadata: {
          affiliateProfileId: profile.id,
          commissionId: commission.id,
          reason,
        },
        actorType: "system",
      },
      transaction,
    );
  }

  if (notify && profile?.userId) {
    await notificationQueue
      .add(NOTIFICATION_EVENTS.AFFILIATE.COMMISSION_CLAWED_BACK, {
        commissionId: commission.id,
      })
      .catch((error) =>
        errorLogger("Failed to queue affiliate clawback notification:", error),
      );
  }
  infoLogger(
    `Affiliate commission ${commission.id} clawed back for order ${orderId}`,
  );
  return commission;
}

const affiliateCommissionService = {
  createAffiliateCommission,
  clawbackAffiliateCommission,
};

export default affiliateCommissionService;
