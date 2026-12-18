import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  RefreshCw,
  Search,
  Video,
} from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import EventRegistrationModal from "../features/events/EventRegistrationModal";
import EventCard from "../features/events/EventCard";
import EventLibraryCard from "../features/events/EventLibraryCard";
import { getPublicEvents } from "../api/providerPortalApi";
import { errorText } from "../features/updatedDashboard/ui";
import { useAuth } from "../contexts/AuthContext";
import { useT } from "../i18n";

const TABS = [
  { value: "upcoming", labelKey: "public.events.upcoming", fallback: "Upcoming events" },
  { value: "past", labelKey: "public.events.pastSessions", fallback: "Past sessions" },
];

const PAGE_SIZE = 12;

const normalizeMeta = (raw, page) => {
  const toNumber = (value, fallback) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  return {
    page: toNumber(raw?.page, page),
    totalPages: Math.max(1, toNumber(raw?.totalPages, 1)),
    total: toNumber(raw?.total, 0),
  };
};

const mergeRows = (existing, incoming) => {
  const seen = new Set(existing.map((item) => item.id));
  return [...existing, ...incoming.filter((item) => !seen.has(item.id))];
};

export default function EventsPage() {
  const t = useT();
  const { isAuthenticated } = useAuth();
  const [tab, setTab] = useState("upcoming");
  const [upcoming, setUpcoming] = useState([]);
  const [past, setPast] = useState([]);
  const [meta, setMeta] = useState({
    upcoming: { page: 1, totalPages: 1, total: 0 },
    past: { page: 1, totalPages: 1, total: 0 },
  });
  const [loadingMore, setLoadingMore] = useState({
    upcoming: false,
    past: false,
  });
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registerEvent, setRegisterEvent] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page: 1, limit: PAGE_SIZE };
      if (debouncedSearch) params.search = debouncedSearch;
      const [upcomingData, pastData] = await Promise.all([
        getPublicEvents(params),
        getPublicEvents({ ...params, past: "true" }),
      ]);
      setUpcoming(Array.isArray(upcomingData?.data) ? upcomingData.data : []);
      setPast(Array.isArray(pastData?.data) ? pastData.data : []);
      setMeta({
        upcoming: normalizeMeta(upcomingData?.meta, 1),
        past: normalizeMeta(pastData?.meta, 1),
      });
    } catch (err) {
      setUpcoming([]);
      setPast([]);
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, t]);

  useEffect(() => {
    load();
  }, [load]);

  const loadMore = useCallback(
    async (which) => {
      const current = meta[which];
      if (loadingMore[which] || current.page >= current.totalPages) return;
      setLoadingMore((prev) => ({ ...prev, [which]: true }));
      try {
        const params = { page: current.page + 1, limit: PAGE_SIZE };
        if (debouncedSearch) params.search = debouncedSearch;
        if (which === "past") params.past = "true";
        const data = await getPublicEvents(params);
        const rows = Array.isArray(data?.data) ? data.data : [];
        if (which === "past") {
          setPast((prev) => mergeRows(prev, rows));
        } else {
          setUpcoming((prev) => mergeRows(prev, rows));
        }
        setMeta((prev) => ({
          ...prev,
          [which]: normalizeMeta(data?.meta, current.page + 1),
        }));
      } catch (err) {
        setError(errorText(err, t));
      } finally {
        setLoadingMore((prev) => ({ ...prev, [which]: false }));
      }
    },
    [debouncedSearch, loadingMore, meta, t],
  );

  const activeEvents = tab === "past" ? past : upcoming;
  const activeMeta = tab === "past" ? meta.past : meta.upcoming;
  // Prefer the server total so counts stay truthful while paginating; fall
  // back to the loaded rows when a response carries no meta.
  const countFor = (which, rows) => {
    const total = which === "past" ? meta.past.total : meta.upcoming.total;
    return total > 0 ? total : rows.length;
  };
  const activeCount = countFor(tab, activeEvents);
  const signedInDashboardLabel = useMemo(() => {
    if (!isAuthenticated) return "";
    return t("public.events.myEvents", "My events");
  }, [isAuthenticated, t]);

  return (
    <div className="min-h-screen bg-paper text-left selection:bg-solid-strong selection:text-white">
      <NavigationBar />

      <main id="main-content" className="scroll-mt-16 lg:scroll-mt-20">
        <section className="border-b border-paper-line px-4 pb-12 pt-12 sm:px-6 sm:pb-16 sm:pt-16">
          <div className="mx-auto max-w-[1240px]">
            <p className="eyebrow">
              {t("nav.events")}
              <span className="text-ink-400" aria-hidden="true">
                /
              </span>
              <span className="text-ink-500">
                {t("public.events.eyebrowMeta", "Live sessions")}
              </span>
            </p>
            <h1 className="display-lg mt-5 max-w-[16ch]">
              {t("public.events.title", "Free live sessions")}
            </h1>
            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-500">
              {t(
                "public.events.subtitle",
                "Webinars and live Q&A sessions from Germany Assist and verified providers. Registration is free; published recordings stay on each session page.",
              )}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a href="#events-list" className="btn-primary min-h-12 px-6">
                {t("public.events.browseSessions", "Browse sessions")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              {isAuthenticated ? (
                <Link to="/dashboard/events" className="btn-secondary min-h-12 px-6">
                  {signedInDashboardLabel}
                </Link>
              ) : (
                <Link to="/signup" className="btn-secondary min-h-12 px-6">
                  {t("public.events.createAccount", "Create a free account")}
                </Link>
              )}
            </div>
          </div>
        </section>

        <section
          id="events-list"
          aria-labelledby="events-list-title"
          className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 sm:py-16"
        >
          <div className="flex flex-col gap-5 border-b border-paper-line pb-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="events-list-title"
                  className="font-sans text-2xl font-semibold leading-tight tracking-[-0.01em] text-ink-950"
                >
                  {tab === "past"
                    ? t("public.events.pastSessions", "Past sessions")
                    : t("public.events.upcoming", "Upcoming events")}
                </h2>
                <p
                  aria-live="polite"
                  className="mt-2 inline-flex items-center rounded-full border border-blue-200 bg-accent-soft px-3 py-1 font-sans text-xs font-medium text-accent dark:bg-blue-50 dark:text-blue-700"
                >
                  {tab === "past"
                    ? t("public.events.pastCount", "Recorded: {count}", {
                        count: activeCount,
                      })
                    : t("public.events.upcomingCount", "Upcoming: {count}", {
                        count: activeCount,
                      })}
                </p>
              </div>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label={t("public.events.viewFilter", "Event views")}
              >
                {TABS.map((item) => {
                  const active = tab === item.value;
                  const count = countFor(
                    item.value,
                    item.value === "past" ? past : upcoming,
                  );
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTab(item.value)}
                      className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                        active
                          ? "border-solid bg-solid text-on-solid"
                          : "border-ink-300 bg-white text-ink-700 hover:border-brand-600"
                      }`}
                    >
                      {t(item.labelKey, item.fallback)}
                      <span className="font-sans text-[12px] tabular-nums opacity-80">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full max-w-md">
                <label htmlFor="events-search" className="sr-only">
                  {t("public.events.searchLabel", "Search events")}
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                  aria-hidden="true"
                />
                <input
                  id="events-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t(
                    "public.events.searchPlaceholder",
                    "Search sessions by title or topic",
                  )}
                  className="min-h-11 w-full rounded-full border border-ink-300 bg-white pl-10 pr-4 text-[13px] text-ink-950 placeholder:text-ink-400 focus:border-ink-400 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                />
              </div>
              <button
                type="button"
                onClick={load}
                disabled={loading}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink-300 bg-white px-4 text-[13px] font-medium text-ink-700 transition-colors hover:border-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                {t("public.events.refresh", "Refresh")}
              </button>
            </div>
          </div>

          <div className="mt-6">
            {loading ? (
              <>
                <p className="sr-only" role="status" aria-live="polite">
                  {t("public.events.loading", "Loading events…")}
                </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-[320px] animate-pulse overflow-hidden rounded-2xl border border-paper-line bg-white motion-reduce:animate-none"
                    >
                      <div className="h-32 bg-ink-200" />
                      <div className="space-y-3 p-5">
                        <div className="h-5 w-3/4 rounded bg-ink-200" />
                        <div className="h-3 w-full rounded bg-ink-200" />
                        <div className="h-3 w-5/6 rounded bg-ink-200" />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : error ? (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-8"
              >
                <h2 className="text-lg font-bold text-red-800">
                  {t("public.events.loadErrorTitle", "We couldn't load events")}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-red-700">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={load}
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-ink-300 bg-white px-4 text-sm font-semibold text-red-800 transition-colors hover:border-brand-600 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  {t("common.retry")}
                </button>
              </div>
            ) : activeEvents.length === 0 ? (
              <div className="rounded-2xl border border-paper-line bg-paper-subtle p-10 text-center">
                <span
                  className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white text-ink-500"
                  aria-hidden="true"
                >
                  {tab === "past" ? (
                    <Video className="h-6 w-6" />
                  ) : (
                    <Calendar className="h-6 w-6" />
                  )}
                </span>
                <h2 className="mt-4 text-lg font-medium text-ink-950">
                  {debouncedSearch
                    ? t("public.events.noSearchResultsTitle", "No sessions match your search")
                    : tab === "past"
                      ? t("public.events.noPastTitle", "No past sessions yet")
                      : t("public.events.emptyTitle", "No upcoming events")}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-600">
                  {debouncedSearch
                    ? t(
                        "public.events.noSearchResultsBody",
                        "Try a different keyword or clear the search to see every session.",
                      )
                    : tab === "past"
                      ? t(
                          "public.events.noPastBody",
                          "Published recordings appear here after a session ends.",
                        )
                      : t(
                          "public.events.emptyBody",
                          "New free sessions are published regularly. Check back soon or browse the service catalogue in the meantime.",
                        )}
                </p>
                {debouncedSearch ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-solid px-4 text-sm font-semibold text-on-solid hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                  >
                    {t("public.events.clearSearch", "Clear search")}
                  </button>
                ) : (
                  <Link
                    to="/services"
                    className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-solid px-4 text-sm font-semibold text-on-solid hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                  >
                    {t("home.browseServices")}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            ) : tab === "past" ? (
              <ul className="grid gap-4 lg:grid-cols-2">
                {past.map((event) => (
                  <li key={event.id}>
                    <EventLibraryCard event={event} />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {upcoming.map((event) => (
                  <li key={event.id}>
                    <EventCard event={event} onRegister={setRegisterEvent} />
                  </li>
                ))}
              </ul>
            )}
            {activeMeta.page < activeMeta.totalPages && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => loadMore(tab)}
                  disabled={loadingMore[tab]}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink-300 bg-white px-5 text-[13px] font-medium text-ink-700 transition-colors hover:border-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:opacity-50"
                >
                  {loadingMore[tab]
                    ? t("public.events.loadingMore", "Loading…")
                    : t("public.events.loadMore", "Load more")}
                </button>
              </div>
            )}
          </div>
        </section>
      </main>

      <EventRegistrationModal
        event={registerEvent}
        open={Boolean(registerEvent)}
        onClose={() => setRegisterEvent(null)}
        onRegistered={load}
      />

      <FooterSection />
    </div>
  );
}
