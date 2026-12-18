import { Op } from "sequelize";
import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import { errorLogger, infoLogger } from "../../utils/loggers.js";
import { escapeHtml } from "../../utils/escapeHtml.util.js";
import emailService from "../../services/email/email.service.js";
import safetySignalsService from "./safetySignals.service.js";
import safetySignalsRepository from "./safetySignals.repository.js";
import {
  RULE_DEFAULTS,
  SIGNAL_STATUSES,
  SIGNAL_TYPES,
} from "./safety.constants.js";

/**
 * Alert lifecycle + admin notification for the Trust & Safety system
 * (ADR 0013 Layer 2 alerting).
 *
 * - In-app alerts live in the shared admin inbox (`isAdmin: true`, tag
 *   `safety_alert`) so every admin role named in the rule sees them.
 * - Email alerts are sent for critical/high severity signals when the rule
 *   names the `email` channel.
 * - Enforcement stays manual: alerts never suspend or warn anyone (ADR 0013
 *   consequences).
 */

const SIGNAL_URL = "/dashboard/admin/trust-safety";
const SAFETY_TAG = "safety_alert";

const SIGNAL_TYPE_LABELS = {
  [SIGNAL_TYPES.CONTACT_SHARE]: "Contact info shared",
  [SIGNAL_TYPES.PAYMENT_STEERING]: "Payment steering language",
  [SIGNAL_TYPES.CANCELLATION_AFTER_CHAT]: "Cancellation after chat",
  [SIGNAL_TYPES.REVIEW_BURST]: "Review burst",
  [SIGNAL_TYPES.VELOCITY_ANOMALY]: "Velocity anomaly",
  [SIGNAL_TYPES.MULTI_ACCOUNT]: "Possible multi-accounting",
  [SIGNAL_TYPES.CHARGEBACK_SPIKE]: "Chargeback activity",
  [SIGNAL_TYPES.SELF_DEALING]: "Possible self-dealing",
};

export function signalTypeLabel(signalType) {
  return SIGNAL_TYPE_LABELS[signalType] || signalType;
}

function notificationTypeFor(severity) {
  if (severity === "critical" || severity === "high") return "alert";
  if (severity === "medium") return "warning";
  return "info";
}

