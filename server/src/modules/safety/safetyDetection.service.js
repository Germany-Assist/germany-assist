import { Op, QueryTypes } from "sequelize";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import { errorLogger, infoLogger } from "../../utils/loggers.js";
import safetySignalsService from "./safetySignals.service.js";
import safetySignalsRepository from "./safetySignals.repository.js";
import {
  ACTIVE_SIGNAL_STATUSES,
  RETAINED_SIGNAL_STATUSES,
  RULE_KEYS,
  SIGNAL_RETENTION_DAYS,
  SIGNAL_TYPES,
  SEVERITY_WEIGHTS,
} from "./safety.constants.js";

/**
 * Trust & Safety detection engine (ADR 0013 Layer 2).
 *
 * Scheduled batch analysis over the relational data the platform already
 * collects. Every job swallows its own errors — a cron failure must never
 * crash the API — and every emission is deduped by safetySignalsService so
 * re-runs do not flood the feed.
 */

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const hoursAgo = (hours) => new Date(Date.now() - hours * HOUR_MS);

async function runJob(name, fn) {
  try {
    const result = await fn();
    infoLogger(`safety: ${name} completed`, result ?? "");
    return result;
  } catch (error) {
    errorLogger(`safety: ${name} failed:`, error);
    return null;
  }
}

async function select(sql, replacements) {
  return sequelize.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
  });
}

/**
 * Hourly: providers with at least the configured number of reviews inside
 * the review-burst window (batch counterpart of the creation-time check).
 */
export async function detectReviewBursts() {
  return runJob("detectReviewBursts", async () => {
    const rule = await safetySignalsService.getRule(RULE_KEYS.REVIEW_BURST);
    if (!rule.enabled) return { skipped: "rule disabled" };
    const rows = await select(
      `SELECT s.service_provider_id AS "serviceProviderId",
              COUNT(r.id)::int AS count
         FROM reviews r
         JOIN services s ON s.id = r.service_id
        WHERE r.created_at >= :since
          AND r.deleted_at IS NULL
        GROUP BY s.service_provider_id
       HAVING COUNT(r.id) >= :threshold`,
      {
        since: hoursAgo(Number(rule.windowHours)),
        threshold: Number(rule.thresholdValue),
      },
    );
    let emitted = 0;
    for (const row of rows) {
      const signal = await safetySignalsService.emitSignal({
        signalType: SIGNAL_TYPES.REVIEW_BURST,
        entityType: "service_provider",
        entityId: row.serviceProviderId,
        metadata: {
          reviewCount: Number(row.count),
          windowHours: Number(rule.windowHours),
          threshold: Number(rule.thresholdValue),
          source: "batch",
        },
        ruleKey: RULE_KEYS.REVIEW_BURST,
        dedupeHours: Number(rule.windowHours),
      });
      if (signal) emitted += 1;
    }
    return { providers: rows.length, emitted };
  });
}

/**
 * Hourly: providers whose cancellation rate inside the window exceeds the
 * configured percentage.
 */
export async function detectCancellationPatterns() {
  return runJob("detectCancellationPatterns", async () => {
    const rateRule = await safetySignalsService.getRule(
      RULE_KEYS.CANCELLATION_RATE,
    );
    if (!rateRule.enabled) return { skipped: "rule disabled" };
    const rows = await select(
      `SELECT service_provider_id AS "serviceProviderId",
              COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled
         FROM orders
        WHERE created_at >= :since
          AND deleted_at IS NULL
        GROUP BY service_provider_id`,
      { since: hoursAgo(Number(rateRule.windowHours)) },
    );
    let emitted = 0;
    for (const row of rows) {
      const total = Number(row.total);
      const cancelled = Number(row.cancelled);
      // Require a minimum sample so one cancelled order out of one is not a
      // "pattern".
      if (total < 5) continue;
      const rate = (cancelled / total) * 100;
      if (rate <= Number(rateRule.thresholdValue)) continue;
      const signal = await safetySignalsService.emitSignal({
        signalType: SIGNAL_TYPES.CANCELLATION_AFTER_CHAT,
        severity:
          rate > 2 * Number(rateRule.thresholdValue) ? "high" : "medium",
        score: Math.min(rate / 100, 1),
        entityType: "service_provider",
        entityId: row.serviceProviderId,
        metadata: {
          kind: "cancellation_rate",
          cancellationRate: Math.round(rate * 100) / 100,
          cancelledOrders: cancelled,
          totalOrders: total,
          windowHours: Number(rateRule.windowHours),
          thresholdPercent: Number(rateRule.thresholdValue),
          source: "batch",
        },
        ruleKey: RULE_KEYS.CANCELLATION_RATE,
        dedupeHours: Number(rateRule.windowHours),
      });
      if (signal) emitted += 1;
    }
    return { providers: rows.length, emitted };
  });
}

