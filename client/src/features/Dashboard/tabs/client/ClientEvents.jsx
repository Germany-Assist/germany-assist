import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Calendar,
  CalendarPlus,
  Clock,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  cancelClientRegistration,
  getClientRegistrations,
  getPublicEvents,
} from "../../../../api/providerPortalApi";
import EventCard from "../../../events/EventCard";
import EventLibraryCard from "../../../events/EventLibraryCard";
import EventRegistrationModal from "../../../events/EventRegistrationModal";
import JoinSessionButton from "../../../events/JoinSessionButton";
import { useT } from "../../../../i18n/index.jsx";
import {
  PageHeader,
  Card,
  Badge,
  Button,
  Tabs,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  useSnack,
  formatDate,
  errorText,
} from "../../../updatedDashboard/ui";
import {
  eventCalendarUrl,
  eventClosedReason,
  eventDateLabel,
  eventEndMs,
  eventHasRecording,
  eventHostName,
  eventIsPubliclyVisible,
  eventStartMs,
  eventTimeLabel,
  isLiveSoon,
} from "../../../events/eventUtils";

const TABS = [
  { value: "upcoming", key: "client.events.upcoming", fallback: "Upcoming" },
  {
    value: "registrations",
    key: "client.events.myRegistrations",
    fallback: "My registrations",
  },
  {
    value: "past",
    key: "client.events.pastSessions",
    fallback: "Past & recordings",
  },
];

const PAGE_SIZE = 12;

const EMPTY_LIST = {
  rows: [],
  meta: { page: 1, totalPages: 1, total: 0 },
  loading: false,
  loadingMore: false,
  error: "",
  loaded: false,
  query: "",
};

const secondaryLinkClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink-300 bg-white px-4 text-[13px] font-medium text-ink-700 transition-colors hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

function NextSessionCard({ event, onViewRegistration }) {
  const t = useT();
  const headingId = useId();
  const liveSoon = isLiveSoon(event);
  const host = eventHostName(event);
  return (
    <Card className="mb-4 p-4 sm:p-5">
      <section aria-labelledby={headingId} className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2
            id={headingId}
            className="text-[13px] font-semibold text-ink-700"
          >
            {t("client.events.nextSession", "Next session")}
          </h2>
          {liveSoon && (
            <Badge tone="red">{t("public.events.liveSoon", "Live soon")}</Badge>
          )}
        </div>
        <h3 className="mt-2 break-words text-[16px] font-semibold leading-snug tracking-[-0.01em] text-ink-950">
          <Link
            to={`/events/${event.id}`}
            className="hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            {event.title}
          </Link>
        </h3>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-600">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {eventDateLabel(event)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {eventTimeLabel(event)}
          </span>
          <span className="break-words">
            {t("public.events.hostedBy", "Hosted by {host}", { host })}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <JoinSessionButton event={event} confirmed />
          <Button to={`/events/${event.id}`}>
            {t("public.events.details", "Details")}
          </Button>
          <a href={eventCalendarUrl(event.id)} download className={secondaryLinkClass}>
            <CalendarPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("public.events.addToCalendar", "Add to calendar")}
          </a>
          <Button variant="secondary" onClick={onViewRegistration}>
            {t("client.events.viewRegistration", "View registration")}
          </Button>
        </div>
      </section>
    </Card>
  );
}

