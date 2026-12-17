/**
 * Shared constants for the account-deletion grace period flow.
 *
 * The 14-day (exact 336-hour) window is a fixed product/legal commitment and
 * must never be overrideable through API parameters or admin actions.
 */
export const ACCOUNT_DELETION_GRACE_PERIOD_DAYS = 14;
export const ACCOUNT_DELETION_GRACE_PERIOD_HOURS = 336;
export const ACCOUNT_DELETION_REMINDER_HOURS = 48;

export const ACCOUNT_DELETION_STATUSES = [
  "scheduled",
  "blocked",
  "cancelled",
  "completed",
];

export const ACTIVE_STATUSES = ["scheduled", "blocked"];

export const ACCOUNT_DELETION_REASON_CATEGORIES = [
  "no_longer_needed",
  "privacy_concern",
  "too_expensive",
  "switched_service",
  "other",
];

export const ACCOUNT_DELETION_CONFIRMATION_PHRASES = {
  en: "DELETE MY ACCOUNT",
  de: "MEIN KONTO LÖSCHEN",
  ar: "حذف حسابي",
};

export const ACCOUNT_DELETION_LOCALES = ["en", "de", "ar"];

export const ACCOUNT_DELETION_REASON_LABELS = {
  en: {
    no_longer_needed: "No longer needed",
    privacy_concern: "Privacy concern",
    too_expensive: "Too expensive",
    switched_service: "Switched service",
    other: "Other",
  },
  de: {
    no_longer_needed: "Nicht mehr benötigt",
    privacy_concern: "Datenschutzbedenken",
    too_expensive: "Zu teuer",
    switched_service: "Dienst gewechselt",
    other: "Sonstiges",
  },
  ar: {
    no_longer_needed: "لم تعد هناك حاجة إليه",
    privacy_concern: "مخاوف الخصوصية",
    too_expensive: "مكلف للغاية",
    switched_service: "تم تغيير الخدمة",
    other: "أخرى",
  },
};

export const ACCOUNT_DELETION_TOKEN_TYPES = {
  OTP: "accountDeletionOtp",
  CANCEL: "accountDeletionCancel",
};

export const ACCOUNT_DELETION_AUDIT_ACTIONS = {
  REQUESTED: "ACCOUNT_DELETION_REQUESTED",
  CANCELLED: "ACCOUNT_DELETION_CANCELLED",
  CANCELLED_BY_ADMIN: "ACCOUNT_DELETION_CANCELLED_BY_ADMIN",
  BLOCKED: "ACCOUNT_DELETION_BLOCKED",
  COMPLETED: "ACCOUNT_DELETION_COMPLETED",
  NOTE_ADDED: "ACCOUNT_DELETION_NOTE_ADDED",
};

export const ACCOUNT_DELETION_ENTITY_TYPE = "account_deletion_request";

export const ACCOUNT_DELETION_LOCK_WINDOW_HOURS = 24;
export const ACCOUNT_DELETION_OTP_TTL_MS = 10 * 60 * 1000;
export const ACCOUNT_DELETION_FINAL_BALANCE_THRESHOLD = 50;
export const ACCOUNT_DELETION_MAX_REASON_TEXT = 500;
export const ACCOUNT_DELETION_MAX_ADMIN_NOTE = 1000;

export const ACCOUNT_DELETION_ADMIN_URL = "/dashboard/account-deletions";
export const ACCOUNT_DELETION_FINANCE_LINK = "/dashboard/finance";
export const ACCOUNT_DELETION_PROFILE_LINK = "/dashboard/profile";

export const SELF_SERVICE_ROLES = [
  "client",
  "service_provider_root",
  "service_provider_rep",
];

export const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];
export const ADMIN_ROLES = ["admin", "super_admin"];

export default {
  ACCOUNT_DELETION_GRACE_PERIOD_DAYS,
  ACCOUNT_DELETION_GRACE_PERIOD_HOURS,
  ACCOUNT_DELETION_REMINDER_HOURS,
  ACCOUNT_DELETION_STATUSES,
  ACTIVE_STATUSES,
  ACCOUNT_DELETION_REASON_CATEGORIES,
  ACCOUNT_DELETION_CONFIRMATION_PHRASES,
};
