/**
 * Notification typing helpers.
 *
 * Notifications are grouped into a small set of product categories that the
 * portal can filter on. Older rows only stored a free-text message and a
 * severity (`type`), so the category and tag are inferred from the message,
 * URL and metadata whenever they are not authored explicitly.
 */
export const NOTIFICATION_CATEGORIES = [
  "orders",
  "finance",
  "verification",
  "system",
  "account",
];

export const NOTIFICATION_TYPES = ["info", "warning", "alert", "system"];

// Analytics alerts/digests share the admin inbox rows but only super admins can
// open the analytics route or act on them. Plain admins never receive these
// rows from the notification API or the profile unread count.
export const ANALYTICS_NOTIFICATION_TAGS = [
  "analytics_alert",
  "analytics_digest",
];

const MAX_TEMPLATE_KEY_LENGTH = 100;
const MAX_TEMPLATE_PARAMS = 20;
const MAX_TEMPLATE_PARAM_KEY_LENGTH = 40;
const MAX_TEMPLATE_PARAM_STRING_LENGTH = 500;

/**
 * Parse the query filters used by GET /notification. `category` accepts normal
 * categories and the legacy `urgent` token; `urgent` (true|false) is its own
 * flag and combines with normal categories as an AND/intersection filter.
 */
export function parseNotificationCategoryQuery(categoryQuery, urgentQuery) {
  let wantsUrgent;
  if (typeof urgentQuery === "string") {
    const normalized = urgentQuery.trim().toLowerCase();
    if (normalized === "true") wantsUrgent = true;
    else if (normalized === "false") wantsUrgent = false;
  } else if (typeof urgentQuery === "boolean") {
    wantsUrgent = urgentQuery;
  }

  const categories = [];
  if (typeof categoryQuery === "string" && categoryQuery.trim()) {
    for (const raw of categoryQuery.split(",")) {
      const token = raw.trim().toLowerCase();
      if (!token) continue;
      if (token === "urgent") {
        // Legacy `category=urgent` filter is treated as the urgent flag.
        wantsUrgent = true;
        continue;
      }
      if (
        NOTIFICATION_CATEGORIES.includes(token) &&
        !categories.includes(token)
      ) {
        categories.push(token);
      }
    }
  }

  return {
    categories,
    isUrgent: wantsUrgent === undefined ? null : wantsUrgent,
  };
}

/**
 * Expose the stable i18n template key stored in metadata. Unknown/invalid
 * values return null so the client uses the stored English fallback copy.
 */
export function normalizeTemplateKey(metadata = {}) {
  if (!metadata || typeof metadata !== "object") return null;
  const raw = metadata.templateKey;
  if (typeof raw !== "string") return null;
  const key = raw.trim();
  if (!key || key.length > MAX_TEMPLATE_KEY_LENGTH) return null;
  if (!/^[a-zA-Z0-9_.:-]+$/.test(key)) return null;
  return key;
}

/**
 * Expose only bounded primitive template params. Nested objects, arrays and
 * non-finite numbers are dropped so arbitrary metadata never leaks through the
 * top-level `params` field.
 */
export function normalizeTemplateParams(metadata = {}) {
  if (!metadata || typeof metadata !== "object") return {};
  const raw = metadata.templateParams;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};

  const params = {};
  let count = 0;
  for (const [rawKey, value] of Object.entries(raw)) {
    if (count >= MAX_TEMPLATE_PARAMS) break;
    const key = String(rawKey);
    if (
      !key ||
      key.length > MAX_TEMPLATE_PARAM_KEY_LENGTH ||
      !/^[a-zA-Z0-9_]+$/.test(key)
    ) {
      continue;
    }
    let safeValue;
    if (typeof value === "string") {
      safeValue = value.slice(0, MAX_TEMPLATE_PARAM_STRING_LENGTH);
    } else if (typeof value === "number") {
      if (!Number.isFinite(value)) continue;
      safeValue = value;
    } else if (typeof value === "boolean") {
      safeValue = value;
    } else {
      continue;
    }
    params[key] = safeValue;
    count += 1;
  }
  return params;
}