/**
 * Hourly: accounts whose first order or first review happened abnormally
 * fast after signup (batch counterpart of the creation-time checks).
 */
export async function detectVelocityAnomalies() {
  return runJob("detectVelocityAnomalies", async () => {
    const purchaseRule = await safetySignalsService.getRule(
      RULE_KEYS.SIGNUP_TO_PURCHASE_VELOCITY,
    );
    const reviewRule = await safetySignalsService.getRule(
      RULE_KEYS.SIGNUP_TO_REVIEW_VELOCITY,
    );
    // Look back one day beyond the rule window so the hourly schedule cannot
    // miss accounts that crossed the threshold between runs.
    const lookbackHours =
      Math.max(
        Number(purchaseRule.windowHours) || 24,
        Number(reviewRule.windowHours) || 24,
        24,
      ) + 24;
    const since = hoursAgo(lookbackHours);
    let emitted = 0;

    if (purchaseRule.enabled) {
      const rows = await select(
        `SELECT o.id AS "orderId", o.user_id AS "userId",
                EXTRACT(EPOCH FROM (o.created_at - u.created_at)) / 3600.0 AS "accountAgeHours"
           FROM orders o
           JOIN users u ON u.id = o.user_id
          WHERE o.created_at >= :since
            AND o.deleted_at IS NULL
            AND u.deleted_at IS NULL
            AND o.created_at <= u.created_at + :threshold * INTERVAL '1 hour'`,
        {
          since,
          threshold: Number(purchaseRule.thresholdValue),
        },
      );
      for (const row of rows) {
        const signal = await safetySignalsService.emitSignal({
          signalType: SIGNAL_TYPES.VELOCITY_ANOMALY,
          entityType: "user",
          entityId: row.userId,
          subjectUserId: row.userId,
          metadata: {
            kind: "signup_to_purchase",
            orderId: row.orderId,
            accountAgeHours: Math.round(Number(row.accountAgeHours) * 100) / 100,
            thresholdHours: Number(purchaseRule.thresholdValue),
            source: "batch",
          },
          ruleKey: RULE_KEYS.SIGNUP_TO_PURCHASE_VELOCITY,
        });
        if (signal) emitted += 1;
      }
    }

    if (reviewRule.enabled) {
      const rows = await select(
        `SELECT r.id AS "reviewId", r.user_id AS "userId", r.service_id AS "serviceId",
                EXTRACT(EPOCH FROM (r.created_at - u.created_at)) / 3600.0 AS "accountAgeHours"
           FROM reviews r
           JOIN users u ON u.id = r.user_id
          WHERE r.created_at >= :since
            AND r.deleted_at IS NULL
            AND u.deleted_at IS NULL
            AND r.created_at <= u.created_at + :threshold * INTERVAL '1 hour'`,
        {
          since,
          threshold: Number(reviewRule.thresholdValue),
        },
      );
      for (const row of rows) {
        const signal = await safetySignalsService.emitSignal({
          signalType: SIGNAL_TYPES.VELOCITY_ANOMALY,
          entityType: "user",
          entityId: row.userId,
          subjectUserId: row.userId,
          metadata: {
            kind: "signup_to_review",
            reviewId: row.reviewId,
            serviceId: row.serviceId,
            accountAgeHours: Math.round(Number(row.accountAgeHours) * 100) / 100,
            thresholdHours: Number(reviewRule.thresholdValue),
            source: "batch",
          },
          ruleKey: RULE_KEYS.SIGNUP_TO_REVIEW_VELOCITY,
        });
        if (signal) emitted += 1;
      }
    }
    return { emitted };
  });
}