async function getAdminRecipients(adminRoles = ["admin", "super_admin"]) {
  const roles = Array.isArray(adminRoles) && adminRoles.length
    ? adminRoles
    : ["admin", "super_admin"];
  const users = await db.User.findAll({
    attributes: ["id", "email"],
    where: { isVerified: true },
    include: [
      {
        model: db.UserRole,
        attributes: [],
        where: { role: roles, isActive: true },
        required: true,
      },
    ],
  });
  return [
    ...new Set(
      users
        .map((user) => String(user.email || "").trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
}

function signalSummary(signal) {
  const label = signalTypeLabel(signal.signalType);
  const entity = `${signal.entityType} #${signal.entityId}`;
  return `${label} on ${entity} (severity: ${signal.severity}, score: ${Number(signal.score).toFixed(2)})`;
}

/**
 * Create the in-app admin notification for a freshly emitted signal and send
 * the email alert when the matched rule names the email channel. Deduped per
 * signal id through Notification.metadata.safetySignalId.
 */
export async function notifySignalCreated(signal, { rule = null } = {}) {
  try {
    if (!signal?.id) return { notified: false };
    const channels = Array.isArray(rule?.channels) ? rule.channels : ["in_app"];
    const adminRoles = Array.isArray(rule?.adminRoles)
      ? rule.adminRoles
      : ["admin", "super_admin"];
    const summary = signalSummary(signal);

    if (channels.includes("in_app")) {
      // Dedupe per signal id. metadata is a JSON column, so compare in JS
      // instead of relying on JSONB path operators.
      const recent = await db.Notification.findAll({
        where: {
          tag: SAFETY_TAG,
          createdAt: { [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
        attributes: ["metadata"],
        raw: true,
      });
      const exists = recent.some(
        (row) => row.metadata?.safetySignalId === signal.id,
      );
      if (!exists) {
        await db.Notification.create({
          isAdmin: true,
          type: notificationTypeFor(signal.severity),
          category: "system",
          tag: SAFETY_TAG,
          title: `Trust & Safety: ${signalTypeLabel(signal.signalType)}`,
          isUrgent: signal.severity === "critical",
          message: summary,
          url: SIGNAL_URL,
          metadata: {
            safetySignalId: signal.id,
            signalType: signal.signalType,
            severity: signal.severity,
            entityType: signal.entityType,
            entityId: String(signal.entityId),
          },
        });
      }
    }

    if (
      channels.includes("email") &&
      (signal.severity === "critical" || signal.severity === "high")
    ) {
      const recipients = await getAdminRecipients(adminRoles);
      if (recipients.length) {
        const subject = `[Germany Assist Trust & Safety] ${signalTypeLabel(signal.signalType)} (${signal.severity})`;
        const html = `
          <p>${escapeHtml(summary)}</p>
          <p>Open the admin panel to review: <a href="${escapeHtml(SIGNAL_URL)}">${escapeHtml(SIGNAL_URL)}</a></p>
          <p style="color:#666;font-size:12px;">This is an automated detection alert. Enforcement actions remain manual admin decisions.</p>
        `;
        const result = await emailService.sendEmail({
          to: recipients,
          subject,
          html,
        });
        infoLogger(
          `safety: email alert for signal ${signal.id} sent=${Boolean(result?.sent)} recipients=${recipients.length}`,
        );
      }
    }
    return { notified: true };
  } catch (error) {
    errorLogger(`safety: notifySignalCreated failed for ${signal?.id}:`, error);
    return { notified: false };
  }
}

/**
 * Lifecycle transition for a signal (review / dismiss / confirm / escalate).
 * Enforcement actions themselves stay in the existing admin tools.
 */
export async function setSignalStatus(id, status, { adminUserId = null } = {}) {
  if (!SIGNAL_STATUSES.includes(status)) {
    throw new AppError(422, `Invalid signal status: ${status}`, true, "Invalid status");
  }
  const signal = await safetySignalsRepository.findById(id);
  if (!signal) {
    throw new AppError(404, "Signal not found", true, "Signal not found");
  }
  await signal.update({
    status,
    metadata: {
      ...(signal.metadata || {}),
      lastStatusChange: {
        status,
        by: adminUserId,
        at: new Date().toISOString(),
      },
    },
  });
  return signal;
}

/* ------------------------------ alert rules ----------------------------- */

export async function listRules() {
  const rows = await db.SafetyAlertRule.findAll({
    order: [["ruleKey", "ASC"]],
    raw: true,
  });
  const byKey = new Map(rows.map((row) => [row.ruleKey, row]));
  // Include defaults for rules that have no row yet so the admin UI can render
  // the complete, tunable set.
  return Object.entries(RULE_DEFAULTS).map(([ruleKey, fallback]) => {
    const row = byKey.get(ruleKey);
    if (!row) return { ruleKey, ...fallback };
    return {
      ruleKey,
      label: row.label,
      enabled: Boolean(row.enabled),
      thresholdValue: Number(row.thresholdValue),
      windowHours: Number(row.windowHours),
      channels: Array.isArray(row.channels) ? row.channels : ["in_app"],
      adminRoles: Array.isArray(row.adminRoles)
        ? row.adminRoles
        : ["admin", "super_admin"],
    };
  });
}

export async function updateRule(ruleKey, patch = {}) {
  if (!RULE_DEFAULTS[ruleKey]) {
    throw new AppError(404, `Unknown alert rule: ${ruleKey}`, true, "Unknown alert rule");
  }
  const fallback = RULE_DEFAULTS[ruleKey];
  const values = {
    label: typeof patch.label === "string" && patch.label.trim()
      ? patch.label.trim().slice(0, 200)
      : fallback.label,
    enabled:
      typeof patch.enabled === "boolean" ? patch.enabled : fallback.enabled,
    thresholdValue: Number.isFinite(Number(patch.thresholdValue))
      ? Math.max(0, Number(patch.thresholdValue))
      : fallback.thresholdValue,
    windowHours: Number.isFinite(Number(patch.windowHours))
      ? Math.min(Math.max(Math.round(Number(patch.windowHours)), 1), 24 * 365)
      : fallback.windowHours,
    channels: Array.isArray(patch.channels)
      ? patch.channels.filter((c) => ["in_app", "email"].includes(c))
      : fallback.channels,
    adminRoles: Array.isArray(patch.adminRoles)
      ? patch.adminRoles.filter((r) => ["admin", "super_admin"].includes(r))
      : fallback.adminRoles,
  };
  if (!values.channels.length) values.channels = ["in_app"];
  if (!values.adminRoles.length) values.adminRoles = ["admin", "super_admin"];
  const [row] = await db.SafetyAlertRule.upsert(
    { ruleKey, ...values },
    { returning: true },
  );
  safetySignalsService.clearRuleCache();
  return row;
}

const safetyAlertsService = {
  notifySignalCreated,
  setSignalStatus,
  listRules,
  updateRule,
  signalTypeLabel,
  getAdminRecipients,
  SIGNAL_URL,
  SAFETY_TAG,
};

export default safetyAlertsService;
