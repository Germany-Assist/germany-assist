/**
 * Configurable retention policy.
 *
 * Defaults follow the proposed retention schedule documented in
 * docs/privacy-by-design.md. Every value can be overridden through the
 * environment so operations can dry-run, tune durations and keep destructive
 * sensitive-category purges gated off until legal counsel signs off.
 */

export const RETENTION_DEFAULTS = Object.freeze({
  dryRun: false,
  // Legal-sensitive categories stay in dry-run only until configured on.
  sensitiveEnabled: false,
  cronEnabled: true,
  cronSchedule: "30 3 * * *",
  cronTimezone: "Europe/Berlin",
  tokensGraceDays: 30,
  notificationReadDays: 90,
  notificationUnreadDays: 180,
  analyticsDays: 395,
  analyticsConsentDays: 1095,
  pathProgressDays: 730,
  inviteDays: 30,
  stripePayloadDays: 90,
  verificationDocsDays: 30,
  callRecordingDays: 60,
  supportReportDays: 730,
  eventContentDays: 365,
  // ADR 0016 D4: never-verified password signups hold a password hash and
  // personal data for an email never proven to belong to the registrant.
  // Stale unverified accounts are hard-deleted after this many days.
  unverifiedAccountDays: 30,
});

export const SENSITIVE_CATEGORY_NAMES = Object.freeze([
  "verification_credentials",
  "call_recordings",
  "support_reports",
  "event_content",
  "unverified_accounts",
]);

export const RETENTION_ENV_KEYS = Object.freeze({
  dryRun: "RETENTION_DRY_RUN",
  sensitiveEnabled: "RETENTION_SENSITIVE_ENABLED",
  cronEnabled: "RETENTION_CRON_ENABLED",
  cronSchedule: "RETENTION_CRON_SCHEDULE",
  cronTimezone: "RETENTION_CRON_TIMEZONE",
  tokensGraceDays: "RETENTION_TOKEN_GRACE_DAYS",
  notificationReadDays: "RETENTION_NOTIFICATION_READ_DAYS",
  notificationUnreadDays: "RETENTION_NOTIFICATION_UNREAD_DAYS",
  analyticsDays: "RETENTION_ANALYTICS_DAYS",
  analyticsConsentDays: "RETENTION_ANALYTICS_CONSENT_DAYS",
  pathProgressDays: "RETENTION_PATH_PROGRESS_DAYS",
  inviteDays: "RETENTION_INVITE_DAYS",
  stripePayloadDays: "RETENTION_STRIPE_PAYLOAD_DAYS",
  verificationDocsDays: "RETENTION_VERIFICATION_DOCS_DAYS",
  callRecordingDays: "RETENTION_CALL_RECORDING_DAYS",
  supportReportDays: "RETENTION_SUPPORT_REPORT_DAYS",
  eventContentDays: "RETENTION_EVENT_CONTENT_DAYS",
  unverifiedAccountDays: "RETENTION_UNVERIFIED_ACCOUNT_DAYS",
});

function parseBoolean(value, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  if (["0", "false", "no", "off"].includes(normalized)) return false;
  return fallback;
}

function parseDays(value, fallback, { min = 0, max = Number.POSITIVE_INFINITY } = {}) {
  if (value === undefined || value === null || value === "") return fallback;
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) return fallback;
  return Math.min(max, Math.max(min, Math.floor(numeric)));
}

function parseString(value, fallback) {
  if (value === undefined || value === null) return fallback;
  const trimmed = String(value).trim();
  return trimmed || fallback;
}

export function getRetentionConfig(env = process.env) {
  const source = env || {};
  const defaults = RETENTION_DEFAULTS;
  return {
    dryRun: parseBoolean(source[RETENTION_ENV_KEYS.dryRun], defaults.dryRun),
    sensitiveEnabled: parseBoolean(
      source[RETENTION_ENV_KEYS.sensitiveEnabled],
      defaults.sensitiveEnabled,
    ),
    cronEnabled: parseBoolean(
      source[RETENTION_ENV_KEYS.cronEnabled],
      defaults.cronEnabled,
    ),
    cronSchedule: parseString(
      source[RETENTION_ENV_KEYS.cronSchedule],
      defaults.cronSchedule,
    ),
    cronTimezone: parseString(
      source[RETENTION_ENV_KEYS.cronTimezone],
      defaults.cronTimezone,
    ),
    tokensGraceDays: parseDays(
      source[RETENTION_ENV_KEYS.tokensGraceDays],
      defaults.tokensGraceDays,
    ),
    notificationReadDays: parseDays(
      source[RETENTION_ENV_KEYS.notificationReadDays],
      defaults.notificationReadDays,
    ),
    notificationUnreadDays: parseDays(
      source[RETENTION_ENV_KEYS.notificationUnreadDays],
      defaults.notificationUnreadDays,
    ),
    analyticsDays: parseDays(
      source[RETENTION_ENV_KEYS.analyticsDays],
      defaults.analyticsDays,
    ),
    analyticsConsentDays: parseDays(
      source[RETENTION_ENV_KEYS.analyticsConsentDays],
      defaults.analyticsConsentDays,
    ),
    pathProgressDays: parseDays(
      source[RETENTION_ENV_KEYS.pathProgressDays],
      defaults.pathProgressDays,
    ),
    inviteDays: parseDays(
      source[RETENTION_ENV_KEYS.inviteDays],
      defaults.inviteDays,
    ),
    stripePayloadDays: parseDays(
      source[RETENTION_ENV_KEYS.stripePayloadDays],
      defaults.stripePayloadDays,
    ),
    verificationDocsDays: parseDays(
      source[RETENTION_ENV_KEYS.verificationDocsDays],
      defaults.verificationDocsDays,
    ),
    // Recording retention must stay inside the 30-90 day window proposed for
    // counsel sign-off, even if an env override is typo'd outside it.
    callRecordingDays: parseDays(
      source[RETENTION_ENV_KEYS.callRecordingDays],
      defaults.callRecordingDays,
      { min: 30, max: 90 },
    ),
    supportReportDays: parseDays(
      source[RETENTION_ENV_KEYS.supportReportDays],
      defaults.supportReportDays,
    ),
    eventContentDays: parseDays(
      source[RETENTION_ENV_KEYS.eventContentDays],
      defaults.eventContentDays,
      { min: 30 },
    ),
    unverifiedAccountDays: parseDays(
      source[RETENTION_ENV_KEYS.unverifiedAccountDays],
      defaults.unverifiedAccountDays,
      { min: 1 },
    ),
  };
}
