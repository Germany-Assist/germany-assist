export const ACCOUNT_DELETION_UPDATED_EVENT = "ga:account-deletion-updated";

export const notifyAccountDeletionChanged = (source = "") => {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(
      new CustomEvent(ACCOUNT_DELETION_UPDATED_EVENT, {
        detail: { source },
      }),
    );
  } catch {
    // Older browsers without CustomEvent constructors can ignore the refresh
    // hint; the affected page still refreshes its own state directly.
  }
};

export const REASON_OPTIONS = [
  "no_longer_needed",
  "privacy_concern",
  "too_expensive",
  "switched_service",
  "other",
];

export const REASON_LABEL_KEYS = {
  no_longer_needed: "accountDeletion.reason.no_longer_needed",
  privacy_concern: "accountDeletion.reason.privacy_concern",
  too_expensive: "accountDeletion.reason.too_expensive",
  switched_service: "accountDeletion.reason.switched_service",
  other: "accountDeletion.reason.other",
};

export const STATUS_LABEL_KEYS = {
  scheduled: "accountDeletion.status.scheduled",
  blocked: "accountDeletion.status.blocked",
  cancelled: "accountDeletion.status.cancelled",
  completed: "accountDeletion.status.completed",
};

export const ACTIVE_STATUSES = new Set(["scheduled", "blocked"]);

export const reasonLabel = (reason, t) => {
  const key = REASON_LABEL_KEYS[reason];
  if (key && t) return t(key);
  return reason ? String(reason) : "";
};

export const statusLabel = (status, t) => {
  const key = STATUS_LABEL_KEYS[status];
  if (key && t) return t(key);
  return status ? String(status) : "";
};

export const BLOCKER_LABEL_KEYS = {
  available_balance: "accountDeletion.blockerMessages.available_balance",
  pending_withdrawal: "accountDeletion.blockerMessages.pending_withdrawal",
  open_orders: "accountDeletion.blockerMessages.open_orders",
  open_disputes: "accountDeletion.blockerMessages.open_disputes",
  pending_earnings: "accountDeletion.blockerMessages.pending_earnings",
  provider_org: "accountDeletion.blockerMessages.provider_org",
  pending_request: "accountDeletion.blockerMessages.pending_request",
  auth_change_lock: "accountDeletion.blockerMessages.auth_change_lock",
  admin_not_eligible: "accountDeletion.blockerMessages.admin_not_eligible",
  missing_user: "accountDeletion.blockerMessages.missing_user",
};

export const blockerMessage = (blocker, t) => {
  const code = typeof blocker?.code === "string" ? blocker.code : "";
  const key = BLOCKER_LABEL_KEYS[code];
  if (key && t) {
    const count = blocker?.count ?? "";
    const translated = t(key, null, { count });
    if (translated && translated !== key) return translated;
  }
  if (typeof blocker?.message === "string" && blocker.message.trim()) {
    return blocker.message.trim();
  }
  return t ? t("accountDeletion.blockers.unknown") : "";
};

export const activeDeletionRequest = (request) =>
  request &&
  typeof request === "object" &&
  ACTIVE_STATUSES.has(String(request.status || ""))
    ? request
    : null;

export const envelopeData = (result) => {
  if (!result || typeof result !== "object" || Array.isArray(result)) {
    return null;
  }
  const data = result.data;
  if (data && typeof data === "object" && !Array.isArray(data)) {
    return data;
  }
  if (!("success" in result) && !("data" in result)) {
    return typeof result === "object" ? result : null;
  }
  return null;
};

export const extractCreatedRequest = (result) => {
  if (!result || typeof result !== "object" || Array.isArray(result)) {
    return null;
  }
  const data = result.data;
  if (data && typeof data === "object" && !Array.isArray(data)) {
    if (data.request && typeof data.request === "object") {
      return data.request;
    }
    return data;
  }
  if (result.request && typeof result.request === "object") {
    return result.request;
  }
  if (result.id || result.status) return result;
  return null;
};

export const normalizeBlockers = (list) => {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      if (typeof item === "string") return { message: item };
      if (item && typeof item === "object") return item;
      return null;
    })
    .filter(Boolean);
};

export const isProviderRole = (role) =>
  String(role || "").startsWith("service_provider");

export const isAdminRole = (role) =>
  role === "admin" || role === "super_admin";

export const isInternalPath = (value) =>
  typeof value === "string" && value.startsWith("/") && !value.startsWith("//");

export const isExternalHttpPath = (value) =>
  typeof value === "string" && /^https?:\/\//i.test(value);

export const isFinanceLinkLike = (value) =>
  isInternalPath(value) || isExternalHttpPath(value);

export const formatRemaining = (ms, language) => {
  const numeric = Number(ms);
  if (!Number.isFinite(numeric)) return "";
  const clamped = Math.max(0, numeric);
  const totalMinutes = Math.ceil(clamped / 60000);
  const locale =
    language === "ar" ? "ar" : language === "de" ? "de" : "en-GB";
  try {
    const relative = new Intl.RelativeTimeFormat(locale, {
      numeric: "always",
      style: "long",
    });
    if (totalMinutes < 60) return relative.format(totalMinutes, "minute");
    const totalHours = Math.round(totalMinutes / 60);
    if (totalHours < 48) return relative.format(totalHours, "hour");
    const totalDays = Math.round(totalHours / 24);
    return relative.format(totalDays, "day");
  } catch {
    const totalDays = Math.ceil(clamped / 86400000);
    return `${totalDays}d`;
  }
};

export const remainingMsForRequest = (request) => {
  if (!request) return null;
  if (
    Number.isFinite(Number(request.timeRemainingMs)) &&
    request.timeRemainingMs !== null &&
    request.timeRemainingMs !== undefined
  ) {
    return Math.max(0, Number(request.timeRemainingMs));
  }
  if (request.scheduledFor) {
    const target = new Date(request.scheduledFor).getTime();
    if (Number.isFinite(target)) return Math.max(0, target - Date.now());
  }
  return null;
};

export const previewDeletionDate = (days = 14) => {
  const numericDays = Number.isFinite(Number(days)) && Number(days) > 0
    ? Number(days)
    : 14;
  return new Date(Date.now() + numericDays * 24 * 60 * 60 * 1000).toISOString();
};
