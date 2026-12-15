/**
 * Timezone-aware helpers for platform events.
 *
 * Events store a calendar date (YYYY-MM-DD), a local start time, an optional
 * local end time and an IANA timezone. Deadlines close at 23:59 local time in
 * the event timezone, so tests and registration checks must resolve wall-clock
 * times to UTC using the event timezone instead of treating dates as UTC
 * instants.
 */

export const PLATFORM_HOST_NAME = "Germany Assist";
export const DEFAULT_EVENT_TIMEZONE = "Europe/Berlin";

export function isValidTimeZone(timeZone) {
  if (!timeZone || typeof timeZone !== "string") return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function resolveTimeZone(timeZone) {
  return isValidTimeZone(timeZone) ? timeZone : DEFAULT_EVENT_TIMEZONE;
}

function parseDateParts(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ""));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function parseTimeParts(timeStr, { withSeconds = false } = {}) {
  const pattern = withSeconds
    ? /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/
    : /^([01]\d|2[0-3]):([0-5]\d)$/;
  const match = pattern.exec(String(timeStr || ""));
  if (!match) return null;
  return {
    hour: Number(match[1]),
    minute: Number(match[2]),
    second: match[3] !== undefined ? Number(match[3]) : 0,
  };
}

/** Offset in milliseconds such that local wall clock = UTC + offset. */
function getTimeZoneOffsetMs(date, timeZone) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") parts[part.type] = part.value;
  }
  const wallAsUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return wallAsUtc - date.getTime();
}

/**
 * Resolve a wall-clock date/time in an IANA timezone to a UTC Date.
 * Handles DST offsets by refining once with the offset at the guessed instant.
 */
export function zonedDateTimeToUtc(dateStr, timeStr, timeZone) {
  const date = parseDateParts(dateStr);
  const time = parseTimeParts(timeStr, { withSeconds: true });
  if (!date || !time) return null;
  const tz = timeZone && isValidTimeZone(timeZone) ? timeZone : "UTC";
  const wall = Date.UTC(
    date.year,
    date.month - 1,
    date.day,
    time.hour,
    time.minute,
    time.second,
  );
  const firstGuess = wall - getTimeZoneOffsetMs(new Date(wall), tz);
  const offset = getTimeZoneOffsetMs(new Date(firstGuess), tz);
  return new Date(wall - offset);
}

export function addMinutesToTime(timeStr, minutes) {
  const time = parseTimeParts(timeStr);
  if (!time) return null;
  const total = time.hour * 60 + time.minute + minutes;
  const clamped = Math.max(0, Math.min(total, 23 * 60 + 59));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function defaultEndTime(startTime) {
  return addMinutesToTime(startTime, 60) || "19:00";
}

export function isValidTimeRange(startTime, endTime) {
  const start = parseTimeParts(startTime);
  const end = parseTimeParts(endTime);
  if (!start || !end) return false;
  return end.hour * 60 + end.minute > start.hour * 60 + start.minute;
}

export function eventStartUtc(event) {
  const date = event?.eventDate;
  const time = event?.startTime || "00:00";
  const tz = resolveTimeZone(event?.timezone);
  return zonedDateTimeToUtc(date, time, tz);
}

export function eventEndUtc(event) {
  const startTime = event?.startTime || "00:00";
  let endTime = event?.endTime || defaultEndTime(startTime);
  if (!isValidTimeRange(startTime, endTime)) endTime = defaultEndTime(startTime);
  const date = event?.eventDate;
  const tz = resolveTimeZone(event?.timezone);
  return zonedDateTimeToUtc(date, endTime, tz);
}

export function registrationDeadlineUtc(event) {
  const date = event?.registrationDeadline;
  const tz = resolveTimeZone(event?.timezone);
  return zonedDateTimeToUtc(date, "23:59:59", tz);
}

export function todayInTimeZone(timeZone, now = new Date()) {
  const tz = resolveTimeZone(timeZone);
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = {};
  for (const part of formatter.formatToParts(now)) {
    if (part.type !== "literal") parts[part.type] = part.value;
  }
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function isDeadlinePassed(event, now = new Date()) {
  const deadline = registrationDeadlineUtc(event);
  if (!deadline) return true;
  return deadline.getTime() < now.getTime();
}

export function formatIcsUtc(date) {
  if (!date || Number.isNaN(date.getTime())) return "";
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(
    date.getUTCDate(),
  )}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(
    date.getUTCSeconds(),
  )}Z`;
}

/** Format a date-only value without timezone drift (UTC calendar date). */
export function formatEventDateLabel(dateStr, locale = "en-GB") {
  const date = parseDateParts(dateStr);
  if (!date) return "";
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(date.year, date.month - 1, date.day)));
}

export function timeRangeLabel(event) {
  const start = event?.startTime || "";
  if (!start) return "";
  const end = event?.endTime || defaultEndTime(start);
  if (!end || end === start) return start;
  return `${start}–${end}`;
}
