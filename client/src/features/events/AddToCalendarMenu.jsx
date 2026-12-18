import React, { useEffect, useId, useRef, useState } from "react";
import { CalendarPlus, ChevronDown, Download, ExternalLink } from "lucide-react";
import { useT } from "../../i18n";
import {
  eventCalendarUrl,
  googleCalendarUrl,
  outlookCalendarUrl,
} from "./eventUtils";

/**
 * "Add to calendar" dropdown (ADR-DESIGN-EVENTS-02 D6.2): .ics download plus
 * one-tap Google Calendar and Outlook.com links. Accessible menu pattern:
 * aria-haspopup/expanded, Escape closes and returns focus, outside pointer
 * closes. Falls back to the plain .ics link when start/end are unknown.
 */
export default function AddToCalendarMenu({ event, className = "" }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const containerRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event_) => {
      if (!containerRef.current?.contains(event_.target)) setOpen(false);
    };
    const onKey = (event_) => {
      if (event_.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!event?.id) return null;
  const label = t("public.events.addToCalendar", "Add to calendar");
  const googleUrl = googleCalendarUrl(event);
  const outlookUrl = outlookCalendarUrl(event);
  const itemClass =
    "flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-start text-[13px] font-medium text-ink-700 transition-colors hover:bg-paper-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

  if (!googleUrl && !outlookUrl) {
    return (
      <a
        href={eventCalendarUrl(event.id)}
        download
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink-300 bg-white px-4 text-[13px] font-medium text-ink-700 transition-colors hover:border-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${className}`}
      >
        <CalendarPlus className="h-4 w-4" aria-hidden="true" />
        {label}
      </a>
    );
  }

  return (
    <div ref={containerRef} className={`relative inline-flex ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink-300 bg-white px-4 text-[13px] font-medium text-ink-700 transition-colors hover:border-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
      >
        <CalendarPlus className="h-4 w-4" aria-hidden="true" />
        {label}
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          className="absolute bottom-full start-0 z-30 mb-2 grid min-w-[220px] gap-0.5 rounded-xl border border-paper-line bg-white p-1.5 shadow-lift"
        >
          <a
            role="menuitem"
            href={eventCalendarUrl(event.id)}
            download
            onClick={() => setOpen(false)}
            className={itemClass}
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("public.events.calendarIcs", "Calendar file (.ics)")}
          </a>
          {googleUrl && (
            <a
              role="menuitem"
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t("public.events.calendarGoogle", "Google Calendar")}
            </a>
          )}
          {outlookUrl && (
            <a
              role="menuitem"
              href={outlookUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t("public.events.calendarOutlook", "Outlook.com")}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
