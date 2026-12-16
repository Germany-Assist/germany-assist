import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CalendarDays, RefreshCw, X } from "lucide-react";
import ServiceCard from "../service/ServiceCard";
import PathSpotlight from "../paths/components/PathSpotlight";
import DiscoverCategoryRail from "./DiscoverCategoryRail";
import {
  EventSpotlight,
  PickSpotlight,
  ServiceSpotlight,
} from "./DiscoverSpotlight";
import DiscoverEventCard from "./DiscoverEventCard";
import { isUpcomingEvent, servicePrice } from "./discoveryUtils";
import { useProfile } from "../../contexts/ProfileContext";
import { useMeta } from "../../contexts/MetadataContext";
import { fetchServicesApi } from "../../api/publicApis";
import { getPublicEvents } from "../../api/providerPortalApi";
import { useT } from "../../i18n";

const EVENTS_FILTER = "events";
const FETCH_LIMIT = 10;
const GRID_LIMIT = 8;
const PHONE_GRID_LIMIT = 4;
const PHONE_MEDIA = "(max-width: 639px)";

function useIsPhone() {
  const [isPhone, setIsPhone] = useState(() =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function"
      ? window.matchMedia(PHONE_MEDIA).matches
      : false,
  );

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mediaQuery = window.matchMedia(PHONE_MEDIA);
    const handleChange = () => setIsPhone(mediaQuery.matches);
    handleChange();
    mediaQuery.addEventListener?.("change", handleChange);
    return () => mediaQuery.removeEventListener?.("change", handleChange);
  }, []);

  return isPhone;
}

function ServiceSkeleton() {
  return (
    <div className="h-[340px] animate-pulse overflow-hidden rounded-2xl border border-paper-line bg-white">
      <div className="h-36 w-full border-b border-paper-line bg-ink-50" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 rounded bg-ink-100" />
        <div className="h-3 w-full rounded bg-ink-100" />
        <div className="h-3 w-5/6 rounded bg-ink-100" />
        <div className="mt-6 h-8 w-1/2 rounded bg-ink-100" />
      </div>
    </div>
  );
}

function SpotlightSkeleton() {
  return (
    <div
      className="mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 no-scrollbar md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:pb-0"
      aria-hidden="true"
    >
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className={`h-[210px] w-[85%] shrink-0 animate-pulse rounded-2xl border border-paper-line md:w-auto ${
            index === 2 ? "bg-paper-muted" : "bg-ink-100"
          }`}
        />
      ))}
    </div>
  );
}

function EventSkeleton() {
  return (
    <div className="h-[320px] animate-pulse overflow-hidden rounded-2xl border border-paper-line bg-white">
      <div className="h-32 border-b border-paper-line bg-ink-50" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-1/3 rounded bg-ink-100" />
        <div className="h-4 w-3/4 rounded bg-ink-100" />
        <div className="h-3 w-full rounded bg-ink-100" />
      </div>
    </div>
  );
}

function BrowseSpotlight({ t }) {
  return (
    <Link
      to="/services"
      className="group flex h-full min-h-[196px] flex-col justify-between rounded-2xl border border-paper-line bg-white p-4 transition-colors hover:border-brand-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:min-h-[210px] sm:p-5"
    >
      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand-800">
        {t("public.serviceGrid.eyebrow", "Catalogue")}
      </span>
      <span className="mt-4">
        <span className="block font-display text-xl leading-tight tracking-[-0.01em] text-ink-950">
          {t("public.discover.browseTitle", "See every verified service")}
        </span>
        <span className="mt-2 inline-flex items-center gap-2 text-[12px] font-medium text-ink-900">
          {t("public.serviceGrid.viewAll", "View all services")}
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180"
            aria-hidden="true"
          />
        </span>
      </span>
    </Link>
  );
}

