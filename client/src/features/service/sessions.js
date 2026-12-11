/**
 * Client-side helpers for the individual session calendar.
 *
 * The API stores sessions as plain date/time strings so the provider's wall
 * clock times stay exactly as entered:
 *   [{ date: "2027-03-04", start: "09:00", end: "10:30" }, ...]
 */

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const isValidSessionDate = (value) =>
  typeof value === "string" && DATE_PATTERN.test(value);

export const isValidSessionTime = (value) =>
  typeof value === "string" && TIME_PATTERN.test(value);

export function normalizeSession(session = {}) {
  return {
    date: isValidSessionDate(session?.date) ? session.date : "",
    start: isValidSessionTime(session?.start) ? session.start : "",
    end: isValidSessionTime(session?.end) ? session.end : "",
  };
}

/**
 * Normalize the stored list and keep one session per calendar day. Older
 * records may contain more than one entry for a date; the first one wins so a
 * provider always sees a single editable row per day. The result is sorted
 * chronologically, which keeps the review, booking and order views stable.
 */
export function normalizeSessions(value) {
  if (!Array.isArray(value)) return [];
  const seenDates = new Set();
  const sessions = [];
  value.forEach((entry) => {
    const session = normalizeSession(entry);
    if (session.date) {
      if (seenDates.has(session.date)) return;
      seenDates.add(session.date);
    }
    sessions.push(session);
  });
  return sessions.sort((a, b) => a.date.localeCompare(b.date));
}

export function timeToMinutes(value) {
  if (!isValidSessionTime(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(minutes) {
  const safe = Math.max(0, Math.min(23 * 60 + 59, minutes));
  const hours = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${String(hours).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

export function sessionMinutes(session) {
  const start = timeToMinutes(session?.start);
  const end = timeToMinutes(session?.end);
  if (start === null || end === null || end <= start) return 0;
  return end - start;
}

export function isSessionValid(session) {
  return (
    isValidSessionDate(session?.date) &&
    isValidSessionTime(session?.start) &&
    isValidSessionTime(session?.end) &&
    sessionMinutes(session) > 0
  );
}

export function summarizeSessions(value) {
  const sessions = normalizeSessions(value);
  const totalMinutes = sessions.reduce(
    (total, session) => total + sessionMinutes(session),
    0,
  );
  return {
    sessions,
    sessionCount: sessions.length,
    totalMinutes,
    totalHours: Math.round((totalMinutes / 60) * 10) / 10,
  };
}

export const isHttpUrl = (value) =>
  typeof value === "string" && /^https?:\/\/[^\s]+$/i.test(value.trim());

export function formatHours(minutes) {
  const hours = Number(minutes || 0) / 60;
  if (!hours) return "0";
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}

export function formatDuration(minutes) {
  const value = Number(minutes) || 0;
  if (value <= 0) return "—";
  const hours = Math.floor(value / 60);
  const rest = value % 60;
  if (!hours) return `${rest} min`;
  if (!rest) return `${hours} h`;
  return `${hours} h ${rest} min`;
}

const localeFor = (language) =>
  language === "ar" ? "ar-DE" : language === "de" ? "de-DE" : "en-GB";

export function toDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function dateFromKey(key) {
  if (!isValidSessionDate(key)) return null;
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** Move a YYYY-MM-DD key by whole days without crossing a timezone. */
export function shiftDateKey(key, days) {
  const date = dateFromKey(key);
  if (!date) return "";
  date.setDate(date.getDate() + Number(days || 0));
  return toDateKey(date);
}

export function formatSessionDate(key, language = "en", options = {}) {
  const date = dateFromKey(key);
  if (!date) return "—";
  return date.toLocaleDateString(localeFor(language), {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...options,
  });
}

export function formatSessionDay(key, language = "en") {
  return formatSessionDate(key, language, { year: "numeric" });
}

export function formatMonthLabel(date, language = "en") {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(localeFor(language), {
    month: "long",
    year: "numeric",
  });
}

export function formatSessionTimeRange(session) {
  if (!session?.start || !session?.end) return "—";
  return `${session.start} – ${session.end}`;
}

/** Session label used by summaries: “1 session” / “4 sessions”. */
export function sessionCountLabel(count, t) {
  const value = Number(count) || 0;
  return value === 1
    ? t("service.schedule.sessionOne")
    : t("service.schedule.sessionMany", { count: value });
}

/** “4 sessions · 6 h total” in the active language. */
export function scheduleSummaryLabel(summary, t) {
  const count = Number(summary?.sessionCount) || 0;
  if (!count) return t("service.schedule.noSessions");
  return t("service.schedule.total", {
    sessions: sessionCountLabel(count, t),
    hours: formatHours(summary?.totalMinutes || 0),
  });
}
