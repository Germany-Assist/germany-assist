/**
 * Trust & Safety constants (ADR 0013).
 *
 * Rule defaults mirror the rows seeded by migration 0024_trust_safety. They
 * are only a fallback: detection jobs read the live `safety_alert_rules`
 * rows at run time so admins can tune thresholds without a code change.
 */

export const SIGNAL_TYPES = {
  CONTACT_SHARE: "contact_share",
  PAYMENT_STEERING: "payment_steering",
  CANCELLATION_AFTER_CHAT: "cancellation_after_chat",
  REVIEW_BURST: "review_burst",
  VELOCITY_ANOMALY: "velocity_anomaly",
  MULTI_ACCOUNT: "multi_account",
  CHARGEBACK_SPIKE: "chargeback_spike",
  SELF_DEALING: "self_dealing",
};

export const SEVERITIES = ["low", "medium", "high", "critical"];

export const SIGNAL_STATUSES = [
  "open",
  "reviewing",
  "dismissed",
  "confirmed",
  "escalated",
];

// Statuses that still count as "needs admin attention" for badges/queues.
export const ACTIVE_SIGNAL_STATUSES = ["open", "reviewing", "escalated"];

// Statuses kept indefinitely (enforcement record); everything else is purged
// after SIGNAL_RETENTION_DAYS (ADR 0013 consequences: 90-day rolling window
// for raw signals, indefinite for confirmed cases).
export const RETAINED_SIGNAL_STATUSES = ["confirmed", "escalated"];
export const SIGNAL_RETENTION_DAYS = 90;

/**
 * Severity → weight used when aggregating signals into a 0..1 risk score.
 */
export const SEVERITY_WEIGHTS = {
  low: 0.1,
  medium: 0.25,
  high: 0.5,
  critical: 0.9,
};

/**
 * Default per-signal risk score when a detector does not compute a more
 * specific one.
 */
export const DEFAULT_SIGNAL_SCORES = {
  contact_share: 0.3,
  payment_steering: 0.6,
  cancellation_after_chat: 0.5,
  review_burst: 0.5,
  velocity_anomaly: 0.4,
  multi_account: 0.7,
  chargeback_spike: 0.8,
  self_dealing: 0.9,
};

export const DEFAULT_SIGNAL_SEVERITY = {
  contact_share: "medium",
  payment_steering: "high",
  cancellation_after_chat: "medium",
  review_burst: "medium",
  velocity_anomaly: "low",
  multi_account: "high",
  chargeback_spike: "critical",
  self_dealing: "critical",
};

/**
 * Alert rule keys (safety_alert_rules.rule_key). `thresholdValue` semantics:
 * - cancellation_rate: percent of a provider's orders cancelled in window
 * - post_chat_cancellation_window: hours between last chat message and cancel
 * - review_burst: reviews for one provider within window_hours
 * - signup_to_purchase_velocity: hours between account creation and 1st order
 * - signup_to_review_velocity: hours between account creation and 1st review
 * - chargeback_threshold: chargebacks for one provider within window_hours
 */
export const RULE_KEYS = {
  CANCELLATION_RATE: "cancellation_rate",
  POST_CHAT_CANCELLATION_WINDOW: "post_chat_cancellation_window",
  REVIEW_BURST: "review_burst",
  SIGNUP_TO_PURCHASE_VELOCITY: "signup_to_purchase_velocity",
  SIGNUP_TO_REVIEW_VELOCITY: "signup_to_review_velocity",
  CHARGEBACK_THRESHOLD: "chargeback_threshold",
};

export const RULE_DEFAULTS = {
  [RULE_KEYS.CANCELLATION_RATE]: {
    label: "Provider cancellation rate (% of orders)",
    enabled: true,
    thresholdValue: 30,
    windowHours: 720,
    channels: ["in_app"],
    adminRoles: ["admin", "super_admin"],
  },
  [RULE_KEYS.POST_CHAT_CANCELLATION_WINDOW]: {
    label: "Post-chat cancellation window (hours)",
    enabled: true,
    thresholdValue: 24,
    windowHours: 24,
    channels: ["in_app"],
    adminRoles: ["admin", "super_admin"],
  },
  [RULE_KEYS.REVIEW_BURST]: {
    label: "Review burst (reviews per provider in window)",
    enabled: true,
    thresholdValue: 5,
    windowHours: 24,
    channels: ["in_app"],
    adminRoles: ["admin", "super_admin"],
  },
  [RULE_KEYS.SIGNUP_TO_PURCHASE_VELOCITY]: {
    label: "Signup-to-purchase velocity (hours)",
    enabled: true,
    thresholdValue: 1,
    windowHours: 1,
    channels: ["in_app"],
    adminRoles: ["admin", "super_admin"],
  },
  [RULE_KEYS.SIGNUP_TO_REVIEW_VELOCITY]: {
    label: "Signup-to-review velocity (hours)",
    enabled: true,
    thresholdValue: 24,
    windowHours: 24,
    channels: ["in_app"],
    adminRoles: ["admin", "super_admin"],
  },
  [RULE_KEYS.CHARGEBACK_THRESHOLD]: {
    label: "Chargebacks per provider in window",
    enabled: true,
    thresholdValue: 3,
    windowHours: 168,
    channels: ["in_app", "email"],
    adminRoles: ["admin", "super_admin"],
  },
};

/**
 * Payment-steering phrases scanned on chat message bodies (ADR 0013 Layer 1).
 * Matching is case-insensitive substring matching on the *original* message;
 * only the matched keyword labels are stored in signal metadata, never the
 * message text.
 */
export const PAYMENT_STEERING_KEYWORDS = [
  "venmo",
  "paypal me",
  "pay directly",
  "pay me directly",
  "pay outside",
  "outside the app",
  "outside the platform",
  "skip the fees",
  "avoid the fees",
  "no fees",
  "cash app",
  "bank transfer",
  "wire transfer",
  "pay in cash",
  "cash payment",
  "off the books",
  "under the table",
  "direct deposit",
  "zelle",
  "revolut",
  "wise transfer",
];

/**
 * Dedupe window: emitting the same signal type for the same entity inside
 * this window returns the existing open signal instead of creating a duplicate.
 */
export const SIGNAL_DEDUPE_HOURS = 24;
