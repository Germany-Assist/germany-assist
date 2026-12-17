import React, { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Search, Video } from "lucide-react";
import { getMyEvents } from "../../api/providerPortalApi";
import { useT } from "../../i18n";
import {
  Card,
  Button,
  EmptyState,
  ErrorBox,
  Pagination,
  errorText,
} from "../updatedDashboard/ui";
import EventLibraryCard from "./EventLibraryCard";

const RECORDED_FILTERS = [
  { value: "all", key: "provider.eventLibrary.filterAll", fallback: "All recordings" },
  { value: "true", key: "provider.eventLibrary.filterRecorded", fallback: "Recorded" },
  { value: "false", key: "provider.eventLibrary.filterPending", fallback: "Pending" },
];

const SCOPE_FILTERS = [
  { value: "all", key: "provider.eventLibrary.scopeAll", fallback: "All hosts" },
  { value: "own", key: "provider.eventLibrary.scopeOwn", fallback: "Your events" },
  { value: "platform", key: "provider.eventLibrary.scopePlatform", fallback: "Platform" },
];

export default function PastSessionsPanel() {
  const t = useT();
  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [recorded, setRecorded] = useState("all");
  const [scope, setScope] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loadRequestRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(
    async (targetPage = 1) => {
      const requestId = ++loadRequestRef.current;
      setLoading(true);
      setError("");
      try {
        const params = {
          past: "true",
          page: targetPage,
          limit: 12,
          includeStats: "false",
        };
        if (debouncedSearch) params.search = debouncedSearch;
        if (recorded !== "all") params.recorded = recorded;
        if (scope !== "all") params.scope = scope;
        const data = await getMyEvents(params);
        if (requestId !== loadRequestRef.current) return;
        setEvents(Array.isArray(data?.data) ? data.data : []);
        setMeta(
          data?.meta || {
            page: targetPage,
            totalPages: 1,
            total: Array.isArray(data?.data) ? data.data.length : 0,
          },
        );
      } catch (err) {
        if (requestId !== loadRequestRef.current) return;
        setEvents([]);
        setError(errorText(err, t));
      } finally {
        if (requestId === loadRequestRef.current) setLoading(false);
      }
    },
    [debouncedSearch, recorded, scope, t],
  );

  useEffect(() => {
    load(page);
  }, [load, page]);

  const resetToFirstPage = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const hasFilters =
    Boolean(search.trim()) || recorded !== "all" || scope !== "all";
  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setRecorded("all");
    setScope("all");
    setPage(1);
  };

  return (
    <section
      aria-labelledby="past-sessions-heading"
      className="min-w-0 max-w-full"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="past-sessions-heading"
            className="text-[17px] font-semibold text-ink-950"
          >
            {t("provider.eventLibrary.title", "Past sessions")}
          </h2>
          <p className="mt-1 text-[13px] text-ink-500">
            {t(
              "provider.eventLibrary.subtitle",
              "Past sessions from Germany Assist and your practice. Published recordings stay here.",
            )}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            {t("provider.eventLibrary.totalCount", "Sessions: {count}", {
              count: meta.total || 0,
            })}
          </p>
        </div>
        <Button
          variant="secondary"
          icon={RefreshCw}
          loading={loading}
          onClick={() => load(page)}
        >
          {t("provider.common.refresh")}
        </Button>
      </div>

      <div className="mb-4 flex min-w-0 flex-col gap-3 rounded-2xl border border-paper-line bg-white p-4">
        <div className="flex min-w-0 flex-col gap-1">
          <label
            htmlFor="past-sessions-search"
            className="text-xs font-semibold text-ink-600"
          >
            {t("provider.eventLibrary.searchLabel", "Search past sessions")}
          </label>
          <div className="relative w-full min-w-0 sm:max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <input
              id="past-sessions-search"
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder={t(
                "provider.eventLibrary.searchPlaceholder",
                "Search by title or topic",
              )}
              className="min-h-11 w-full rounded-full border border-ink-300 bg-white pl-10 pr-4 text-[13px] text-ink-950 placeholder:text-ink-400 focus:border-brand-700 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-6">
          <div>
            <p className="mb-2 text-xs font-semibold text-ink-600">
              {t("provider.eventLibrary.filterStatusLabel", "Recording status")}
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("provider.eventLibrary.filterStatusLabel", "Recording status")}>
              {RECORDED_FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={recorded === item.value}
                  onClick={() => resetToFirstPage(setRecorded)(item.value)}
                  className={`inline-flex min-h-11 items-center rounded-full border px-3.5 text-[12px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                    recorded === item.value
                      ? "border-solid bg-solid text-on-solid"
                      : "border-ink-300 bg-white text-ink-700 hover:border-brand-600"
                  }`}
                >
                  {t(item.key, item.fallback)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-ink-600">
              {t("provider.eventLibrary.filterHostLabel", "Host")}
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("provider.eventLibrary.filterHostLabel", "Host")}>
              {SCOPE_FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={scope === item.value}
                  onClick={() => resetToFirstPage(setScope)(item.value)}
                  className={`inline-flex min-h-11 items-center rounded-full border px-3.5 text-[12px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                    scope === item.value
                      ? "border-solid bg-solid text-on-solid"
                      : "border-ink-300 bg-white text-ink-700 hover:border-brand-600"
                  }`}
                >
                  {t(item.key, item.fallback)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {error ? (
        <div role="alert">
          <ErrorBox>{error}</ErrorBox>
        </div>
      ) : loading ? (
        <div className="grid gap-3" role="status" aria-live="polite">
          <span className="sr-only">
            {t("provider.eventLibrary.loading", "Loading past sessions…")}
          </span>
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-36 animate-pulse rounded-2xl border border-paper-line bg-white motion-reduce:animate-none"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <Card>
          <EmptyState
            icon={Video}
            title={
              hasFilters
                ? t("provider.eventLibrary.noMatchTitle", "No sessions match these filters")
                : t("provider.eventLibrary.emptyTitle")
            }
            text={
              hasFilters
                ? t(
                    "provider.eventLibrary.noMatchText",
                    "Try a different keyword or clear the filters to see all past sessions.",
                  )
                : t("provider.eventLibrary.emptyText")
            }
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={clearFilters}>
                  {t("provider.eventLibrary.clearFilters", "Clear filters")}
                </Button>
              ) : null
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-3">
            {events.map((event) => (
              <EventLibraryCard key={event.id} event={event} />
            ))}
          </div>
          <Pagination
            page={meta.page || page}
            pages={meta.totalPages || 1}
            loading={loading}
            onPrevious={() => setPage(Math.max((meta.page || page) - 1, 1))}
            onNext={() => setPage((meta.page || page) + 1)}
            style={{
              marginTop: "12px",
              border: "1px solid rgb(var(--paper-line))",
              borderRadius: "12px",
              background: "rgb(var(--white))",
            }}
          />
        </>
      )}
    </section>
  );
}