export default function ClientEvents() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputId = useId();
  const rawTab = searchParams.get("tab");
  const tab = TABS.some((item) => item.value === rawTab) ? rawTab : "upcoming";

  const [registrations, setRegistrations] = useState({
    rows: [],
    loading: true,
    error: "",
    loaded: false,
  });
  const [lists, setLists] = useState({
    upcoming: { ...EMPTY_LIST },
    past: { ...EMPTY_LIST },
  });
  const [searchInputs, setSearchInputs] = useState({ upcoming: "", past: "" });
  const [debouncedSearch, setDebouncedSearch] = useState({
    upcoming: "",
    past: "",
  });
  const [refreshing, setRefreshing] = useState(false);
  const [registerEvent, setRegisterEvent] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const registrationRequestRef = useRef(0);
  const listRequestRef = useRef({ upcoming: 0, past: 0 });
  const loadedKeyRef = useRef({ upcoming: null, past: null });

  const setTab = useCallback(
    (nextTab) => {
      if (!TABS.some((item) => item.value === nextTab)) return;
      const next = new URLSearchParams(searchParams);
      next.set("tab", nextTab);
      setSearchParams(next);
    },
    [searchParams, setSearchParams],
  );

  const loadRegistrations = useCallback(async () => {
    const requestId = ++registrationRequestRef.current;
    setRegistrations((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await getClientRegistrations();
      if (requestId !== registrationRequestRef.current) return;
      setRegistrations({
        rows: Array.isArray(data?.data) ? data.data : [],
        loading: false,
        error: "",
        loaded: true,
      });
    } catch (err) {
      if (requestId !== registrationRequestRef.current) return;
      setRegistrations((prev) => ({
        ...prev,
        loading: false,
        error: errorText(err, t),
        loaded: true,
      }));
    }
  }, [t]);

  const loadList = useCallback(
    async (which, { page = 1, search = "", append = false } = {}) => {
      const requestId = ++listRequestRef.current[which];
      setLists((prev) => ({
        ...prev,
        [which]: {
          ...prev[which],
          loading: !append,
          loadingMore: append,
          error: "",
          ...(append ? {} : { rows: [] }),
        },
      }));
      try {
        const params = { page, limit: PAGE_SIZE };
        if (search) params.search = search;
        if (which === "past") params.past = "true";
        const data = await getPublicEvents(params);
        if (requestId !== listRequestRef.current[which]) return;
        const rows = Array.isArray(data?.data) ? data.data : [];
        setLists((prev) => {
          const current = prev[which];
          const baseRows = append ? current.rows : [];
          const seen = new Set(baseRows.map((item) => item.id));
          const nextRows = append
            ? [...baseRows, ...rows.filter((item) => !seen.has(item.id))]
            : rows;
          const rawMeta =
            data?.meta && typeof data.meta === "object" ? data.meta : null;
          const toNumber = (value, fallback) => {
            const parsed = Number(value);
            return Number.isFinite(parsed) ? parsed : fallback;
          };
          const meta = rawMeta
            ? {
                page: toNumber(rawMeta.page, page),
                totalPages: Math.max(1, toNumber(rawMeta.totalPages, 1)),
                total: toNumber(rawMeta.total, nextRows.length),
              }
            : {
                page,
                totalPages: append ? current.meta?.totalPages || 1 : 1,
                total: append
                  ? (current.meta?.total || 0) + rows.length
                  : nextRows.length,
              };
          return {
            ...prev,
            [which]: {
              rows: nextRows,
              meta,
              loading: false,
              loadingMore: false,
              error: "",
              loaded: true,
              query: search,
            },
          };
        });
      } catch (err) {
        if (requestId !== listRequestRef.current[which]) return;
        setLists((prev) => ({
          ...prev,
          [which]: {
            ...prev[which],
            loading: false,
            loadingMore: false,
            error: errorText(err, t),
            loaded: true,
          },
        }));
      }
    },
    [t],
  );

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  useEffect(() => {
    if (tab !== "upcoming" && tab !== "past") return;
    const query = debouncedSearch[tab] || "";
    if (loadedKeyRef.current[tab] === query) return;
    loadedKeyRef.current[tab] = query;
    loadList(tab, { page: 1, search: query });
  }, [tab, debouncedSearch, loadList]);

  useEffect(() => {
    if (tab !== "upcoming" && tab !== "past") return undefined;
    const value = searchInputs[tab] || "";
    if (debouncedSearch[tab] === value) return undefined;
    const timer = setTimeout(() => {
      setDebouncedSearch((prev) => ({ ...prev, [tab]: value }));
    }, 250);
    return () => clearTimeout(timer);
  }, [tab, searchInputs, debouncedSearch]);

  const reloadData = useCallback(async () => {
    loadedKeyRef.current.upcoming = null;
    const jobs = [loadRegistrations()];
    if (tab === "upcoming" || tab === "past") {
      const query = debouncedSearch[tab] || "";
      loadedKeyRef.current[tab] = query;
      jobs.push(loadList(tab, { page: 1, search: query }));
    }
    await Promise.all(jobs);
  }, [loadRegistrations, loadList, tab, debouncedSearch]);

  const refreshCurrent = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const jobs = [loadRegistrations()];
      if (tab === "upcoming" || tab === "past") {
        const query = debouncedSearch[tab] || "";
        loadedKeyRef.current[tab] = query;
        jobs.push(loadList(tab, { page: 1, search: query }));
      }
      await Promise.all(jobs);
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, loadRegistrations, loadList, tab, debouncedSearch]);

  const confirmCancel = async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    try {
      await cancelClientRegistration(cancelTarget.id);
      setCancelTarget(null);
      showSnack(
        t(
          "client.events.cancelledToast",
          "Registration cancelled. The seat is free again.",
        ),
      );
      await reloadData();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setCancelling(false);
    }
  };

  const registrationByEventId = useMemo(() => {
    const map = new Map();
    for (const registration of registrations.rows) {
      const eventId = registration?.event?.id;
      if (!eventId) continue;
      const existing = map.get(eventId);
      if (
        !existing ||
        (existing.status !== "confirmed" &&
          registration.status === "confirmed")
      ) {
        map.set(eventId, registration);
      }
    }
    return map;
  }, [registrations.rows]);

  const nextSession = useMemo(() => {
    const now = Date.now();
    let best = null;
    for (const registration of registrations.rows) {
      if (registration?.status !== "confirmed") continue;
      const event = registration.event;
      if (!event || event.status !== "active") continue;
      const start = eventStartMs(event);
      const end = eventEndMs(event);
      if (!Number.isFinite(start)) continue;
      if (Number.isFinite(end) && end < now) continue;
      if (!best || start < best.start) best = { event, start };
    }
    return best?.event || null;
  }, [registrations.rows]);

  const countForList = (which) => {
    const state = lists[which];
    if (!state.loaded) return undefined;
    const total = Number(state.meta?.total);
    return Number.isFinite(total) ? total : state.rows.length;
  };

  const tabItems = TABS.map((item) => ({
    value: item.value,
    label: t(item.key, item.fallback),
    count:
      item.value === "upcoming"
        ? countForList("upcoming")
        : item.value === "registrations"
          ? registrations.loaded
            ? registrations.rows.length
            : undefined
          : countForList("past"),
  }));

  const renderSearchRow = (which) => {
    const isPast = which === "past";
    const labelKey = isPast
      ? "client.events.searchPastLabel"
      : "client.events.searchLabel";
    const placeholderKey = isPast
      ? "client.events.searchPastPlaceholder"
      : "client.events.searchPlaceholder";
    const label = t(
      labelKey,
      isPast ? "Search recordings" : "Search events",
    );
    return (
      <div className="mb-4">
        <label
          htmlFor={searchInputId}
          className="mb-1 block text-[12px] font-semibold text-ink-700"
        >
          {label}
        </label>
        <input
          id={searchInputId}
          type="search"
          value={searchInputs[which] || ""}
          onChange={(event) =>
            setSearchInputs((prev) => ({
              ...prev,
              [which]: event.target.value,
            }))
          }
          placeholder={t(
            placeholderKey,
            isPast
              ? "Search recordings by title or topic"
              : "Search by title or topic",
          )}
          aria-label={label}
          autoComplete="off"
          className="ga-input w-full max-w-md"
        />
      </div>
    );
  };

  const renderList = (which) => {
    const state = lists[which];
    const isPast = which === "past";
    const query = debouncedSearch[which] || "";
    const currentPage = Number(state.meta?.page) || 1;
    const totalPages = Number(state.meta?.totalPages) || 1;
    const showLoadMore = currentPage < totalPages;

    const retry = () => {
      loadedKeyRef.current[which] = query;
      loadList(which, { page: 1, search: query });
    };
    const clearSearch = () => {
      setSearchInputs((prev) => ({ ...prev, [which]: "" }));
      setDebouncedSearch((prev) => ({ ...prev, [which]: "" }));
    };
    const loadMore = () => {
      if (state.loading || state.loadingMore || !showLoadMore) return;
      loadList(which, {
        page: currentPage + 1,
        search: query,
        append: true,
      });
    };

    const errorBlock = (
      <div className="mb-4">
        <ErrorBox>{state.error}</ErrorBox>
        <Button variant="secondary" onClick={retry}>
          {t("client.events.retry", "Retry")}
        </Button>
      </div>
    );

    if (state.loading) {
      return <Loading label={t("client.events.loading", "Loading events…")} />;
    }

    if (state.error && state.rows.length === 0) {
      return errorBlock;
    }

    if (state.rows.length === 0) {
      if (query) {
        return (
          <Card>
            <EmptyState
              title={t(
                "client.events.noSearchResultsTitle",
                "No events match your search",
              )}
              text={t(
                "client.events.noSearchResultsBody",
                "Try a different keyword or clear the search to see every event.",
              )}
              action={
                <Button variant="secondary" onClick={clearSearch}>
                  {t("client.events.clearSearch", "Clear search")}
                </Button>
              }
            />
          </Card>
        );
      }
      if (isPast) {
        return (
          <Card>
            <EmptyState
              title={t(
                "client.events.pastEmptyTitle",
                "No recorded sessions yet",
              )}
              text={t(
                "client.events.pastEmptyBody",
                "Published recordings from past sessions will appear here.",
              )}
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button variant="secondary" onClick={() => setTab("upcoming")}>
                    {t("client.events.browseUpcoming", "Browse upcoming events")}
                  </Button>
                  <Link to="/events" className={secondaryLinkClass}>
                    {t("client.events.browsePublicEvents", "View public events")}
                  </Link>
                </div>
              }
            />
          </Card>
        );
      }
      return (
        <Card>
          <EmptyState
            title={t("client.events.emptyTitle", "No upcoming events")}
            text={t(
              "client.events.emptyBody",
              "New free sessions from Germany Assist and verified providers will appear here when published.",
            )}
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button variant="secondary" onClick={() => setTab("past")}>
                  {t(
                    "client.events.browsePastRecordings",
                    "Browse past recordings",
                  )}
                </Button>
                <Link to="/events" className={secondaryLinkClass}>
                  {t("client.events.browsePublicEvents", "View public events")}
                </Link>
              </div>
            }
          />
        </Card>
      );
    }

    return (
      <div>
        {state.error && errorBlock}
        {isPast ? (
          <ul className="grid gap-3">
            {state.rows.map((event) => (
              <li key={event.id} className="min-w-0">
                <EventLibraryCard event={event} />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {state.rows.map((event) => (
              <li key={event.id} className="min-w-0">
                <EventCard
                  event={event}
                  onRegister={setRegisterEvent}
                  registration={registrationByEventId.get(event.id) || null}
                  onManageRegistration={() => setTab("registrations")}
                />
              </li>
            ))}
          </ul>
        )}
        {showLoadMore && (
          <div className="mt-4 flex justify-center">
            <Button
              variant="secondary"
              loading={state.loadingMore}
              disabled={state.loadingMore}
              onClick={loadMore}
            >
              {t("client.events.loadMore", "Load more")}
            </Button>
          </div>
        )}
      </div>
    );
  };

  const renderRegistrations = () => {
    const retryRegistrations = () => {
      loadRegistrations();
    };
    const errorBlock = (
      <div className="mb-4">
        <ErrorBox>{registrations.error}</ErrorBox>
        <Button variant="secondary" onClick={retryRegistrations}>
          {t("client.events.retry", "Retry")}
        </Button>
      </div>
    );

    if (registrations.loading && registrations.rows.length === 0) {
      return <Loading label={t("client.events.loading", "Loading events…")} />;
    }
    if (registrations.error && registrations.rows.length === 0) {
      return errorBlock;
    }
    if (registrations.rows.length === 0) {
      return (
        <Card>
          <EmptyState
            title={t(
              "client.events.registrationsEmptyTitle",
              "No registrations yet",
            )}
            text={t(
              "client.events.registrationsEmptyBody",
              "Register for an upcoming session and it will appear here with your seat status.",
            )}
            action={
              <Button variant="primary" onClick={() => setTab("upcoming")}>
                {t("public.events.browseSessions", "Browse sessions")}
              </Button>
            }
          />
        </Card>
      );
    }

    return (
      <div>
        {registrations.error && errorBlock}
        <ul className="grid gap-4">
          {registrations.rows.map((registration) => {
            const event = registration.event;
            if (!event) return null;
            const eventCancelled = ["cancelled", "archived"].includes(
              event.status,
            );
            const registrationCancelled =
              registration.status === "cancelled";
            const publiclyVisible = eventIsPubliclyVisible(event);
            const showConfirmedActions =
              registration.status === "confirmed" && !eventCancelled;
            const canCancel =
              registration.status === "confirmed" &&
              event.status === "active" &&
              !eventCancelled;
            const canRegisterAgain =
              registrationCancelled &&
              event.status === "active" &&
              !eventCancelled &&
              !eventClosedReason(event);

            return (
              <li key={registration.id} className="min-w-0">
                <article className="rounded-2xl border border-paper-line bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 basis-64">
                      <div className="flex flex-wrap items-center gap-2">
                        {eventCancelled ? (
                          <Badge tone="red">
                            {t(
                              "client.events.eventCancelled",
                              "Event cancelled",
                            )}
                          </Badge>
                        ) : registrationCancelled ? (
                          <Badge tone="gray">
                            {t(
                              "client.events.registrationCancelled",
                              "Registration cancelled",
                            )}
                          </Badge>
                        ) : (
                          <Badge tone="green">
                            {t(
                              "client.events.registrationConfirmed",
                              "Confirmed",
                            )}
                          </Badge>
                        )}
                        {eventHasRecording(event) && !eventCancelled && (
                          <Badge tone="blue">
                            {t(
                              "public.events.recordingAvailable",
                              "Recording available",
                            )}
                          </Badge>
                        )}
                      </div>
                      <h3 className="mt-2 break-words text-[15px] font-semibold text-ink-950">
                        {publiclyVisible ? (
                          <Link
                            to={`/events/${event.id}`}
                            className="hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                          >
                            {event.title}
                          </Link>
                        ) : (
                          event.title
                        )}
                      </h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          {eventDateLabel(event)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          {eventTimeLabel(event)}
                        </span>
                        <span className="break-words">{eventHostName(event)}</span>
                      </div>
                      <p className="mt-2 text-[12px] text-ink-500">
                        {t(
                          "client.events.registrationDate",
                          "Registered {date}",
                          { date: formatDate(registration.createdAt) },
                        )}
                      </p>
                      {eventCancelled && (
                        <p className="mt-2 text-[12px] text-ink-600">
                          {t(
                            "client.events.eventCancelledNote",
                            "This session was cancelled. No action is needed from you.",
                          )}
                        </p>
                      )}
                      {!eventCancelled && registrationCancelled && (
                        <p className="mt-2 text-[12px] text-ink-600">
                          {t(
                            "client.events.registrationCancelledNote",
                            "Your registration was cancelled. The seat is free again.",
                          )}
                        </p>
                      )}
                      {showConfirmedActions && !isLiveSoon(event) && event.status === "active" && (
                        <p className="mt-2 text-[12px] text-ink-500">
                          {t(
                            "public.events.joinAvailableSoon",
                            "Join link available 24h before start",
                          )}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <JoinSessionButton
                        event={event}
                        confirmed={registration.status === "confirmed"}
                        showNote={false}
                      />
                      {eventHasRecording(event) && (
                        <a
                          href={event.recordingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-solid px-4 text-[13px] font-semibold text-on-solid hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                        >
                          {t(
                            "provider.eventLibrary.openRecording",
                            "Watch recording",
                          )}
                          <ExternalLink
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                      {showConfirmedActions && (
                        <a
                          href={eventCalendarUrl(event.id)}
                          download
                          className={secondaryLinkClass}
                        >
                          <CalendarPlus
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                          {t("public.events.addToCalendar", "Add to calendar")}
                        </a>
                      )}
                      {publiclyVisible && (
                        <Link
                          to={`/events/${event.id}`}
                          className={secondaryLinkClass}
                        >
                          {t("client.events.details", "Details")}
                        </Link>
                      )}
                      {canRegisterAgain && (
                        <Button
                          variant="primary"
                          onClick={() => setRegisterEvent(event)}
                        >
                          {t("client.events.registerAgain", "Register again")}
                        </Button>
                      )}
                      {canCancel && (
                        <Button
                          variant="ghost"
                          onClick={() => setCancelTarget(registration)}
                        >
                          {t(
                            "client.events.cancelRegistration",
                            "Cancel registration",
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <div className="min-w-0">
      {snack}
      <PageHeader
        title={t("home.events")}
        subtitle={t(
          "client.events.subtitle",
          "Free live sessions from Germany Assist and verified providers. Register, manage your seats and rewatch published recordings in one place.",
        )}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={refreshing}
            onClick={refreshCurrent}
          >
            {t("client.common.refresh")}
          </Button>
        }
      />

      {nextSession && (
        <NextSessionCard
          event={nextSession}
          onViewRegistration={() => setTab("registrations")}
        />
      )}

      <Tabs items={tabItems} value={tab} onChange={setTab} />

      {tab !== "registrations" && registrations.error && (
        <div className="mb-4">
          <ErrorBox>{registrations.error}</ErrorBox>
          <Button variant="secondary" onClick={loadRegistrations}>
            {t("client.events.retry", "Retry")}
          </Button>
        </div>
      )}

      {tab === "upcoming" || tab === "past" ? (
        <div>
          {renderSearchRow(tab)}
          {renderList(tab)}
        </div>
      ) : (
        renderRegistrations()
      )}

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => !cancelling && setCancelTarget(null)}
        preventClose={cancelling}
        title={t("client.events.cancelConfirmTitle", "Cancel your registration?")}
        width={440}
      >
        <p style={{ margin: 0, fontSize: "13px", lineHeight: 1.6 }}>
          {t(
            "client.events.cancelConfirmBody",
            "Cancel your seat for {title}? Your spot becomes available to someone else.",
            { title: cancelTarget?.event?.title || "" },
          )}
        </p>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "18px",
            flexWrap: "wrap",
          }}
        >
          <Button
            variant="secondary"
            disabled={cancelling}
            onClick={() => setCancelTarget(null)}
          >
            {t("client.events.keepRegistration", "Keep registration")}
          </Button>
          <Button
            variant="danger"
            loading={cancelling}
            onClick={confirmCancel}
          >
            {t("client.events.cancelRegistration", "Cancel registration")}
          </Button>
        </div>
      </Modal>

      <EventRegistrationModal
        event={registerEvent}
        open={Boolean(registerEvent)}
        onClose={() => setRegisterEvent(null)}
        onRegistered={reloadData}
      />
    </div>
  );
}
