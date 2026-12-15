import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  CalendarPlus,
  Clock,
  Users,
  Video,
} from "lucide-react";
import { useT } from "../../i18n";
import ShareEventButton from "./ShareEventButton";
import {
  eventCalendarUrl,
  eventClosedReason,
  eventDateLabel,
  eventHostName,
  eventTimeLabel,
  isLiveSoon,
} from "./eventUtils";

export default function EventCard({ event, onRegister, showRegister = true }) {
  const t = useT();
  const [imageFailed, setImageFailed] = useState(false);
  const liveSoon = isLiveSoon(event);
  const closedReason = eventClosedReason(event);
  const closedLabel =
    closedReason === "full"
      ? t("public.events.soldOut", "Sold out")
      : closedReason === "cancelled" || closedReason === "archived"
        ? t("public.events.cancelled", "Cancelled")
        : t("public.events.registrationClosed", "Registration closed");
  const host = eventHostName(event);
  const hostLink =
    event?.host?.id && event?.host?.type !== "platform"
      ? `/service-provider/${event.host.id}`
      : null;
  const canRegister = showRegister && event.status === "active" && !closedReason;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-paper-line bg-white transition-colors hover:border-ink-300">
      <div className="relative h-36 w-full overflow-hidden border-b border-paper-line bg-paper-subtle">
        {event.thumbnail && !imageFailed ? (
          <img
            src={event.thumbnail}
            alt={t("public.events.coverAlt", "Cover for {title}", {
              title: event.title,
            })}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-ink-400">
            <Video className="h-8 w-8" aria-hidden="true" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <span className="rounded-full border border-paper-line bg-white/95 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-700 backdrop-blur">
            {t("public.events.free", "Free")}
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] backdrop-blur ${
              liveSoon
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-paper-line bg-white/95 text-ink-500"
            }`}
          >
            {liveSoon
              ? t("public.events.liveSoon", "Live soon")
              : event.status === "completed"
                ? t("public.events.completed", "Completed")
                : t("public.events.upcomingBadge", "Upcoming")}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-[16px] font-medium leading-snug tracking-[-0.01em] text-ink-950">
          <Link
            to={`/events/${event.id}`}
            className="hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            {event.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-500">
          {event.description}
        </p>

        <dl className="mt-4 space-y-1.5 font-mono text-[12px] text-ink-500">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <dt className="sr-only">{t("public.events.date", "Date")}</dt>
            <dd>{eventDateLabel(event)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <dt className="sr-only">{t("public.events.time", "Time")}</dt>
            <dd>{eventTimeLabel(event)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <dt className="sr-only">{t("public.events.capacity", "Capacity")}</dt>
            <dd>
              {event.spotsLeft === 0
                ? t("public.events.soldOut", "Sold out")
                : t(
                    "public.events.registered",
                    "{registered} / {capacity} registered",
                    {
                      registered: event.registeredCount,
                      capacity: event.capacity,
                    },
                  )}
            </dd>
          </div>
        </dl>

        <p className="mt-3 text-[12px] text-ink-500">
          {t("public.events.hostedBy", "Hosted by {host}", { host: hostLink ? "" : host })}
          {hostLink && (
            <Link
              to={hostLink}
              className="font-medium text-brand-800 underline decoration-brand-200 underline-offset-2 hover:decoration-brand-800"
            >
              {host}
            </Link>
          )}
        </p>

        {event.notes && (
          <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-ink-500">
            {event.notes}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          <Link
            to={`/events/${event.id}`}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-paper-line bg-white px-4 text-[13px] font-medium text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            {t("public.events.details", "Details")}
          </Link>
          {showRegister && (
            <button
              type="button"
              onClick={() => onRegister?.(event)}
              disabled={!canRegister}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-solid px-4 text-[13px] font-medium text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {canRegister
                ? t("public.events.registerFree", "Register free")
                : closedLabel}
            </button>
          )}
          <ShareEventButton event={event} iconOnly />
          {event.id && (
            <a
              href={eventCalendarUrl(event.id)}
              download
              aria-label={t(
                "public.events.addToCalendar",
                "Add to calendar",
              )}
              title={t("public.events.addToCalendar", "Add to calendar")}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-paper-line bg-white text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
