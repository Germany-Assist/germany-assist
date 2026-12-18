import { Op } from "sequelize";
import db from "../../database/index.js";
import { errorLogger } from "../../utils/loggers.js";
import safetySignalsService from "./safetySignals.service.js";
import {
  PAYMENT_STEERING_KEYWORDS,
  RULE_KEYS,
  SIGNAL_TYPES,
} from "./safety.constants.js";

/**
 * Domain-specific signal recorders (ADR 0013 Layer 1 emission points).
 *
 * Every recorder is failure-isolated: a detection hiccup must never break
 * chat send, checkout, review creation or the Stripe webhook. Signal metadata
 * stores matched keyword labels, counts and time deltas — never raw message
 * or review text (privacy-by-design).
 */

const HOUR_MS = 60 * 60 * 1000;

function hoursBetween(later, earlier) {
  return (new Date(later).getTime() - new Date(earlier).getTime()) / HOUR_MS;
}

/**
 * Last message timestamp (ms epoch) of a chat's JSONB conversation array.
 * Message timestamps are stored as `Date.now().toString()`.
 */
export function lastChatMessageAt(chat) {
  const conversation = Array.isArray(chat?.conversation)
    ? chat.conversation
    : [];
  for (let index = conversation.length - 1; index >= 0; index -= 1) {
    const raw = Number(conversation[index]?.timestamp);
    if (Number.isFinite(raw) && raw > 0) return new Date(raw);
  }
  return null;
}

/**
 * Chat message sent: `contact_share` when contact info was masked and
 * `payment_steering` when the original body matches steering keywords.
 */
export async function recordChatMessageSignals({
  chat,
  userId,
  originalText,
  masked,
}) {
  try {
    const orderId = chat?.orderId ?? null;
    if (masked?.masked && Array.isArray(masked.matches) && masked.matches.length) {
      await safetySignalsService.emitSignal({
        signalType: SIGNAL_TYPES.CONTACT_SHARE,
        entityType: "chat",
        entityId: chat.id,
        actorUserId: userId,
        metadata: {
          matches: masked.matches,
          orderId,
          context: chat?.context || null,
        },
      });
    }

    const text = String(originalText || "").toLowerCase();
    if (text) {
      const matched = PAYMENT_STEERING_KEYWORDS.filter((keyword) =>
        text.includes(keyword),
      );
      if (matched.length) {
        await safetySignalsService.emitSignal({
          signalType: SIGNAL_TYPES.PAYMENT_STEERING,
          entityType: "chat",
          entityId: chat.id,
          actorUserId: userId,
          metadata: { keywords: matched, orderId, context: chat?.context || null },
        });
      }
    }
  } catch (error) {
    errorLogger("recordChatMessageSignals failed:", error);
  }
}

/**
 * Order created: `velocity_anomaly` when the account is younger than the
 * signup-to-purchase threshold. Called from both order creation paths
 * (account-credit checkout and the Stripe payment-success processor).
 */
export async function recordOrderCreatedSignal({ order, transaction = null }) {
  try {
    if (!order?.userId) return;
    await safetySignalsService.withSafetySavepoint(transaction, async (tx) => {
      const rule = await safetySignalsService.getRule(
        RULE_KEYS.SIGNUP_TO_PURCHASE_VELOCITY,
      );
      if (!rule.enabled) return;
      const user = await db.User.findByPk(order.userId, {
        attributes: ["id", "createdAt"],
        transaction: tx,
      });
      if (!user?.createdAt) return;
      const accountAgeHours = hoursBetween(new Date(), user.createdAt);
      if (accountAgeHours > Number(rule.thresholdValue)) return;
      await safetySignalsService.emitSignal({
        signalType: SIGNAL_TYPES.VELOCITY_ANOMALY,
        entityType: "user",
        entityId: order.userId,
        subjectUserId: order.userId,
        metadata: {
          kind: "signup_to_purchase",
          orderId: order.id,
          accountAgeHours: Math.round(accountAgeHours * 100) / 100,
          thresholdHours: Number(rule.thresholdValue),
        },
        transaction: tx,
      });
    });
  } catch (error) {
    errorLogger("recordOrderCreatedSignal failed:", error);
  }
}

/**
 * Provider cancelled/declined an order: `cancellation_after_chat` when the
 * last chat message on the order is inside the configured window.
 */
export async function recordProviderCancellationSignal({
  order,
  actorUserId,
  cancelledBy = "provider",
}) {
  try {
    if (!order?.id) return;
    const rule = await safetySignalsService.getRule(
      RULE_KEYS.POST_CHAT_CANCELLATION_WINDOW,
    );
    if (!rule.enabled) return;
    const chat = await db.Chat.findOne({ where: { orderId: order.id } });
    const lastMessageAt = lastChatMessageAt(chat);
    if (!lastMessageAt) return;
    const hoursSinceLastMessage = hoursBetween(new Date(), lastMessageAt);
    if (hoursSinceLastMessage > Number(rule.thresholdValue)) return;
    await safetySignalsService.emitSignal({
      signalType: SIGNAL_TYPES.CANCELLATION_AFTER_CHAT,
      entityType: "order",
      entityId: order.id,
      actorUserId: actorUserId ?? null,
      subjectUserId: actorUserId ?? null,
      metadata: {
        orderId: order.id,
        serviceProviderId: order.serviceProviderId,
        cancelledBy,
        hoursSinceLastMessage:
          Math.round(hoursSinceLastMessage * 100) / 100,
        windowHours: Number(rule.thresholdValue),
        chatId: chat.id,
      },
    });
  } catch (error) {
    errorLogger("recordProviderCancellationSignal failed:", error);
  }
}

