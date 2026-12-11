/**
 * Helpers for the individual session calendar a provider fills in when
 * creating a one-time service. Sessions are stored as a JSONB array on the
 * service:
 *
 *   [{ date: "2027-03-04", start: "09:00", end: "10:30" }, ...]
 *
 * `date` is a calendar day (YYYY-MM-DD) and the times are local wall-clock
 * times (HH:mm). Keeping them as plain strings avoids timezone drift between
 * the provider, the client and the database.
 */

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const isValidSessionDate = (value) =>
  typeof value === "string" && DATE_PATTERN.test(value);

export const isValidSessionTime = (value) =>
  typeof value === "string" && TIME_PATTERN.test(value);

export function normalizeSession(input = {}) {
  return {
    date: isValidSessionDate(input?.date) ? input.date : "",
    start: isValidSessionTime(input?.start) ? input.start : "",
    end: isValidSessionTime(input?.end) ? input.end : "",
  };
}

/**
 * Normalize the stored list and keep one session per calendar day. Only one
 * session can be scheduled per date; if legacy data holds duplicates, the
 * first entry wins. The result is sorted chronologically so totals, review
 * screens and order timelines stay stable.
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

export function sessionMinutes(session) {
  const start = timeToMinutes(session?.start);
  const end = timeToMinutes(session?.end);
  if (start === null || end === null || end <= start) return 0;
  return end - start;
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

export default {
  isValidSessionDate,
  isValidSessionTime,
  normalizeSession,
  normalizeSessions,
  timeToMinutes,
  sessionMinutes,
  summarizeSessions,
};