/**
 * Daily: accounts that share the same analytics browser identifier
 * (anonymous_id) inside the lookback window — the multi-accounting signal
 * available in the data the platform already collects. Only a truncated
 * key fragment is stored in metadata, never the raw identifier.
 */
export async function detectMultiAccounting() {
  return runJob("detectMultiAccounting", async () => {
    const rows = await select(
      `SELECT anonymous_id AS "anonymousId",
              COUNT(DISTINCT user_id)::int AS "accountCount",
              ARRAY_AGG(DISTINCT user_id) AS "userIds"
         FROM analytics_sessions
        WHERE started_at >= :since
          AND user_id IS NOT NULL
        GROUP BY anonymous_id
       HAVING COUNT(DISTINCT user_id) > 1`,
      { since: hoursAgo(48) },
    );
    let emitted = 0;
    for (const row of rows) {
      const userIds = Array.isArray(row.userIds) ? row.userIds : [];
      for (const userId of userIds) {
        const signal = await safetySignalsService.emitSignal({
          signalType: SIGNAL_TYPES.MULTI_ACCOUNT,
          entityType: "user",
          entityId: userId,
          subjectUserId: userId,
          metadata: {
            accountCount: Number(row.accountCount),
            // Truncated fragment for admin correlation only.
            sharedKey: String(row.anonymousId).slice(0, 8),
            otherAccountCount: Number(row.accountCount) - 1,
            source: "batch",
          },
          dedupeHours: 48,
        });
        if (signal) emitted += 1;
      }
    }
    return { sharedIdentifiers: rows.length, emitted };
  });
}

/**
 * Every 6 hours: aggregate active signals into per-entity risk scores
 * (0..1) stored in safety_risk_scores for the admin dashboard.
 *
 * Score model: probabilistic OR over severity weights —
 * `score = 1 - Π(1 - weight(severity))` — so many low signals and one
 * critical signal both move the score, and it never exceeds 1.
 */