export default function DiscoverSection({ signedIn = false }) {
  const t = useT();
  const { meta } = useMeta();
  const { isInFavorite, toggleFavorite } = useProfile();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeFilter = searchParams.get("category") || "";
  const eventsView = activeFilter === EVENTS_FILTER;
  const isPhone = useIsPhone();

  const [services, setServices] = useState([]);
  const [servicesTotal, setServicesTotal] = useState(0);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const loadServices = useCallback(async () => {
    if (eventsView) return;
    setServicesLoading(true);
    setServicesError("");

    try {
      const query = new URLSearchParams({
        page: "1",
        limit: String(FETCH_LIMIT),
        orderBy: "createdAt",
        order: "desc",
      });
      if (activeFilter) query.set("category", activeFilter);

      const payload = await fetchServicesApi(query);
      const list = Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload)
          ? payload
          : [];
      setServices(list);
      setServicesTotal(Number(payload?.total) || list.length);
    } catch (err) {
      console.error(err);
      setServices([]);
      setServicesTotal(0);
      setServicesError(
        t(
          "public.discover.servicesErrorBody",
          "Check your connection and try again.",
        ),
      );
    } finally {
      setServicesLoading(false);
    }
  }, [activeFilter, eventsView, t]);

  const loadEvents = useCallback(async () => {
    setEventsLoading(true);
    setEventsError("");
    try {
      const data = await getPublicEvents({ limit: 12 });
      setEvents(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      console.error(err);
      setEvents([]);
      setEventsError(
        t("public.discover.eventsError", "We couldn't load events right now."),
      );
    } finally {
      setEventsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    loadServices();
  }, [loadServices, reloadKey]);

  const upcomingEvents = useMemo(
    () =>
      events
        .filter((event) => isUpcomingEvent(event))
        .sort(
          (a, b) =>
            new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime(),
        ),
    [events],
  );

  const nextEvent = upcomingEvents[0] || null;

  const spotlights = useMemo(() => {
    if (activeFilter || services.length === 0) {
      return { newest: null, spotlight: null };
    }
    const [newest, ...rest] = services;
    const spotlight =
      rest.find((service) => servicePrice(service).state !== "none") ||
      rest[0] ||
      null;
    return { newest, spotlight };
  }, [activeFilter, services]);

  const gridServices = useMemo(() => {
    if (activeFilter) return services.slice(0, GRID_LIMIT);
    const spotlightIds = new Set(
      [spotlights.newest?.id, spotlights.spotlight?.id].filter(Boolean),
    );
    return services
      .filter((service) => !spotlightIds.has(service.id))
      .slice(0, GRID_LIMIT);
  }, [activeFilter, services, spotlights]);

  const visibleGridServices = isPhone
    ? gridServices.slice(0, PHONE_GRID_LIMIT)
    : gridServices;

  const showMosaic =
    !activeFilter && !servicesLoading && !servicesError && Boolean(spotlights.newest);
  const showServiceSkeletons =
    (servicesLoading && !activeFilter) || (servicesLoading && activeFilter && !eventsView);
  const showEventSkeletons = eventsLoading && eventsView;

  const categoryLabel = useMemo(() => {
    if (!activeFilter || eventsView) return "";
    const match = (meta?.categories || []).find(
      (category) => category.title === activeFilter,
    );
    return match?.label || activeFilter;
  }, [activeFilter, eventsView, meta?.categories]);

  const shownSpotlightCount = showMosaic
    ? [spotlights.newest, spotlights.spotlight].filter(Boolean).length
    : 0;
  const shownCount = activeFilter
    ? visibleGridServices.length
    : shownSpotlightCount + visibleGridServices.length;

  const servicesHref = activeFilter
    ? `/services?category=${encodeURIComponent(activeFilter)}`
    : "/services";
  const sectionLink = eventsView
    ? {
        to: "/events",
        label: t("public.discover.viewAllEvents", "View all events"),
      }
    : activeFilter
      ? {
          to: servicesHref,
          label: t(
            "public.discover.viewAllCategory",
            "View all {category} services ({count})",
            { category: categoryLabel || activeFilter, count: servicesTotal },
          ),
        }
      : {
          to: "/services",
          label: t("public.serviceGrid.viewAll", "View all services"),
        };

  const resultLabel = (() => {
    if (eventsView) {
      if (eventsLoading) return t("public.events.loading", "Loading events…");
      if (eventsError)
        return t("public.discover.eventsUnavailable", "Events unavailable");
      return t(
        upcomingEvents.length === 1
          ? "public.discover.eventsCountOne"
          : "public.discover.eventsCountMany",
        upcomingEvents.length === 1
          ? "1 upcoming event"
          : "{count} upcoming events",
        { count: upcomingEvents.length },
      );
    }

    if (servicesLoading) {
      return t("public.serviceGrid.loading", "Loading services…");
    }
    if (servicesError) {
      return t(
        "public.discover.servicesUnavailable",
        "Services unavailable",
      );
    }
    if (activeFilter) {
      return t(
        servicesTotal === 1
          ? "public.services.resultMatchOne"
          : "public.services.resultMatchMany",
        servicesTotal === 1
          ? "Showing {from} of {count} matching service"
          : "Showing {from} of {count} matching services",
        { from: shownCount, count: servicesTotal },
      );
    }
    const total = Math.max(servicesTotal, shownCount);
    return t(
      total === 1
        ? "public.discover.resultAllOne"
        : "public.discover.resultAllMany",
      total === 1
        ? "Showing {shown} of {total} service"
        : "Showing {shown} of {total} services",
      { shown: shownCount, total },
    );
  })();

  const handleSelect = useCallback(
    (value) => {
      if (value === activeFilter) return;
      const next = new URLSearchParams(searchParams);
      if (value) next.set("category", value);
      else next.delete("category");
      setSearchParams(next, { replace: true });
    },
    [activeFilter, searchParams, setSearchParams],
  );

  const clearFilter = useCallback(() => handleSelect(""), [handleSelect]);

  const showEmpty = eventsView
    ? !eventsLoading && !eventsError && upcomingEvents.length === 0
    : !servicesLoading &&
      !servicesError &&
      (activeFilter ? visibleGridServices.length === 0 : services.length === 0);

  const showMobileViewAll =
    isPhone &&
    !servicesLoading &&
    !servicesError &&
    (activeFilter
      ? servicesTotal > visibleGridServices.length
      : servicesTotal > shownCount);

  const mobileViewAllLabel = activeFilter
    ? t(
        "public.discover.viewAllCategory",
        "View all {category} services ({count})",
        { category: categoryLabel || activeFilter, count: servicesTotal },
      )
    : t("public.discover.viewAllTotal", "View all {count} services", {
        count: servicesTotal,
      });

  return (
    <section
      aria-labelledby="home-services-title"
      className={`mx-auto max-w-[1240px] px-4 sm:px-6 ${
        signedIn ? "pb-16 pt-10 sm:pb-24 sm:pt-14" : "py-16 sm:py-24"
      }`}
    >
      <div className="flex flex-col gap-6 border-b border-paper-line pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">
            {t("public.discover.eyebrow", "Discover")}
          </p>
          <h2
            id="home-services-title"
            className="display-lg mt-4 max-w-[18ch] scroll-mt-24"
          >
            {signedIn
              ? t("home.recommendedServices", "Recommended services")
              : t(
                  "public.discover.title",
                  "Find your next step in Germany",
                )}
          </h2>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-500">
            {signedIn
              ? t(
                  "home.recommendedSubtitle",
                  "Approved services from verified providers, ready to book when you need them.",
                )
              : t(
                  "public.discover.subtitle",
                  "Browse by category, see what is new, and join an upcoming live session.",
                )}
          </p>
        </div>
        <Link
          to={sectionLink.to}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-medium text-ink-900 underline decoration-ink-300 underline-offset-[6px] transition-colors hover:decoration-ink-900"
        >
          {sectionLink.label}
          <ArrowRight
            className="h-4 w-4 rtl:rotate-180"
            aria-hidden="true"
          />
        </Link>
      </div>

      <DiscoverCategoryRail
        categories={meta?.categories}
        activeFilter={activeFilter}
        onSelect={handleSelect}
      />

      {servicesLoading && !activeFilter && <SpotlightSkeleton />}

      {showMosaic && (
        <div className="mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 no-scrollbar md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:pb-0">
          <div className="w-[85%] shrink-0 snap-start md:w-auto">
            <ServiceSpotlight service={spotlights.newest} t={t} />
          </div>
          <div className="w-[85%] shrink-0 snap-start md:w-auto">
            {spotlights.spotlight ? (
              <PickSpotlight service={spotlights.spotlight} t={t} />
            ) : (
              <BrowseSpotlight t={t} />
            )}
          </div>
          <div className="w-[85%] shrink-0 snap-start md:w-auto">
            <EventSpotlight
              event={nextEvent}
              t={t}
              loading={eventsLoading}
              error={eventsError}
              onRetry={loadEvents}
            />
          </div>
        </div>
      )}

      <div
        id="discover-results"
        className="mt-10 scroll-mt-24"
        aria-busy={eventsView ? eventsLoading : servicesLoading}
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p role="status" aria-live="polite" className="meta">
            {resultLabel}
          </p>
          {activeFilter && (
            <button
              type="button"
              onClick={clearFilter}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-paper-line bg-white px-4 text-sm text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              {categoryLabel
                ? t("public.discover.clearCategory", "Clear {category}", {
                    category: categoryLabel,
                  })
                : t("public.services.clear", "Clear filters")}
            </button>
          )}
        </div>

        {showServiceSkeletons ? (
          <>
            <p className="sr-only" role="status" aria-live="polite">
              {t("public.serviceGrid.loading", "Loading services…")}
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <ServiceSkeleton key={index} />
              ))}
            </div>
          </>
        ) : showEventSkeletons ? (
          <>
            <p className="sr-only" role="status" aria-live="polite">
              {t("public.events.loading", "Loading events…")}
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <EventSkeleton key={index} />
              ))}
            </div>
          </>
        ) : eventsView && eventsError ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-8 text-left"
          >
            <p className="text-sm font-medium text-red-800">{eventsError}</p>
            <button
              type="button"
              onClick={loadEvents}
              className="btn-secondary mt-4 border-red-200 text-red-800 hover:border-red-300 hover:bg-red-100"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {t("common.retry")}
            </button>
          </div>
        ) : !eventsView && servicesError ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-8 text-left"
          >
            <h3 className="text-lg font-medium text-red-800">
              {t(
                "public.discover.servicesErrorTitle",
                "We couldn't load services",
              )}
            </h3>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-700">
              {servicesError}
            </p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="btn-secondary mt-4 border-red-200 text-red-800 hover:border-red-300 hover:bg-red-100"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {t("common.retry")}
            </button>
          </div>
        ) : showEmpty ? (
          <div className="rounded-2xl border border-paper-line bg-paper-subtle p-10 text-center">
            <CalendarDays
              className="mx-auto h-6 w-6 text-ink-400"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <h3 className="mt-4 text-lg font-medium text-ink-900">
              {eventsView
                ? t("public.discover.eventsEmptyTitle", "No upcoming events")
                : t(
                    "public.discover.emptyFilteredTitle",
                    "No services in this category yet",
                  )}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
              {eventsView
                ? t(
                    "public.discover.eventsEmptyBody",
                    "New free sessions are published regularly. Browse the service catalogue in the meantime.",
                  )
                : t(
                    "public.discover.emptyFilteredBody",
                    "Try another category or browse the full catalogue.",
                  )}
            </p>
            <Link to="/services" className="btn-primary mt-6">
              {t("home.browseServices", "Browse services")}
              <ArrowRight
                className="h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              />
            </Link>
          </div>
        ) : eventsView ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {upcomingEvents.map((event) => (
              <DiscoverEventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <>
            {visibleGridServices.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visibleGridServices.map((service) => (
                  <ServiceCard
                    key={service.id}
                    data={service}
                    favorite={isInFavorite(service.id)}
                    onFavoriteClick={() =>
                      toggleFavorite({
                        id: service.id,
                        title: service.title,
                        description: service.description,
                      })
                    }
                  />
                ))}
              </div>
            )}
            {showMobileViewAll && (
              <div className="mt-5 sm:hidden">
                <Link
                  to={servicesHref}
                  className="btn-secondary min-h-11 w-full"
                >
                  {mobileViewAllLabel}
                  <ArrowRight
                    className="h-4 w-4 rtl:rotate-180"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            )}
          </>
        )}
      </div>

      {!activeFilter && (
        <div className="mt-14 border-t border-paper-line pt-10">
          <PathSpotlight />
        </div>
      )}
    </section>
  );
}
