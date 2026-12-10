import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Compass,
  Sparkles,
} from "lucide-react";
import {
  eventHostName,
  formatEuro,
  formatEventDate,
  isNewListing,
  servicePrice,
} from "./discoveryUtils";

function PriceLine({ price, t }) {
  if (price.state === "free") {
    return (
      <p className="text-[15px] font-medium text-fixed-white">
        {t("public.discover.free", "Free")}
      </p>
    );
  }
  if (price.state === "paid") {
    return (
      <p className="text-[15px] font-medium text-fixed-white">
        <span className="mr-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-fixed-white/60">
          {t("public.discover.from", "From")}
        </span>
        {formatEuro(price.min)}
        <span className="ml-1 align-middle font-mono text-[10px] uppercase tracking-[0.08em] text-fixed-white/60">
          EUR
        </span>
      </p>
    );
  }
  return (
    <p className="text-[13px] font-medium text-fixed-white/75">
      {t("public.discover.priceOnRequest", "Price on request")}
    </p>
  );
}

export function ServiceSpotlight({ service, t }) {
  const price = servicePrice(service);
  const fresh = isNewListing(service);

  return (
    <Link
      to={`/service/${service.id}`}
      className="group relative flex h-full min-h-[360px] flex-col overflow-hidden rounded-2xl border border-paper-line bg-fixed-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 lg:min-h-[430px]"
    >
      {service.image ? (
        <img
          src={service.image}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <Compass
          className="absolute -bottom-10 -right-8 h-56 w-56 text-fixed-white/10"
          strokeWidth={0.75}
          aria-hidden="true"
        />
      )}
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10"
        aria-hidden="true"
      />

      <div className="relative flex flex-1 flex-col justify-between p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-fixed-white/95 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-fixed-brand backdrop-blur">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {fresh
              ? t("public.discover.newBadge", "New listing")
              : t("public.discover.latestBadge", "Latest listing")}
          </span>
          {service.serviceProvider && (
            <span className="max-w-[46%] truncate rounded-full bg-fixed-brand/80 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-fixed-white backdrop-blur">
              {service.serviceProvider}
            </span>
          )}
        </div>

        <div className="mt-auto pt-10">
          {service.categoryLabel && (
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-fixed-white/65">
              {service.categoryLabel}
            </p>
          )}
          <h3 className="mt-2 max-w-[22ch] font-display text-[30px] leading-[1.02] tracking-[-0.01em] text-fixed-white sm:text-[36px]">
            {service.title}
          </h3>
          {service.description && (
            <p className="mt-2 line-clamp-2 max-w-lg text-[13.5px] leading-relaxed text-fixed-white/75">
              {service.description}
            </p>
          )}

          <div className="mt-5 flex items-end justify-between gap-4 border-t border-fixed-white/15 pt-4">
            <PriceLine price={price} t={t} />
            <span
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-fixed-white/25 text-fixed-white transition-colors group-hover:bg-fixed-white group-hover:text-fixed-brand"
              aria-hidden="true"
            >
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function OfferSpotlight({ service, t }) {
  const price = servicePrice(service);

  return (
    <Link
      to={`/service/${service.id}`}
      className="group flex h-full min-h-[196px] flex-col justify-between rounded-2xl border border-paper-line bg-paper-subtle p-5 transition-colors hover:border-brand-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-brand-800">
          {t("public.discover.offerLabel", "Service offer")}
        </span>
        <ArrowUpRight
          className="h-4 w-4 shrink-0 text-ink-400 transition-colors group-hover:text-ink-900"
          aria-hidden="true"
        />
      </div>

      <div className="mt-5 min-w-0">
        {price.state === "paid" && (
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
            {t("public.discover.from", "From")}
          </p>
        )}
        <p className="mt-1 font-display text-[34px] leading-none tracking-[-0.01em] text-ink-950">
          {price.state === "paid"
            ? formatEuro(price.min)
            : price.state === "free"
              ? t("public.discover.free", "Free")
              : t("public.discover.priceOnRequest", "On request")}
          {price.state === "paid" && (
            <span className="ml-1.5 align-middle font-mono text-[10px] uppercase tracking-[0.08em] text-ink-500">
              EUR
            </span>
          )}
        </p>
        <h3 className="mt-2 line-clamp-1 text-sm font-medium text-ink-900">
          {service.title}
        </h3>
        {service.serviceProvider && (
          <p className="mt-1 truncate font-mono text-[10px] uppercase tracking-[0.1em] text-ink-500">
            {service.serviceProvider}
          </p>
        )}
      </div>
    </Link>
  );
}

export function EventSpotlight({ event, t }) {
  return (
    <Link
      to="/events"
      className="group flex h-full min-h-[196px] flex-col justify-between rounded-2xl bg-fixed-brand p-5 text-fixed-white transition-opacity hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-fixed-white/70">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          {t("public.discover.eventLabel", "Next live session")}
        </span>
        <span className="rounded-full border border-fixed-white/25 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-fixed-white/80">
          {t("public.events.free", "Free")}
        </span>
      </div>

      {event ? (
        <div className="mt-5 min-w-0">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-fixed-white/65">
            {formatEventDate(event.eventDate)}
            {event.startTime ? ` · ${event.startTime}` : ""}
          </p>
          <h3 className="mt-2 line-clamp-2 font-display text-2xl leading-tight tracking-[-0.01em] text-fixed-white">
            {event.title}
          </h3>
          <p className="mt-2 truncate text-[11.5px] text-fixed-white/60">
            {t("public.events.hostedBy", "Hosted by {host}", {
              host: eventHostName(event),
            })}
          </p>
        </div>
      ) : (
        <div className="mt-5 min-w-0">
          <h3 className="font-display text-2xl leading-tight tracking-[-0.01em] text-fixed-white">
            {t("public.discover.eventEmptyTitle", "No sessions scheduled")}
          </h3>
          <p className="mt-2 text-[12.5px] leading-relaxed text-fixed-white/65">
            {t(
              "public.discover.eventEmptyBody",
              "New free sessions appear on the events page.",
            )}
          </p>
        </div>
      )}

      <span className="mt-5 inline-flex items-center gap-2 text-[12.5px] font-medium text-fixed-white">
        {event
          ? t("public.discover.eventCta", "View session")
          : t("public.discover.browseEvents", "Browse events")}
        <ArrowRight
          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </span>
    </Link>
  );
}
