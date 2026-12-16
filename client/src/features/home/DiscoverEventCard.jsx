import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Users } from "lucide-react";
import { eventHostName, formatEventDate } from "./discoveryUtils";
import { useT } from "../../i18n";

export default function DiscoverEventCard({ event }) {
  const t = useT();

  return (
    <Link
      to={event?.id ? `/events/${event.id}` : "/events"}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-paper-line bg-white transition-colors hover:border-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
    >
      <div className="relative h-32 w-full overflow-hidden border-b border-paper-line bg-paper-subtle">
        {event.thumbnail ? (
          <img
            src={event.thumbnail}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-ink-400">
            <CalendarDays className="h-8 w-8" strokeWidth={1.25} aria-hidden="true" />
          </span>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-fixed-brand px-2.5 py-1 text-xs font-semibold text-fixed-white">
          {t("public.events.free", "Free")}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium text-brand-800 tabular-nums">
          {formatEventDate(event.eventDate)}
          {event.startTime ? ` · ${event.startTime}` : ""}
        </p>
        <h3 className="mt-1.5 line-clamp-2 text-base font-semibold leading-snug tracking-[-0.01em] text-ink-950">
          {event.title}
        </h3>
        {event.description && (
          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-ink-500">
            {event.description}
          </p>
        )}

        <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-ink-500 tabular-nums">
          <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {t("public.events.registered", "{registered} / {capacity} registered", {
            registered: Number(event.registeredCount) || 0,
            capacity: Number(event.capacity) || 0,
          })}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-paper-line pt-3">
          <p className="min-w-0 truncate text-xs text-ink-500">
            {t("public.events.hostedBy", "Hosted by {host}", {
              host: eventHostName(event),
            })}
          </p>
          <span
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink-300 text-ink-900 transition-colors group-hover:border-solid group-hover:bg-solid group-hover:text-on-solid"
            aria-hidden="true"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