const URGENT_PATTERN =
  /(dispute|urgent|overdue|late delivery|deadline|security|new login|wants to work)/;

const has = (text, pattern) => pattern.test(text);

const ACCOUNT_DELETION_PATTERN =
  /account deletion|delete (my )?account|account-delet/i;

export function inferNotificationTag(text, category) {
  if (has(text, ACCOUNT_DELETION_PATTERN)) return "account_deletion";
  if (has(text, /dispute/)) {
    if (has(text, /(deadline|days left|remaining|respond)/))
      return "dispute_deadline";
    if (has(text, /(raised|opened|new dispute|filed)/)) return "dispute";
    return "dispute_updated";
  }
  if (has(text, /(security|new login|password|device)/)) return "security";
  if (has(text, /(payout|withdraw)/)) return "payout";
  if (has(text, /refund/)) return "refund";
  if (has(text, /(verif|identity|kyc|credential)/)) return "verification";
  const reviewEvent =
    has(
      text,
      /(leave a review|write a review|review (submitted|received|left|requested|published)|your review|client review|order review)/,
    ) ||
    (has(text, /review/) &&
      !has(
        text,
        /(review window|review period|review deadline|under review|service review|reviewing|final review|review process)/,
      ));
  if (reviewEvent) return "review";
  if (has(text, /message/)) return "message";
  // Order lifecycle wins over the service mentioned inside the same message.
  // "Completed order ... of service ..." is an order event, not a service one.
  if (
    has(text, /(order|booking)/) ||
    has(text, /(cancelled|canceled|delivered|delivery|order completed)/)
  ) {
    if (has(text, /(cancelled|canceled)/)) return "order_cancelled";
    if (has(text, /(completed|complete)/)) return "order_completed";
    if (has(text, /(delivered|delivery)/)) return "delivered";
    if (has(text, /(deadline|overdue|late)/)) return "deadline";
    if (has(text, /accept/)) return "order_accepted";
    if (has(text, /(payment|paid)/)) return "payment";
  }
  if (has(text, /service/)) {
    if (has(text, /approv/)) return "service_approved";
    if (has(text, /(reject|adjustment|needs a few)/)) return "service_rejected";
    if (has(text, /paus/)) return "service_paused";
    if (has(text, /resum/)) return "service_resumed";
    if (has(text, /(review|requested)/)) return "service_review";
    return "service_created";
  }
  if (has(text, /(completed|complete)/)) return "order_completed";
  if (has(text, /(delivered|delivery)/)) return "delivered";
  if (has(text, /(deadline|overdue|late)/)) return "deadline";
  if (has(text, /accept/)) return "order_accepted";
  if (has(text, /(payment|paid)/)) return "payment";
  if (has(text, /quality badge/)) return "quality_badge";
  return category;
}

export function inferNotificationCategory(text, metadata = {}) {
  if (has(text, ACCOUNT_DELETION_PATTERN)) return "account";
  if (has(text, /(verif|identity|kyc|credential|document)/))
    return "verification";
  if (
    has(text, /(dispute|order|service|delivery|deadline|accept|cancel|booking)/) ||
    metadata.orderId ||
    metadata.serviceId
  )
    return "orders";
  if (
    has(text, /(payout|withdraw|refund|wallet|earning|funds|invoice|balance|payment)/)
  )
    return "finance";
  return "system";
}

/**
 * Returns the normalised typing fields for a notification. Explicit values
 * always win; only missing values are inferred.
 */
export function inferNotificationFields(notification = {}) {
  const metadata =
    notification.metadata && typeof notification.metadata === "object"
      ? notification.metadata
      : {};
  const text = [notification.title, notification.message, notification.url]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const category =
    notification.category || inferNotificationCategory(text, metadata);

  const tag = notification.tag || inferNotificationTag(text, category);

  const isUrgent =
    typeof notification.isUrgent === "boolean"
      ? notification.isUrgent
      : notification.type === "alert" || URGENT_PATTERN.test(text);

  return { category, tag, isUrgent };
}