/**
 * Review created: `velocity_anomaly` when the account is younger than the
 * signup-to-review threshold, and `review_burst` when the provider received
 * at least the configured number of reviews inside the window.
 */
export async function recordReviewCreatedSignal({
  review,
  transaction = null,
}) {
  try {
    if (!review?.id) return;
    await safetySignalsService.withSafetySavepoint(transaction, async (tx) => {
      const service = await db.Service.findByPk(review.serviceId, {
        attributes: ["id", "serviceProviderId"],
        transaction: tx,
      });
      if (!service) return;

      const velocityRule = await safetySignalsService.getRule(
        RULE_KEYS.SIGNUP_TO_REVIEW_VELOCITY,
      );
      if (velocityRule.enabled) {
        const user = await db.User.findByPk(review.userId, {
          attributes: ["id", "createdAt"],
          transaction: tx,
        });
        if (user?.createdAt) {
          const accountAgeHours = hoursBetween(new Date(), user.createdAt);
          if (accountAgeHours <= Number(velocityRule.thresholdValue)) {
            await safetySignalsService.emitSignal({
              signalType: SIGNAL_TYPES.VELOCITY_ANOMALY,
              entityType: "user",
              entityId: review.userId,
              subjectUserId: review.userId,
              metadata: {
                kind: "signup_to_review",
                reviewId: review.id,
                serviceId: review.serviceId,
                accountAgeHours: Math.round(accountAgeHours * 100) / 100,
                thresholdHours: Number(velocityRule.thresholdValue),
              },
              transaction: tx,
            });
          }
        }
      }

      const burstRule = await safetySignalsService.getRule(RULE_KEYS.REVIEW_BURST);
      if (!burstRule.enabled) return;
      const since = new Date(
        Date.now() - Number(burstRule.windowHours) * HOUR_MS,
      );
      const serviceIds = await db.Service.findAll({
        where: { serviceProviderId: service.serviceProviderId },
        attributes: ["id"],
        transaction: tx,
        raw: true,
      });
      const ids = serviceIds.map((row) => row.id);
      if (!ids.length) return;
      const reviewCount = await db.Review.count({
        where: {
          serviceId: { [Op.in]: ids },
          createdAt: { [Op.gte]: since },
        },
        transaction: tx,
      });
      if (reviewCount < Number(burstRule.thresholdValue)) return;
      await safetySignalsService.emitSignal({
        signalType: SIGNAL_TYPES.REVIEW_BURST,
        entityType: "service_provider",
        entityId: service.serviceProviderId,
        metadata: {
          reviewId: review.id,
          serviceId: review.serviceId,
          reviewCount,
          windowHours: Number(burstRule.windowHours),
          threshold: Number(burstRule.thresholdValue),
        },
        transaction: tx,
        dedupeHours: Number(burstRule.windowHours),
      });
    });
  } catch (error) {
    errorLogger("recordReviewCreatedSignal failed:", error);
  }
}

/**
 * Stripe `charge.dispute.created` (chargeback): `chargeback_spike` when the
 * provider reaches the configured chargeback count inside the window.
 */
export async function recordChargebackSignal({
  paymentIntentId,
  eventId,
  transaction = null,
}) {
  try {
    if (!paymentIntentId) return;
    await safetySignalsService.withSafetySavepoint(transaction, async (tx) => {
      const order = await db.Order.findOne({
        where: { stripePaymentIntentId: paymentIntentId },
        transaction: tx,
      });
      if (!order) return;
      const rule = await safetySignalsService.getRule(
        RULE_KEYS.CHARGEBACK_THRESHOLD,
      );
      if (!rule.enabled) return;
      const since = new Date(Date.now() - Number(rule.windowHours) * HOUR_MS);
      const existing = await db.SafetySignal.count({
        where: {
          signalType: SIGNAL_TYPES.CHARGEBACK_SPIKE,
          entityType: "service_provider",
          entityId: String(order.serviceProviderId),
          createdAt: { [Op.gte]: since },
          // Only individual chargeback records count toward the threshold; the
          // deduped spike marker carries kind="chargeback_spike" and is excluded.
          metadata: { [Op.contains]: { kind: "chargeback" } },
        },
        transaction: tx,
      });
      const chargebackCount = existing + 1;
      // Every chargeback is recorded individually so provider history stays
      // complete; the spike marker below is additional and deduped per window.
      await safetySignalsService.emitSignal({
        signalType: SIGNAL_TYPES.CHARGEBACK_SPIKE,
        severity: "low",
        score: 0.2,
        entityType: "service_provider",
        entityId: order.serviceProviderId,
        metadata: {
          orderId: order.id,
          stripeEventId: eventId || null,
          chargebackCount,
          windowHours: Number(rule.windowHours),
          kind: "chargeback",
        },
        transaction: tx,
        dedupe: false,
      });
      if (chargebackCount < Number(rule.thresholdValue)) return;
      await safetySignalsService.emitSignal({
        signalType: SIGNAL_TYPES.CHARGEBACK_SPIKE,
        entityType: "service_provider",
        entityId: order.serviceProviderId,
        metadata: {
          orderId: order.id,
          stripeEventId: eventId || null,
          chargebackCount,
          windowHours: Number(rule.windowHours),
          threshold: Number(rule.thresholdValue),
          kind: "chargeback_spike",
        },
        transaction: tx,
        dedupeHours: Number(rule.windowHours),
      });
    });
  } catch (error) {
    errorLogger("recordChargebackSignal failed:", error);
  }
}

const safetyEmissionService = {
  recordChatMessageSignals,
  recordOrderCreatedSignal,
  recordProviderCancellationSignal,
  recordReviewCreatedSignal,
  recordChargebackSignal,
  lastChatMessageAt,
};

export default safetyEmissionService;
