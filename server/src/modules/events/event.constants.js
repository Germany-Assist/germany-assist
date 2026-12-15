export const MAX_EVENT_ATTENDEES = 500;
export const EVENT_THUMBNAIL_PREFIX = "images/events";
export const EVENT_THUMBNAIL_MAX_BYTES = 5 * 1024 * 1024;

export function effectiveEventCapacity(capacity) {
  const value = Number(capacity);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(Math.floor(value), MAX_EVENT_ATTENDEES);
}
