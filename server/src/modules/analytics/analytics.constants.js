/**
 * Shared analytics constants. The event registry and the aggregation layer both
 * import from here so names never drift.
 */

export const ANALYTICS_SCHEMA_VERSION = 1;

export const EVENTS = Object.freeze({
  // traffic / acquisition
  PAGE_VIEWED: "page_viewed",
  SESSION_STARTED: "session_started",
  SEARCH_PERFORMED: "search_performed",
  FILTER_APPLIED: "filter_applied",
  LANGUAGE_SWITCHED: "language_switched",
  CTA_CLICKED: "cta_clicked",
  // signup / activation
  SIGNUP_STARTED: "signup_started",
  SIGNUP_SUBMITTED: "signup_submitted",
  EMAIL_VERIFIED: "email_verified",
  PROFILE_COMPLETED: "profile_completed",
  ROLE_SELECTED: "role_selected",
  PATH_SELECTED: "path_selected",
  PATH_STEP_COMPLETED: "path_step_completed",
  PATH_COMPLETED: "path_completed",
  ONBOARDING_COMPLETED: "onboarding_completed",
  // marketplace demand
  SERVICE_VIEWED: "service_viewed",
  SERVICE_FAVORITED: "service_favorited",
  PROVIDER_PROFILE_VIEWED: "provider_profile_viewed",
  ENQUIRY_STARTED: "enquiry_started",
  ENQUIRY_SENT: "enquiry_sent",
  CHECKOUT_STARTED: "checkout_started",
  ORDER_CREATED: "order_created",
  ORDER_PAID: "order_paid",
  ORDER_ACCEPTED: "order_accepted",
  ORDER_COMPLETED: "order_completed",
  ORDER_CANCELLED: "order_cancelled",
  REVIEW_SUBMITTED: "review_submitted",
  DISPUTE_OPENED: "dispute_opened",
  // supply
  PROVIDER_SIGNUP_STARTED: "provider_signup_started",
  PROVIDER_VERIFICATION_SUBMITTED: "provider_verification_submitted",
  PROVIDER_VERIFIED: "provider_verified",
  SERVICE_DRAFT_CREATED: "service_draft_created",
  SERVICE_SUBMITTED: "service_submitted",
  SERVICE_APPROVED: "service_approved",
  SERVICE_REJECTED: "service_rejected",
  SERVICE_PAUSED: "service_paused",
  ORDER_DECLINED: "order_declined",
  WITHDRAWAL_REQUESTED: "withdrawal_requested",
  // content / events
  EVENT_VIEWED: "event_viewed",
  EVENT_REGISTERED: "event_registered",
  EVENT_ATTENDED: "event_attended",
  POST_VIEWED: "post_viewed",
  COMMENT_CREATED: "comment_created",
  // ops
  PAYMENT_FAILED: "payment_failed",
  REFUND_ISSUED: "refund_issued",
  NOTIFICATION_OPENED: "notification_opened",
  SUPPORT_TICKET_CREATED: "support_ticket_created",
  SUPPORT_TICKET_RESOLVED: "support_ticket_resolved",
});

/** Events that are allowed to be sent from the browser. */
export const CLIENT_EVENTS = new Set([
  EVENTS.PAGE_VIEWED,
  EVENTS.SEARCH_PERFORMED,
  EVENTS.FILTER_APPLIED,
  EVENTS.LANGUAGE_SWITCHED,
  EVENTS.CTA_CLICKED,
  EVENTS.SIGNUP_STARTED,
  EVENTS.SERVICE_VIEWED,
  EVENTS.SERVICE_FAVORITED,
  EVENTS.PROVIDER_PROFILE_VIEWED,
  EVENTS.ENQUIRY_STARTED,
  EVENTS.CHECKOUT_STARTED,
  EVENTS.PATH_SELECTED,
  EVENTS.PATH_STEP_COMPLETED,
  EVENTS.PATH_COMPLETED,
  EVENTS.EVENT_VIEWED,
  EVENTS.NOTIFICATION_OPENED,
]);

/** Events whose facts are authoritative on the server only. */
export const SERVER_EVENTS = new Set([
  EVENTS.SIGNUP_SUBMITTED,
  EVENTS.EMAIL_VERIFIED,
  EVENTS.PROFILE_COMPLETED,
  EVENTS.ORDER_CREATED,
  EVENTS.ORDER_PAID,
  EVENTS.ORDER_ACCEPTED,
  EVENTS.ORDER_COMPLETED,
  EVENTS.ORDER_CANCELLED,
  EVENTS.REVIEW_SUBMITTED,
  EVENTS.DISPUTE_OPENED,
  EVENTS.PROVIDER_SIGNUP_STARTED,
  EVENTS.PROVIDER_VERIFICATION_SUBMITTED,
  EVENTS.PROVIDER_VERIFIED,
  EVENTS.SERVICE_DRAFT_CREATED,
  EVENTS.SERVICE_SUBMITTED,
  EVENTS.SERVICE_APPROVED,
  EVENTS.SERVICE_REJECTED,
  EVENTS.SERVICE_PAUSED,
  EVENTS.ORDER_DECLINED,
  EVENTS.WITHDRAWAL_REQUESTED,
  EVENTS.EVENT_REGISTERED,
  EVENTS.EVENT_ATTENDED,
  EVENTS.POST_VIEWED,
  EVENTS.COMMENT_CREATED,
  EVENTS.PAYMENT_FAILED,
  EVENTS.REFUND_ISSUED,
  EVENTS.SUPPORT_TICKET_CREATED,
  EVENTS.SUPPORT_TICKET_RESOLVED,
]);

/** Props that are never allowed, even if a caller tries to send them. */
export const FORBIDDEN_PROP_KEYS = Object.freeze([
  "email",
  "password",
  "phone",
  "phoneNumber",
  "name",
  "firstName",
  "lastName",
  "fullName",
  "address",
  "dob",
  "document",
  "idDocument",
  "proofOfResidence",
  "businessRegistration",
  "ip",
  "userAgent",
]);

export const ORDER_PAID_STATUSES = Object.freeze([
  "active",
  "pending_completion",
  "completed",
]);

export const RANGE_PRESETS = Object.freeze({
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "12m": 365,
});

export const DIMENSIONS = Object.freeze({
  COUNTRY: "country",
  ROLE: "role",
  CATEGORY: "category",
  PROVIDER: "provider",
  DEVICE: "device",
  CHANNEL: "channel",
});

export const DEFAULT_RETENTION_DAYS = 395;
export const CONSENT_VERSION = "1";
