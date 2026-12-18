import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import { errorLogger } from "../../utils/loggers.js";
import safetySignalsRepository from "./safetySignals.repository.js";
import {
  DEFAULT_SIGNAL_SCORES,
  DEFAULT_SIGNAL_SEVERITY,
  RULE_DEFAULTS,
  SEVERITY_WEIGHTS,
  SIGNAL_TYPES,
} from "./safety.constants.js";

/**
 * Signal emission + alert-rule access for the Trust & Safety system
 * (ADR 0013 Layer 1).
 *
 * Emission is deliberately failure-isolated: a safety signal must never break
 * the request path that produced it (chat send, checkout, review). Errors are
 * logged and `null` is returned.
 */

const VALID_SIGNAL_TYPES = new Set(Object.values(SIGNAL_TYPES));

// Short-lived cache so high-traffic emission points (chat messages) do not
// query safety_alert_rules on every call. Admin edits become visible within
// RULE_CACHE_TTL_MS.
const RULE_CACHE_TTL_MS = 60 * 1000;
let ruleCache = { at: 0, rules: null };

function clampScore(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.min(Math.max(numeric, 0), 1);
}

export function scoreToSeverity(score) {
  const value = clampScore(score);
  if (value >= 0.75) return "critical";
  if (value >= 0.5) return "high";
  if (value >= 0.25) return "medium";
  return "low";
}

/**
 * Read one alert rule, preferring the live DB row and falling back to the
 * seeded defaults when the table is unavailable or the row is missing.
 */
export async function getRule(ruleKey) {
  const fallback = RULE_DEFAULTS[ruleKey] || {
    label: ruleKey,
    enabled: true,
    thresholdValue: 0,
    windowHours: 24,
    channels: ["in_app"],
    adminRoles: ["admin", "super_admin"],
  };
  try {
    if (!ruleCache.rules || Date.now() - ruleCache.at > RULE_CACHE_TTL_MS) {
      const rows = await db.SafetyAlertRule.findAll({ raw: true });
      const rules = {};
      for (const row of rows) {
        rules[row.ruleKey] = {
          label: row.label,
          enabled: Boolean(row.enabled),
          thresholdValue: Number(row.thresholdValue),
          windowHours: Number(row.windowHours),
          channels: Array.isArray(row.channels) ? row.channels : ["in_app"],
          adminRoles: Array.isArray(row.adminRoles)
            ? row.adminRoles
            : ["admin", "super_admin"],
        };
      }
      ruleCache = { at: Date.now(), rules };
    }
    return ruleCache.rules[ruleKey] || fallback;
  } catch (error) {
    errorLogger("Failed to read safety alert rules, using defaults:", error);
    return fallback;
  }
}

/** Test/admin hook: drop the cached rules so edits apply immediately. */
export function clearRuleCache() {
  ruleCache = { at: 0, rules: null };
}

/**
 * Run safety queries inside a SAVEPOINT of the caller's transaction.
 *
 * Postgres aborts the whole transaction on any error, and a JS try/catch
 * cannot un-abort it — so emission that shares a request transaction (review
 * creation, checkout, Stripe processing) must be able to fail without taking
 * the user's transaction down with it. Rolling back to the savepoint keeps
 * the outer transaction usable; without a parent transaction the function
 * simply runs unscoped.
 */
export async function withSafetySavepoint(parentTransaction, fn) {
  if (!parentTransaction) return fn(null);
  let savepoint;
  try {
    savepoint = await sequelize.transaction({
      transaction: parentTransaction,
    });
  } catch (error) {
    errorLogger("safety: could not open savepoint:", error);
    return null;
  }
  try {
    const result = await fn(savepoint);
    if (!savepoint.finished) await savepoint.commit();
    return result;
  } catch (error) {
    if (!savepoint.finished) {
      await savepoint.rollback().catch(() => {});
    }
    errorLogger("safety: emission rolled back to savepoint:", error);
    return null;
  }
}

/**
 * Emit a safety signal. Dedupes against an existing active signal of the same
 * type + entity inside the dedupe window (default 24h) unless `dedupe: false`.
 *
 * @returns the created (or duplicate) signal, or null when emission failed or
 * was skipped because the rule is disabled.
 */
export async function emitSignal({
  signalType,
  severity = null,
  entityType,
  entityId,
  actorUserId = null,
  subjectUserId = null,
  metadata = {},
  score = null,
  transaction = null,
  dedupe = true,
  dedupeHours = undefined,
  ruleKey = null,
}) {
  try {
    if (!VALID_SIGNAL_TYPES.has(signalType)) {
      errorLogger(`emitSignal: unknown signal type "${signalType}"`);
      return null;
    }
    if (!entityType || entityId === undefined || entityId === null) {
      errorLogger(`emitSignal: entityType/entityId required for ${signalType}`);
      return null;
    }
    if (ruleKey) {
      const rule = await getRule(ruleKey);
      if (!rule.enabled) return null;
    }
    const resolvedScore = clampScore(
      score ?? DEFAULT_SIGNAL_SCORES[signalType] ?? 0.3,
    );
    const resolvedSeverity =
      severity ||
      DEFAULT_SIGNAL_SEVERITY[signalType] ||
      scoreToSeverity(resolvedScore);
    const normalizedEntityId = String(entityId);

    if (dedupe) {
      const duplicate = await safetySignalsRepository.findRecentDuplicate(
        { signalType, entityType, entityId: normalizedEntityId },
        { withinHours: dedupeHours, transaction },
      );
      if (duplicate) return duplicate;
    }

    return await safetySignalsRepository.createSignal(
      {
        signalType,
        severity: resolvedSeverity,
        entityType,
        entityId: normalizedEntityId,
        actorUserId: actorUserId ?? null,
        subjectUserId: subjectUserId ?? null,
        metadata: metadata && typeof metadata === "object" ? metadata : {},
        score: resolvedScore,
        status: "open",
      },
      transaction,
    );
  } catch (error) {
    errorLogger(`emitSignal failed for ${signalType}:`, error);
    return null;
  }
}

/**
 * Severity weight helper shared by the risk score computation.
 */
export function severityWeight(severity) {
  return SEVERITY_WEIGHTS[severity] ?? SEVERITY_WEIGHTS.low;
}

const safetySignalsService = {
  emitSignal,
  getRule,
  clearRuleCache,
  withSafetySavepoint,
  scoreToSeverity,
  severityWeight,
};

export default safetySignalsService;
