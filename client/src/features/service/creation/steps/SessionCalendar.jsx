import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Link2,
  Plus,
  Repeat,
  Trash2,
} from "lucide-react";
import { useLanguage, useT } from "../../../../i18n/index.jsx";
import PickerInput from "../../../../components/ui/PickerInput";
import {
  dateFromKey,
  formatDuration,
  formatMonthLabel,
  formatSessionDate,
  formatSessionTimeRange,
  isHttpUrl,
  isSessionValid,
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

const defaultTimeFrom = (session) => ({
  start: session?.start || "09:00",
  end: session?.end || "10:00",
});

/**
 * Month calendar + day editor for the individual sessions included in a
 * one-time service or a course cohort. Exactly one session is allowed per
 * calendar day: clicking an empty date schedules it, clicking the selected
 * date again removes it. The time editor below applies to the selected day,
 * and the bulk row copies one time range to every scheduled day.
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
  const [defaultTime, setDefaultTime] = useState(() =>
    defaultTimeFrom(normalized[0]),
  );
  const [bulkStart, setBulkStart] = useState(
    () => defaultTimeFrom(normalized[0]).start,
  );
  const [bulkEnd, setBulkEnd] = useState(
    () => defaultTimeFrom(normalized[0]).end,
  );
  const [bulkStatus, setBulkStatus] = useState("");
  const syncedRef = useRef(false);

  // Edit mode fills the form after the first render. Jump to the first stored
  // session once, then leave month navigation to the provider.
  useEffect(() => {
    if (syncedRef.current || normalized.length === 0) return;
    const first = dateFromKey(normalized[0].date);
    if (!first) return;
    setSelectedDate(normalized[0].date);
    setMonth(new Date(first.getFullYear(), first.getMonth(), 1));
    setDefaultTime(defaultTimeFrom(normalized[0]));
    setBulkStart(normalized[0].start);
    setBulkEnd(normalized[0].end);
    syncedRef.current = true;
  }, [normalized]);

  const byDate = useMemo(() => {
    const map = new Map();
    normalized.forEach((session) => {
      if (session.date) map.set(session.date, session);
    });
    return map;
  }, [normalized]);

  const cells = useMemo(() => monthCells(month), [month]);
  const weekdays = useMemo(() => weekdayLabels(language), [language]);
  const selectedSession = byDate.get(selectedDate) || null;
  const selectedDuration = selectedSession
    ? sessionMinutes(selectedSession)
    : 0;

  const bulkStartMinutes = timeToMinutes(bulkStart);
  const bulkEndMinutes = timeToMinutes(bulkEnd);
  const bulkValid =
    bulkStartMinutes !== null &&
    bulkEndMinutes !== null &&
    bulkEndMinutes > bulkStartMinutes;

  const rememberTime = (session) => {
    if (isSessionValid(session)) setDefaultTime(defaultTimeFrom(session));
  };

  const updateSelected = (patch) => {
    if (!selectedSession) return;
    const nextSession = { ...selectedSession, ...patch };
    setBulkStatus("");
    rememberTime(nextSession);
    onChange(
      normalized.map((session) =>
        session.date === selectedSession.date ? nextSession : session,
      ),
    );
  };

  const removeDate = (dateKey) => {
    setBulkStatus("");
    onChange(normalized.filter((session) => session.date !== dateKey));
  };

  const addDate = (dateKey) => {
    if (!dateKey || byDate.has(dateKey)) return;
    setBulkStatus("");
    onChange([
      ...normalized,
      { date: dateKey, start: defaultTime.start, end: defaultTime.end },
    ]);
  };

  /* Clicking the selected date a second time removes its session. Clicking a
   * different scheduled date selects it so its time can be edited. */
  const handleDayClick = (dateKey) => {
    const scheduled = byDate.has(dateKey);
    if (scheduled && selectedDate === dateKey) {
      removeDate(dateKey);
      return;
    }
    setSelectedDate(dateKey);
    if (!scheduled) addDate(dateKey);
  };

  const applyToAll = () => {
    if (!bulkValid || normalized.length === 0) return;
    setDefaultTime({ start: bulkStart, end: bulkEnd });
    setBulkStatus(
      t("service.schedule.bulkApplied", {
        time: `${bulkStart} – ${bulkEnd}`,
        count: normalized.length,
      }),
    );
    onChange(
      normalized.map((session) => ({
        ...session,
        start: bulkStart,
        end: bulkEnd,
      })),
    );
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
          className="rounded-full border border-paper-line bg-white px-2.5 py-1 font-sans text-[12px] font-medium text-ink-600"
        >
          {scheduleSummaryLabel(summary, t)}
        </span>
      </div>

      <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
        {t("service.schedule.hint")}
      </p>

      <div className="mt-3 rounded-lg border border-paper-line bg-white p-2 sm:p-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label={t("service.schedule.previousMonth")}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-600 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <p
            aria-live="polite"
            className="m-0 font-sans text-[13px] font-semibold text-ink-700"
          >
            {formatMonthLabel(month, language)}
          </p>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label={t("service.schedule.nextMonth")}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-600 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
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
              className="py-1 text-center font-sans text-[12px] font-medium text-ink-500"
            >
              {label}
            </span>
          ))}

          {cells.map((cell, index) => {
            if (!cell) {
              return <span key={`blank-${index}`} aria-hidden="true" />;
            }
            const session = byDate.get(cell.key);
            const selected = selectedDate === cell.key;
            const isToday = cell.key === todayKey;
            const dayLabel = session
              ? t("service.schedule.dayAria", {
                  date: formatSessionDate(cell.key, language),
                  range: formatSessionTimeRange(session),
                })
              : t("service.schedule.dayAriaEmpty", {
                  date: formatSessionDate(cell.key, language),
                });
            return (
              <button
                key={cell.key}
                type="button"
                data-date={cell.key}
                aria-label={dayLabel}
                aria-current={selected ? "true" : undefined}
                onClick={() => handleDayClick(cell.key)}
                className={`relative flex min-h-11 flex-col items-center justify-center rounded-lg border text-[12px] leading-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                  selected && session
                    ? "border-transparent bg-solid font-medium text-white"
                    : selected
                      ? "border-ink-900 bg-white text-ink-950 ring-1 ring-ink-900"
                      : session
                        ? "border-ink-300 bg-brand-50 text-ink-950 hover:border-brand-600"
                        : "border-ink-300 bg-white text-ink-600 hover:border-brand-600 hover:bg-paper-subtle"
                } ${isToday && !selected ? "ring-1 ring-ink-300" : ""}`}
              >
                <span>{cell.day}</span>
                {session && (
                  <span
                    className={`mt-1 h-1 w-1 rounded-full ${
                      selected ? "bg-white" : "bg-brand-700"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {normalized.length > 1 && (
        <div className="mt-3 rounded-lg border border-paper-line bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="m-0 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-900">
              <Repeat size={13} strokeWidth={1.5} aria-hidden="true" />
              {t("service.schedule.bulkTitle")}
            </p>
            <span className="font-sans text-[12px] font-medium text-ink-500">
              {t("service.schedule.sessionMany", {
                count: normalized.length,
              })}
            </span>
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
            {t("service.schedule.bulkHint")}
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${idPrefix}-bulk-start`}
                className="mb-1 block font-sans text-[12px] font-medium text-ink-500"
              >
                {t("service.schedule.startTime")}
              </label>
              <PickerInput
                id={`${idPrefix}-bulk-start`}
                type="time"
                step="900"
                value={bulkStart}
                className="field h-11 py-1 text-[13px]"
                onChange={(event) => {
                  setBulkStart(event.target.value);
                  setBulkStatus("");
                }}
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-bulk-end`}
                className="mb-1 block font-sans text-[12px] font-medium text-ink-500"
              >
                {t("service.schedule.endTime")}
              </label>
              <PickerInput
                id={`${idPrefix}-bulk-end`}
                type="time"
                step="900"
                value={bulkEnd}
                aria-invalid={!bulkValid || undefined}
                className={`field h-11 py-1 text-[13px] ${
                  bulkValid ? "" : "border-red-400"
                }`}
                onChange={(event) => {
                  setBulkEnd(event.target.value);
                  setBulkStatus("");
                }}
              />
            </div>
            <button
              type="button"
              onClick={applyToAll}
              disabled={!bulkValid}
              className="btn-secondary rounded-lg px-4 text-[12.5px] sm:col-span-2"
            >
              {t("service.schedule.applyToAll")}
            </button>
          </div>
          {bulkStatus ? (
            <p role="status" className="mt-1.5 text-[12px] text-brand-800">
              {bulkStatus}
            </p>
          ) : !bulkValid ? (
            <p role="alert" className="mt-1.5 text-[12px] text-red-600">
              {t("service.schedule.invalidTime")}
            </p>
          ) : null}
        </div>
      )}

      <div className="mt-3 rounded-lg border border-paper-line bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="m-0 text-[12px] font-medium text-ink-900">
            {selectedSession
              ? t("service.schedule.selectedDay", {
                  date: formatSessionDate(selectedDate, language, {
                    year: "numeric",
                  }),
                })
              : t("service.schedule.selectedDayEmpty", {
                  date: formatSessionDate(selectedDate, language, {
                    year: "numeric",
                  }),
                })}
          </p>
          {selectedSession && (
            <span className="font-sans text-[12px] font-medium text-ink-500">
              {t("service.schedule.dayTotal", {
                hours: Math.round((selectedDuration / 60) * 10) / 10,
              })}
            </span>
          )}
        </div>

        {selectedSession ? (
          <div className="mt-2 rounded-lg bg-paper-subtle p-2.5">
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-session-start-${selectedSession.date}`}
                  className="mb-1 block font-sans text-[12px] font-medium text-ink-500"
                >
                  {t("service.schedule.startTime")}
                </label>
                <PickerInput
                  id={`${idPrefix}-session-start-${selectedSession.date}`}
                  type="time"
                  step="900"
                  className={`field h-11 py-1 text-[13px] ${
                    selectedDuration <= 0 ? "border-red-400" : ""
                  }`}
                  value={selectedSession.start}
                  aria-invalid={selectedDuration <= 0 || undefined}
                  onChange={(event) =>
                    updateSelected({ start: event.target.value })
                  }
                />
              </div>
              <div>
                <label
                  htmlFor={`${idPrefix}-session-end-${selectedSession.date}`}
                  className="mb-1 block font-sans text-[12px] font-medium text-ink-500"
                >
                  {t("service.schedule.endTime")}
                </label>
                <PickerInput
                  id={`${idPrefix}-session-end-${selectedSession.date}`}
                  type="time"
                  step="900"
                  className={`field h-11 py-1 text-[13px] ${
                    selectedDuration <= 0 ? "border-red-400" : ""
                  }`}
                  value={selectedSession.end}
                  aria-invalid={selectedDuration <= 0 || undefined}
                  onChange={(event) =>
                    updateSelected({ end: event.target.value })
                  }
                />
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="rounded-full border border-paper-line bg-white px-2 py-1 font-sans text-[12px] tabular-nums text-ink-600">
                {formatDuration(selectedDuration)}
              </span>
              <button
                type="button"
                onClick={() => removeDate(selectedSession.date)}
                aria-label={t("service.schedule.removeSession", {
                  time: formatSessionTimeRange(selectedSession),
                })}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-ink-300 bg-white text-ink-500 transition-colors hover:border-brand-600 hover:bg-red-50 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
            {selectedDuration <= 0 && (
              <p role="alert" className="mt-1.5 text-[12px] text-red-600">
                {t("service.schedule.invalidTime")}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="m-0 max-w-[34ch] text-[12px] leading-relaxed text-ink-500">
              {t("service.schedule.dayEmptyHint")}
            </p>
            <button
              type="button"
              onClick={() => addDate(selectedDate)}
              className="inline-flex min-h-11 items-center gap-1.5 text-[12px] font-medium text-ink-900 underline decoration-ink-300 underline-offset-4 hover:decoration-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <Plus size={13} aria-hidden="true" />
              {t("service.schedule.addSession")}
            </button>
          </div>
        )}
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
            className={`mt-1 text-[12px] leading-relaxed ${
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
