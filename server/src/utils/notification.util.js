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
];

export const NOTIFICATION_TYPES = ["info", "warning", "alert", "system"];

const URGENT_PATTERN =
  /(dispute|urgent|overdue|late delivery|deadline|security|new login|wants to work)/;

const has = (text, pattern) => pattern.test(text);

export function inferNotificationTag(text, category) {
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
