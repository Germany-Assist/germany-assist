import e from "express";

export const STRIPE_EVENTS = {
  PAYMENT_SUCCESS: "payment_intent.succeeded",
  PAYMENT_CREATED: "payment_intent.created",
  PAYMENT_FAILED: "payment_intent.payment_failed",
  PAYMENT_CANCELED: "payment_intent.canceled",
  // Chargebacks (ADR 0013): recorded as trust & safety signals.
  CHARGE_DISPUTE_CREATED: "charge.dispute.created",
  // Connect / payout events wired for the staging test environment. The
  // processor records and acknowledges them today; transfer/payout side
  // effects arrive with the automated-payouts phase.
  TRANSFER_CREATED: "transfer.created",
  TRANSFER_REVERSED: "transfer.reversed",
  PAYOUT_PAID: "payout.paid",
  PAYOUT_FAILED: "payout.failed",
  ACCOUNT_UPDATED: "account.updated",
};

/**
 * Presentment currencies the platform can charge through Stripe in the
 * staging test environment. The ledger, fee split and provider balances stay
 * EUR-denominated; Stripe converts to EUR at settlement. Keep this list in
 * sync with the Stripe dashboard payment-method settings.
 */
export const SUPPORTED_PRESENTMENT_CURRENCIES = Object.freeze([
  "eur",
  "usd",
  "gbp",
  "pln",
  "chf",
]);

export const DEFAULT_PRESENTMENT_CURRENCY = "eur";

export const NOTIFICATION_EVENTS = {
  SERVICE: {
    CREATED: "service.created",
    APPROVED: "service.approved",
    REJECTED: "service.rejected",
    REQUESTED_REVIEW: "service.requestedReview",
    PAUSED: "service.paused",
    RESUMED: "service.resumed",
  },
  ORDER: {
    REFUNDED: "order.refunded",
    ACTIVE: "order.active",
    CLOSED: "order.closed",
    COMPLETED: "order.completed",
    REJECTED: "order.rejected",
    CANCELED: "order.canceled",
    ACCEPTED: "order.accepted",
    CANCELLATION_REQUESTED: "order.cancellation_requested",
  },
  DISPUTE: {
    RAISED: "dispute.raised",
    UPDATED: "dispute.updated",
  },
  VERIFICATION: {
    STATUS_UPDATED: "verification.statusUpdated",
  },
  ACCOUNT: {
    PASSWORD_RESET: "account.password_reset",
    PASSWORD_CHANGED: "account.password_changed",
    EMAIL_CHANGED: "account.email_changed",
    EMAIL_VERIFIED: "account.email_verified",
    EMAIL_VERIFICATION_SENT: "account.email_verification_sent",
  },
  AFFILIATE: {
    WELCOME: "affiliate.welcome",
    REFERRAL_SIGNUP: "affiliate.referral_signup",
    COMMISSION_EARNED: "affiliate.commission_earned",
    COMMISSION_CLAWED_BACK: "affiliate.commission_clawed_back",
    MONTHLY_SUMMARY: "affiliate.monthly_summary",
    PAYOUT_PAID: "affiliate.payout_paid",
    PAYOUT_FAILED: "affiliate.payout_failed",
    PAYOUT_HOLD: "affiliate.payout_hold",
  },
};

export const TOKENS_CONSTANTS = {
  PASSWORD_RESET: "passwordReset",
  PASSWORD_CHANGE: "passwordChange",
  EMAIL_VERIFICATION: "emailVerification",
  PASSWORD_SETUP: "passwordSetup",
};
export const AUDIT_LOGS_CONSTANTS = {
  ORDER_CREATE: "order.create",
  ORDER_UPDATE: "order.update",
  ORDER_CANCEL: "order.cancel",
  ACTOR_SYSTEM: "system",
  ACTOR_ADMIN: "admin",
  ACTOR_CLIENT: "client",
  ACTOR_PROVIDER: "provider",
};

export const SERVICES_STATUS = {
  approved: "approved",
  draft: "draft",
  pending: "pending", //provider
  active: "active", //admin
  rejected: "rejected", //admin
  archived: "archived",
};
export const SERVICE_TYPES = {
  oneTime: "oneTime",
  timeline: "timeline",
};

export const ORDER_STATUS = {
  ACTIVE: "active",
  CLOSED: "closed",
  COMPLETED: "completed",
  CANCELED: "canceled",
  REJECTED: "rejected",
  REFUNDED: "refunded",
};

export const SERVICE_ACTIONS = {
  PAUSE: "pause",
  RESUME: "resume",
};

// Voice-call recording policy (interim Wave 0): recording is off by default
// and requires explicit, versioned consent from every participant. Setting
// CALL_RECORDING_ENABLED=false disables consent updates and uploads entirely.
export const CALL_RECORDING_CONSENT_VERSION = "v2";
export const CALL_RECORDING_ENABLED =
  process.env.CALL_RECORDING_ENABLED !== "false";

export const PROVIDER_TYPES = {
  freelancer: "freelancer",
  company: "company",
};
