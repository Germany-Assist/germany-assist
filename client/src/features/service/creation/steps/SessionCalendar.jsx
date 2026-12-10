import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Link2,
  Plus,
  Trash2,
} from "lucide-react";
import { useLanguage, useT } from "../../../../i18n/index.jsx";
import {
  dateFromKey,
  formatDuration,
  formatMonthLabel,
  formatSessionDate,
  formatSessionTimeRange,
  isHttpUrl,
  minutesToTime,
  normalizeSessions,
  scheduleSummaryLabel,
  sessionMinutes,
  summarizeSessions,
  timeToMinutes,
  toDateKey,
} from "../../sessions";

const WEEK_LENGTH = 7;

const monthCells = (month) => {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstWeekday = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [];
  for (let index = 0; index < firstWeekday; index += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    const key = toDateKey(new Date(year, monthIndex, day));
    cells.push({ key, day });
  }
  while (cells.length % WEEK_LENGTH !== 0) cells.push(null);
  return cells;
};

const weekdayLabels = (language) => {
  const locale =
    language === "ar" ? "ar-DE" : language === "de" ? "de-DE" : "en-GB";
  // 2024-01-01 was a Monday, so this yields Monday-first labels.
  return Array.from({ length: WEEK_LENGTH }, (_, index) =>
    new Date(2024, 0, 1 + index).toLocaleDateString(locale, {
      weekday: "short",
    }),
  );
};

const sessionsOnDate = (sessions, key) =>
  sessions
    .filter((session) => session.date === key)
    .sort((a, b) => String(a.start).localeCompare(String(b.start)));

/**
 * Month calendar + per-day time editor for the individual sessions included in
 * a one-time service. The provider clicks a date to add a session and sets the
 * exact start and end time; every change is reported to the wizard through
 * `onChange`.
 */