export async function computeRiskScores() {
  return runJob("computeRiskScores", async () => {
    const since = hoursAgo(SIGNAL_RETENTION_DAYS * 24);
    const signals = await db.SafetySignal.findAll({
      where: {
        status: { [Op.in]: ACTIVE_SIGNAL_STATUSES },
        createdAt: { [Op.gte]: since },
      },
      raw: true,
    });

    // Resolve order/review entities to their provider in batch.
    const orderIds = [
      ...new Set(
        signals
          .filter((s) => s.entityType === "order")
          .map((s) => Number(s.entityId))
          .filter(Number.isFinite),
      ),
    ];
    const reviewIds = [
      ...new Set(
        signals
          .filter((s) => s.entityType === "review")
          .map((s) => Number(s.entityId))
          .filter(Number.isFinite),
      ),
    ];
    const orderRows = orderIds.length
      ? await select(
          `SELECT id, service_provider_id AS "serviceProviderId", user_id AS "userId"
             FROM orders WHERE id IN (:ids)`,
          { ids: orderIds },
        )
      : [];
    const orderById = new Map(orderRows.map((o) => [Number(o.id), o]));
    const reviewRows = reviewIds.length
      ? await select(
          `SELECT id, service_id AS "serviceId", user_id AS "userId"
             FROM reviews WHERE id IN (:ids)`,
          { ids: reviewIds },
        )
      : [];
    const serviceIds = [
      ...new Set(
        reviewRows.map((r) => Number(r.serviceId)).filter(Number.isFinite),
      ),
    ];
    const serviceRows = serviceIds.length
      ? await select(
          `SELECT id, service_provider_id AS "serviceProviderId"
             FROM services WHERE id IN (:ids)`,
          { ids: serviceIds },
        )
      : [];
    const serviceById = new Map(
      serviceRows.map((s) => [Number(s.id), s]),
    );
    const reviewById = new Map(reviewRows.map((r) => [Number(r.id), r]));

    const entities = new Map(); // key -> { entityType, entityId, weights, breakdown }
    const addTo = (entityType, entityId, signal) => {
      if (entityId === undefined || entityId === null) return;
      const key = `${entityType}:${entityId}`;
      const entry = entities.get(key) || {
        entityType,
        entityId: String(entityId),
        weights: [],
        breakdown: {},
      };
      entry.weights.push(SEVERITY_WEIGHTS[signal.severity] ?? SEVERITY_WEIGHTS.low);
      entry.breakdown[signal.signalType] =
        (entry.breakdown[signal.signalType] || 0) + 1;
      entities.set(key, entry);
    };

    for (const signal of signals) {
      // Primary entity attribution.
      if (signal.entityType === "service_provider") {
        addTo("service_provider", signal.entityId, signal);
      } else if (signal.entityType === "user") {
        addTo("user", signal.entityId, signal);
      } else if (signal.entityType === "order") {
        const order = orderById.get(Number(signal.entityId));
        if (order) addTo("service_provider", order.serviceProviderId, signal);
      } else if (signal.entityType === "review") {
        const review = reviewById.get(Number(signal.entityId));
        const service = review
          ? serviceById.get(Number(review.serviceId))
          : null;
        if (service) {
          addTo("service_provider", service.serviceProviderId, signal);
        }
      }
      // Person attribution: the subject (and for chat/review signals the
      // actor) is the account the signal is about.
      if (signal.subjectUserId) {
        addTo("user", signal.subjectUserId, signal);
      } else if (
        signal.actorUserId &&
        (signal.entityType === "chat" || signal.entityType === "review")
      ) {
        addTo("user", signal.actorUserId, signal);
      }
    }

    const now = new Date();
    for (const entry of entities.values()) {
      const score = Math.min(
        1,
        1 - entry.weights.reduce((product, w) => product * (1 - w), 1),
      );
      await db.SafetyRiskScore.upsert({
        entityType: entry.entityType,
        entityId: entry.entityId,
        score: Math.round(score * 1000) / 1000,
        signalCount: entry.weights.length,
        breakdown: entry.breakdown,
        computedAt: now,
      });
    }
    // Drop stale rows for entities that no longer have active signals.
    const existing = await db.SafetyRiskScore.findAll({
      attributes: ["id", "entityType", "entityId"],
      raw: true,
    });
    const staleIds = existing
      .filter(
        (row) => !entities.has(`${row.entityType}:${row.entityId}`),
      )
      .map((row) => row.id);
    if (staleIds.length) {
      await db.SafetyRiskScore.destroy({ where: { id: { [Op.in]: staleIds } } });
    }
    return { scored: entities.size, signals: signals.length };
  });
}

/**
 * Daily: purge raw signals older than the retention window, keeping
 * confirmed/escalated cases indefinitely (ADR 0013 retention policy).
 */
export async function purgeOldSignals() {
  return runJob("purgeOldSignals", async () => {
    const olderThan = new Date(Date.now() - SIGNAL_RETENTION_DAYS * DAY_MS);
    const deleted = await safetySignalsRepository.purgeOldSignals({
      olderThan,
      keepStatuses: RETAINED_SIGNAL_STATUSES,
    });
    return { deleted };
  });
}

const safetyDetectionService = {
  detectReviewBursts,
  detectCancellationPatterns,
  detectVelocityAnomalies,
  detectMultiAccounting,
  computeRiskScores,
  purgeOldSignals,
};

export default safetyDetectionService;