const SessionCalendar = ({
  sessions = [],
  onChange,
  meetingLink = "",
  onMeetingLinkChange,
  showMeetingLink = true,
  idPrefix = "service",
}) => {
  const t = useT();
  const { language } = useLanguage();
  const normalized = useMemo(() => normalizeSessions(sessions), [sessions]);
  const summary = useMemo(() => summarizeSessions(normalized), [normalized]);
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [selectedDate, setSelectedDate] = useState(
    normalized[0]?.date || todayKey,
  );
  const [month, setMonth] = useState(() => {
    const base = dateFromKey(normalized[0]?.date) || new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const syncedRef = useRef(false);

  // Edit mode fills the form after the first render. Jump to the first stored
  // session once, then leave month navigation to the provider.
  useEffect(() => {
    if (syncedRef.current || normalized.length === 0) return;
    const first = dateFromKey(normalized[0].date);
    if (!first) return;
    setSelectedDate(normalized[0].date);
    setMonth(new Date(first.getFullYear(), first.getMonth(), 1));
    syncedRef.current = true;
  }, [normalized]);

  const byDate = useMemo(() => {
    const map = new Map();
    normalized.forEach((session) => {
      if (!session.date) return;
      const list = map.get(session.date) || [];
      list.push(session);
      map.set(session.date, list);
    });
    return map;
  }, [normalized]);

  const cells = useMemo(() => monthCells(month), [month]);
  const weekdays = useMemo(() => weekdayLabels(language), [language]);
  const selectedSessions = sessionsOnDate(normalized, selectedDate);
  const selectedSummary = summarizeSessions(selectedSessions);

  const updateSession = (target, patch) => {
    onChange(
      normalized.map((session) =>
        session === target ? { ...session, ...patch } : session,
      ),
    );
  };

  const removeSession = (target) => {
    onChange(normalized.filter((session) => session !== target));
  };

  const addSession = (dateKey) => {
    const daySessions = sessionsOnDate(normalized, dateKey);
    const last = daySessions[daySessions.length - 1];
    const start = last?.end || "09:00";
    const startMinutes = timeToMinutes(start);
    const end = minutesToTime((startMinutes ?? 9 * 60) + 60);
    onChange([...normalized, { date: dateKey, start, end }]);
  };

  const handleDayClick = (dateKey) => {
    setSelectedDate(dateKey);
    if (!byDate.has(dateKey)) addSession(dateKey);
  };

  const shiftMonth = (delta) => {
    setMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + delta, 1),
    );
  };

  const linkInvalid = Boolean(meetingLink.trim()) && !isHttpUrl(meetingLink);

  return (
    <div className="rounded-xl border border-paper-line bg-paper-subtle p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-900">
          <CalendarDays size={14} strokeWidth={1.5} aria-hidden="true" />
          {t("service.schedule.label")}
        </span>
        <span
          role="status"
          className="rounded-full border border-paper-line bg-white px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-600"
        >
          {scheduleSummaryLabel(summary, t)}
        </span>
      </div>

      <p className="mt-1 text-[11.5px] leading-relaxed text-ink-500">
        {t("service.schedule.hint")}
      </p>

      <div className="mt-3 rounded-lg border border-paper-line bg-white p-2 sm:p-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label={t("service.schedule.previousMonth")}
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-600 transition-colors hover:bg-paper-subtle hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <p
            aria-live="polite"
            className="m-0 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-700"
          >
            {formatMonthLabel(month, language)}
          </p>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label={t("service.schedule.nextMonth")}
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-600 transition-colors hover:bg-paper-subtle hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>

        <div
          className="mt-2 grid grid-cols-7 gap-1"
          role="group"
          aria-label={t("service.schedule.calendarAria", {
            month: formatMonthLabel(month, language),
          })}
        >
          {weekdays.map((label, index) => (
            <span
              key={`${label}-${index}`}
              aria-hidden="true"
              className="py-1 text-center font-mono text-[9px] uppercase tracking-[0.04em] text-ink-400"
            >
              {label}
            </span>
          ))}

          {cells.map((cell, index) => {
            if (!cell) {
              return <span key={`blank-${index}`} aria-hidden="true" />;
            }
            const daySessions = byDate.get(cell.key) || [];
            const selected = selectedDate === cell.key;
            const isToday = cell.key === todayKey;
            return (
              <button
                key={cell.key}
                type="button"
                aria-pressed={selected}
                aria-label={
                  daySessions.length
                    ? t("service.schedule.dayAria", {
                        date: formatSessionDate(cell.key, language),
                        count: daySessions.length,
                      })
                    : t("service.schedule.dayAriaEmpty", {
                        date: formatSessionDate(cell.key, language),
                      })
                }
                onClick={() => handleDayClick(cell.key)}
                className={`relative flex min-h-9 flex-col items-center justify-center rounded-lg text-[12px] leading-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:min-h-11 ${
                  selected
                    ? "bg-solid font-medium text-white"
                    : daySessions.length
                      ? "border border-brand-700/30 bg-brand-50 text-ink-950 hover:border-brand-700"
                      : "text-ink-600 hover:bg-paper-subtle"
                } ${isToday && !selected ? "ring-1 ring-ink-300" : ""}`}
              >
                <span>{cell.day}</span>
                {daySessions.length > 0 && (
                  <span className="mt-1 flex h-1 items-center gap-0.5">
                    {daySessions.slice(0, 3).map((session, dotIndex) => (
                      <span
                        key={`${cell.key}-${dotIndex}`}
                        className={`h-1 w-1 rounded-full ${
                          selected ? "bg-white/80" : "bg-brand-700"
                        }`}
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-paper-line bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="m-0 text-[12px] font-medium text-ink-900">
            {t("service.schedule.selectedDay", {
              date: formatSessionDate(selectedDate, language, {
                year: "numeric",
              }),
            })}
          </p>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-ink-500">
            {selectedSummary.sessionCount
              ? t("service.schedule.dayTotal", {
                  hours:
                    Math.round((selectedSummary.totalMinutes / 60) * 10) / 10,
                })
              : t("service.schedule.dayEmpty")}
          </span>
        </div>

        {selectedSessions.length === 0 ? (
          <p className="mt-2 text-[11.5px] leading-relaxed text-ink-500">
            {t("service.schedule.dayEmptyHint")}
          </p>
        ) : (
          <ul className="m-0 mt-2 list-none space-y-2 p-0">
            {selectedSessions.map((session) => {
              const duration = sessionMinutes(session);
              const invalid = duration <= 0;
              const sessionIndex = normalized.indexOf(session);
              return (
                <li
                  key={`${session.date}-${sessionIndex}`}
                  className="rounded-lg bg-paper-subtle p-2.5"
                >
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
                    <div>
                      <label
                        htmlFor={`${idPrefix}-session-start-${session.date}-${sessionIndex}`}
                        className="mb-1 block font-mono text-[9px] uppercase tracking-[0.06em] text-ink-500"
                      >
                        {t("service.schedule.startTime")}
                      </label>
                      <input
                        id={`${idPrefix}-session-start-${session.date}-${sessionIndex}`}
                        type="time"
                        step="900"
                        className={`field h-11 py-1 text-[13px] ${
                          invalid ? "border-red-400" : ""
                        }`}
                        value={session.start}
                        aria-invalid={invalid || undefined}
                        onChange={(event) =>
                          updateSession(session, { start: event.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`${idPrefix}-session-end-${session.date}-${sessionIndex}`}
                        className="mb-1 block font-mono text-[9px] uppercase tracking-[0.06em] text-ink-500"
                      >
                        {t("service.schedule.endTime")}
                      </label>
                      <input
                        id={`${idPrefix}-session-end-${session.date}-${sessionIndex}`}
                        type="time"
                        step="900"
                        className={`field h-11 py-1 text-[13px] ${
                          invalid ? "border-red-400" : ""
                        }`}
                        value={session.end}
                        aria-invalid={invalid || undefined}
                        onChange={(event) =>
                          updateSession(session, { end: event.target.value })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 sm:justify-end">
                      <span className="rounded-full border border-paper-line bg-white px-2 py-1 font-mono text-[9.5px] text-ink-600">
                        {formatDuration(duration)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeSession(session)}
                        aria-label={t("service.schedule.removeSession", {
                          time: formatSessionTimeRange(session),
                        })}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {invalid && (
                    <p role="alert" className="mt-1.5 text-[11px] text-red-600">
                      {t("service.schedule.invalidTime")}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <button
          type="button"
          onClick={() => addSession(selectedDate)}
          className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-[11.5px] font-medium text-ink-900 underline decoration-ink-300 underline-offset-4 hover:decoration-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          <Plus size={13} aria-hidden="true" />
          {t("service.schedule.addSession")}
        </button>
      </div>

      {showMeetingLink && (
        <div className="mt-3">
          <label
            htmlFor={`${idPrefix}-meeting-link`}
            className="mb-1 flex items-center gap-1.5 text-[12px] font-medium text-ink-900"
          >
            <Link2 size={13} strokeWidth={1.5} aria-hidden="true" />
            {t("service.schedule.meetingLink")}
          </label>
          <input
            id={`${idPrefix}-meeting-link`}
            type="url"
            inputMode="url"
            className={`field text-[13.5px] ${linkInvalid ? "border-red-400" : ""}`}
            placeholder={t("service.schedule.meetingLinkPlaceholder")}
            value={meetingLink}
            aria-invalid={linkInvalid || undefined}
            onChange={(event) => onMeetingLinkChange?.(event.target.value)}
          />
          <p
            className={`mt-1 text-[11px] leading-relaxed ${
              linkInvalid ? "text-red-600" : "text-ink-500"
            }`}
          >
            {linkInvalid
              ? t("service.schedule.meetingLinkInvalid")
              : t("service.schedule.meetingLinkHint")}
          </p>
        </div>
      )}
    </div>
  );
};

export default SessionCalendar;
