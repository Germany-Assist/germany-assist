import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Calendar,
  Clock,
  Users,
  Video,
  RefreshCw,
  ExternalLink,
  Info,
  Radio,
  Plus,
  Pencil,
  AlertTriangle,
  Archive,
  Ban,
  CheckCircle2,
} from "lucide-react";
import {
  getMyEvents,
  createProviderEvent,
  updateProviderEvent,
  changeProviderEventStatus,
} from "../../../api/providerPortalApi";
import EventRegistrationModal from "../../events/EventRegistrationModal";
import EventFormFields from "../../events/EventFormFields";
import EventRegistrationsPanel from "../../events/EventRegistrationsPanel";
import EventComments from "../../events/EventComments";
import EventThumbnail from "../../events/EventThumbnail";
import PastSessionsPanel from "../../events/PastSessionsPanel";
import { useT } from "../../../i18n";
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
  Pagination,
  useSnack,
  formatDate,
  errorText,
  C,
} from "../ui";
import { FilterBar, StatusTabs } from "../providerControls";
import {
  eventClosedReason,
  eventHostName,
  eventTimeLabel,
  isLiveSoon,
  todayDateString,
} from "../../events/eventUtils";
import {
  emptyEventForm,
  eventToForm,
  eventToPayload,
  extractFieldErrors,
  validateEventScheduleAndCapacity,
} from "../../events/eventFormUtils";

const TABS = [
  { value: "all", labelKey: "provider.common.all" },
  { value: "active", labelKey: "provider.status.active" },
  { value: "completed", labelKey: "provider.status.completed" },
  { value: "cancelled", labelKey: "provider.status.cancelled" },
  { value: "archived", labelKey: "provider.status.archived" },
];

const VIEW_TABS = [
  { value: "events", key: "provider.events.tabEvents", fallback: "My events" },
  { value: "library", key: "provider.events.tabPast", fallback: "Past sessions" },
];

const SCOPE_FILTERS = [
  { value: "all", key: "provider.events.scopeAll", fallback: "All hosts" },
  { value: "own", key: "provider.events.scopeOwn", fallback: "My events" },
  { value: "platform", key: "provider.events.scopePlatform", fallback: "Platform" },
];

const statusKey = (status) =>
  ({
    active: "provider.status.active",
    completed: "provider.status.completed",
    cancelled: "provider.status.cancelled",
    archived: "provider.status.archived",
  })[status] || status;

const statusTone = {
  active: "green",
  completed: "blue",
  cancelled: "red",
  archived: "gray",
};

function isPastEvent(event) {
  if (!event) return false;
  if (event.status === "completed") return true;
  if (!event.eventDate) return false;
  return event.eventDate < todayDateString();
}

function recordingWarningEligible(event) {
  return (
    isPastEvent(event) &&
    !event?.recordingUrl &&
    !["cancelled", "archived"].includes(event?.status)
  );
}

function EventMetric({ label, value }) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "baseline",
        gap: "6px",
        padding: "5px 9px",
        border: `1px solid ${C.border}`,
        borderRadius: "8px",
        background: "rgb(var(--paper))",
        minWidth: 0,
      }}
    >
      <span style={{ fontSize: "12px", color: C.muted }}>{label}</span>
      <strong style={{ fontSize: "13px", color: C.text }}>{value}</strong>
    </div>
  );
}

export default function MyEvents() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get("view") === "library" ? "library" : "events";
  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
    counts: null,
  });
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState("all");
  const [scope, setScope] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const [eventErrors, setEventErrors] = useState({});
  const [eventFormError, setEventFormError] = useState("");
  const [savingEvent, setSavingEvent] = useState(false);
  const [stats, setStats] = useState({
    active: 0,
    completed: 0,
    totalRegistrations: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [registerEvent, setRegisterEvent] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(emptyEventForm);
  const [editErrors, setEditErrors] = useState({});
  const [editFormError, setEditFormError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusWorking, setStatusWorking] = useState(false);
  const loadRequestRef = useRef(0);

  const load = useCallback(
    async (targetPage = 1, status = "all", scopeValue = "all") => {
      const requestId = ++loadRequestRef.current;
      setLoading(true);
      setError("");
      try {
        const params = { page: targetPage, limit: 12 };
        if (status !== "all") params.status = status;
        if (scopeValue !== "all") params.scope = scopeValue;
        const data = await getMyEvents(params);
        if (requestId !== loadRequestRef.current) return;
        setEvents(data.data || []);
        setStats(
          data.stats || { active: 0, completed: 0, totalRegistrations: 0 },
        );
        setMeta(
          data.meta || {
            page: targetPage,
            totalPages: 1,
            total: (data.data || []).length,
            counts: null,
          },
        );
      } catch (err) {
        if (requestId !== loadRequestRef.current) return;
        setError(errorText(err, t));
      } finally {
        if (requestId === loadRequestRef.current) setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    if (view === "library") return;
    load(page, tab, scope);
  }, [load, page, tab, scope, view]);

  const filtered = events;

  const counts = meta.counts || {
    all: events.length,
    active: events.filter((event) => event.status === "active").length,
    completed: events.filter((event) => event.status === "completed").length,
    cancelled: events.filter((event) => event.status === "cancelled").length,
    archived: events.filter((event) => event.status === "archived").length,
  };

  const setView = (nextView) => {
    if (nextView === "library") setSearchParams({ view: "library" });
    else setSearchParams({});
  };

  const updateEventForm = (key, value) => {
    setEventForm((current) => ({ ...current, [key]: value }));
    setEventErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const scheduleValidation = (form) =>
    validateEventScheduleAndCapacity(form, {
      endTime: t(
        "provider.events.validation.endTime",
        "End time must be after the start time and cannot cross midnight.",
      ),
      capacity: t(
        "provider.events.validation.capacity",
        "Capacity must be a whole number between 1 and 500.",
      ),
    });

  const createEvent = async () => {
    const localErrors = scheduleValidation(eventForm);
    if (Object.keys(localErrors).length > 0) {
      setEventErrors(localErrors);
      setEventFormError("");
      return;
    }
    setSavingEvent(true);
    setEventErrors({});
    setEventFormError("");
    try {
      await createProviderEvent(eventToPayload(eventForm));
      showSnack(t("provider.events.created", "Event published successfully."));
      setCreateOpen(false);
      setEventForm(emptyEventForm());
      await load(page, tab, scope);
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      setEventErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
        setEventFormError(errorText(err, t));
      }
      showSnack(errorText(err, t), "error");
    } finally {
      setSavingEvent(false);
    }
  };

  const openCreate = () => {
    setEventForm(emptyEventForm());
    setEventErrors({});
    setEventFormError("");
    setCreateOpen(true);
  };

  const startEdit = (event) => {
    setEditTarget(event);
    setEditForm(eventToForm(event));
    setEditErrors({});
    setEditFormError("");
  };

  const updateEditForm = (key, value) => {
    setEditForm((current) => ({ ...current, [key]: value }));
    setEditErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const saveEdit = async () => {
    if (!editTarget) return;
    const localErrors = scheduleValidation(editForm);
    if (Object.keys(localErrors).length > 0) {
      setEditErrors(localErrors);
      setEditFormError("");
      return;
    }
    setSavingEdit(true);
    setEditErrors({});
    setEditFormError("");
    try {
      const payload = eventToPayload(editForm, { isEdit: true });
      // The server rejects isRecorded:false; every session is recorded.
      payload.isRecorded = true;
      await updateProviderEvent(editTarget.id, payload);
      showSnack(t("provider.events.updated", "Event updated."));
      setEditTarget(null);
      await load(page, tab, scope);
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      setEditErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
        setEditFormError(errorText(err, t));
      }
      showSnack(errorText(err, t), "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const applyStatusChange = async () => {
    if (!statusTarget) return;
    setStatusWorking(true);
    try {
      await changeProviderEventStatus(
        statusTarget.event.id,
        statusTarget.action,
      );
      showSnack(
        t("provider.events.statusUpdated", "Event status updated."),
      );
      setStatusTarget(null);
      setDetail(null);
      await load(page, tab, scope);
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setStatusWorking(false);
    }
  };

  const statusActionsFor = (event) => {
    if (!event.canManage) return [];
    if (event.status === "active") {
      return [
        {
          action: "complete",
          label: t("provider.events.markCompleted", "Mark completed"),
          variant: "secondary",
          icon: CheckCircle2,
        },
        {
          action: "cancel",
          label: t("provider.events.cancelEvent", "Cancel event"),
          variant: "danger",
          icon: Ban,
        },
      ];
    }
    // Providers can archive finished or cancelled events. Archived events are
    // read-only for providers; only admins can reactivate them.
    if (["completed", "cancelled"].includes(event.status)) {
      return [
        {
          action: "archive",
          label: t("provider.events.archiveEvent", "Archive"),
          variant: "ghost",
          icon: Archive,
        },
      ];
    }
    return [];
  };

  const statusActionLabel = (action) =>
    ({
      complete: t("provider.events.markCompleted", "Mark completed"),
      cancel: t("provider.events.cancelEvent", "Cancel event"),
      archive: t("provider.events.archiveEvent", "Archive"),
    })[action] || action;

  const statusConfirmBody = (target) => {
    if (!target) return "";
    const title = target.event?.title || "";
    if (target.action === "cancel") {
      return t(
        "provider.events.statusConfirmCancelBody",
        "Cancel {title}? It disappears from public listings and confirmed registrants are notified by email.",
        { title },
      );
    }
    if (target.action === "complete") {
      return t(
        "provider.events.statusConfirmCompleteBody",
        "Mark {title} as completed? Registration closes and you can publish the recording afterwards.",
        { title },
      );
    }
    if (target.action === "archive") {
      return t(
        "provider.events.statusConfirmArchiveBody",
        "Archive {title}? It becomes read-only.",
        { title },
      );
    }
    return t(
      "provider.events.statusConfirmBodyImmediate",
      "Update the status of {title}? This takes effect immediately.",
      { title },
    );
  };

  const ownStats = stats?.own || {
    active: stats?.active || 0,
    completed: stats?.completed || 0,
    totalRegistrations: stats?.totalRegistrations || 0,
  };
  const platformStats = stats?.platform || {
    active: 0,
    completed: 0,
    totalRegistrations: 0,
  };

  return (
    <div className="ga-page-enter">
      {snack}
      <PageHeader
        title={t("home.events")}
        subtitle={t("provider.events.subtitle")}
        actions={
          <>
            <Button icon={Plus} onClick={openCreate}>
              {t("provider.events.create", "Create event")}
            </Button>
            {view === "events" && (
              <Button
                variant="secondary"
                icon={RefreshCw}
                loading={loading}
                onClick={() => load(page, tab, scope)}
              >
                {t("provider.common.refresh")}
              </Button>
            )}
          </>
        }
      />

      <FilterBar
        label={t("provider.events.filterAria", "Filter events")}
        style={{
          background: "rgb(var(--paper))",
          border: `1px solid ${C.border}`,
          borderRadius: "12px",
          marginBottom: "12px",
        }}
      >
        <StatusTabs
          ariaLabel={t("home.events")}
          items={VIEW_TABS.map((item) => ({
            value: item.value,
            label: t(item.key, item.fallback),
          }))}
          value={view}
          onChange={setView}
        />
        {view === "events" && (
          <>
            <StatusTabs
              ariaLabel={t("provider.events.scopeLabel", "Show")}
              items={SCOPE_FILTERS.map((item) => ({
                value: item.value,
                label: t(item.key, item.fallback),
              }))}
              value={scope}
              onChange={(next) => {
                setScope(next);
                setPage(1);
              }}
            />
            <StatusTabs
              ariaLabel={t("provider.table.status", "Status")}
              items={TABS.map((item) => ({
                ...item,
                label: t(item.labelKey),
                count: counts[item.value],
              }))}
              value={tab}
              onChange={(nextTab) => {
                setTab(nextTab);
                setPage(1);
              }}
            />
          </>
        )}
      </FilterBar>

      {view === "library" ? (
        <PastSessionsPanel />
      ) : (
        <>
          <ErrorBox>{error}</ErrorBox>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "8px",
              marginBottom: "12px",
            }}
          >
            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                color: C.muted,
              }}
            >
              {t("provider.events.ownStatsTitle", "Your events")}
            </span>
            {ownStats.active > 0 && (
              <EventMetric
                label={t("provider.events.ownActive", "Your active events")}
                value={ownStats.active}
              />
            )}
            {ownStats.totalRegistrations > 0 && (
              <EventMetric
                label={t(
                  "provider.events.ownRegistrations",
                  "Registrations for your events",
                )}
                value={ownStats.totalRegistrations}
              />
            )}
            {ownStats.completed > 0 && (
              <EventMetric
                label={t("provider.events.ownCompleted", "Your completed events")}
                value={ownStats.completed}
              />
            )}
            {ownStats.active + ownStats.totalRegistrations + ownStats.completed ===
              0 && (
              <span style={{ fontSize: "12px", color: C.muted }}>
                {t("provider.events.emptyText")}
              </span>
            )}
          </div>
          {platformStats.active +
            platformStats.totalRegistrations +
            platformStats.completed >
            0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px",
                marginBottom: "12px",
              }}
            >
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: "0.04em",
                  textTransform: "uppercase",
                  color: C.muted,
                }}
              >
                {t("provider.events.platformStatsTitle", "Platform events")}
              </span>
              {platformStats.active > 0 && (
                <EventMetric
                  label={t(
                    "provider.events.platformActive",
                    "Platform active events",
                  )}
                  value={platformStats.active}
                />
              )}
              {platformStats.totalRegistrations > 0 && (
                <EventMetric
                  label={t(
                    "provider.events.platformRegistrations",
                    "Platform registrations",
                  )}
                  value={platformStats.totalRegistrations}
                />
              )}
              {platformStats.completed > 0 && (
                <EventMetric
                  label={t(
                    "provider.events.platformCompleted",
                    "Platform completed events",
                  )}
                  value={platformStats.completed}
                />
              )}
            </div>
          )}

          <div
            style={{
              display: "flex",
              gap: "8px",
              alignItems: "flex-start",
              background: "rgb(var(--ink-900) / 0.05)",
              border: `1px solid ${C.border}`,
              borderRadius: "9px",
              padding: "8px 11px",
              marginBottom: "12px",
              fontSize: "12px",
              color: C.muted,
              lineHeight: 1.5,
            }}
          >
            <Info
              size={14}
              color={C.blue}
              style={{ flexShrink: 0, marginTop: "1px" }}
              aria-hidden="true"
            />
            {t("provider.events.info")}
          </div>

          {error ? null : loading ? (
            <Loading label={t("provider.events.loading")} />
          ) : filtered.length === 0 ? (
            <Card>
              <EmptyState
                title={t("provider.events.emptyTitle")}
                text={t("provider.events.emptyText")}
                action={
                  <Button icon={Plus} onClick={openCreate}>
                    {t("provider.events.create", "Create event")}
                  </Button>
                }
              />
            </Card>
          ) : (
            <>
              <div
                className="ga-grid-2"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "12px",
                }}
              >
                {filtered.map((event) => {
                  const live = isLiveSoon(event);
                  const closedReason = eventClosedReason(event);
                  return (
                    <Card key={event.id} style={{ overflow: "hidden" }}>
                      <div style={{ position: "relative" }}>
                        <EventThumbnail
                          event={event}
                          height={64}
                          iconSize={18}
                          style={{ borderBottom: `1px solid ${C.border}` }}
                        />
                        <div
                          style={{
                            position: "absolute",
                            top: "9px",
                            left: "9px",
                            display: "flex",
                            gap: "5px",
                            flexWrap: "wrap",
                          }}
                        >
                          <Badge tone={statusTone[event.status] || "gray"}>
                            {t(statusKey(event.status))}
                          </Badge>
                          <Badge tone="sky">
                            {t("provider.events.freeBadge")}
                          </Badge>
                          <Badge tone={event.canManage ? "green" : "gray"}>
                            {event.canManage
                              ? t("provider.events.ownedBadge", "Your event")
                              : t(
                                  "provider.events.platformBadge",
                                  "Platform",
                                )}
                          </Badge>
                        </div>
                        {event.status === "active" && (
                          <div
                            style={{
                              position: "absolute",
                              top: "9px",
                              right: "9px",
                            }}
                          >
                            <Badge tone={live ? "red" : "blue"}>
                              {live ? (
                                <>
                                  <Radio size={9} />{" "}
                                  {t("provider.events.liveSoon")}
                                </>
                              ) : (
                                t("provider.events.upcomingBadge", "Upcoming")
                              )}
                            </Badge>
                          </div>
                        )}
                      </div>
                      <div style={{ padding: "11px 13px" }}>
                        <div
                          style={{
                            fontSize: "14px",
                            fontWeight: 600,
                            color: C.text,
                          }}
                        >
                          {event.title}
                        </div>
                        <div
                          style={{
                            fontSize: "12px",
                            color: C.muted,
                            marginTop: "4px",
                            lineHeight: 1.5,
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}
                        >
                          {event.description}
                        </div>
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "10px",
                            marginTop: "9px",
                            fontSize: "12px",
                            color: C.muted,
                          }}
                        >
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Calendar size={12} aria-hidden="true" />{" "}
                            {formatDate(event.eventDate)}
                          </span>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Clock size={12} aria-hidden="true" />{" "}
                            {eventTimeLabel(event)}
                          </span>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Users size={12} aria-hidden="true" />{" "}
                            {event.registeredCount}/{event.capacity}
                          </span>
                        </div>
                        <div
                          style={{
                            marginTop: "4px",
                            fontSize: "12px",
                            color: C.muted,
                          }}
                        >
                          {t("provider.events.host")}:{" "}
                          {eventHostName(event)}
                        </div>
                        {recordingWarningEligible(event) && (
                          <div
                            style={{
                              display: "flex",
                              gap: "6px",
                              alignItems: "flex-start",
                              marginTop: "9px",
                              background: "rgb(var(--c-amber-600) / 0.07)",
                              border:
                                "1px solid rgb(var(--c-amber-600) / 0.18)",
                              borderRadius: "8px",
                              padding: "7px 9px",
                              fontSize: "12px",
                              color: C.warn,
                              lineHeight: 1.5,
                            }}
                          >
                            <AlertTriangle
                              size={12}
                              style={{ flexShrink: 0, marginTop: "1px" }}
                              aria-hidden="true"
                            />
                            {t(
                              "provider.events.recordingRequired",
                              "Recording is required for every session",
                            )}
                          </div>
                        )}
                        <div
                          style={{
                            display: "flex",
                            gap: "6px",
                            marginTop: "12px",
                            flexWrap: "wrap",
                          }}
                        >
                          <Button
                            variant="secondary"
                            onClick={() => setDetail(event)}
                            style={{ padding: "5px 10px", fontSize: "12px" }}
                          >
                            {t("provider.common.details")}
                          </Button>
                          {event.canManage &&
                            !["cancelled", "archived"].includes(
                              event.status,
                            ) && (
                              <Button
                                variant="secondary"
                                icon={Pencil}
                                onClick={() => startEdit(event)}
                                style={{ padding: "5px 10px", fontSize: "12px" }}
                              >
                                {t("provider.events.edit", "Edit")}
                              </Button>
                            )}
                          {!event.canManage && (
                            <Button
                              variant="ghost"
                              icon={ExternalLink}
                              onClick={() => setRegisterEvent(event)}
                              disabled={Boolean(closedReason)}
                              style={{ padding: "5px 10px", fontSize: "12px" }}
                            >
                              {closedReason
                                ? closedReason === "full"
                                  ? t("provider.events.soldOut", "Sold out")
                                  : t("provider.events.closed")
                                : t(
                                    "provider.events.registerEvent",
                                    "Register for this event",
                                  )}
                            </Button>
                          )}
                          {statusActionsFor(event).map((item) => {
                            const Icon = item.icon;
                            return (
                              <Button
                                key={item.action}
                                variant={item.variant}
                                icon={Icon}
                                onClick={() =>
                                  setStatusTarget({
                                    event,
                                    action: item.action,
                                  })
                                }
                                style={{ padding: "5px 10px", fontSize: "12px" }}
                              >
                                {item.label}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
              <Pagination
                page={meta.page || page}
                pages={meta.totalPages || 1}
                loading={loading}
                onPrevious={() =>
                  setPage(Math.max((meta.page || page) - 1, 1))
                }
                onNext={() => setPage((meta.page || page) + 1)}
                style={{
                  marginTop: "12px",
                  border: `1px solid ${C.border}`,
                  borderRadius: "9px",
                  background: "rgb(var(--paper))",
                }}
              />
            </>
          )}
        </>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.title}
        subtitle={`${formatDate(detail?.eventDate)} · ${eventTimeLabel(detail)}`}
        width={640}
      >
        {detail && (
          <div>
            <div style={{ display: "flex", gap: "6px", marginBottom: "10px", flexWrap: "wrap" }}>
              <Badge tone={statusTone[detail.status] || "gray"}>
                {t(statusKey(detail.status))}
              </Badge>
              <Badge tone="sky">{t("provider.events.freeBadge")}</Badge>
              <Badge tone={detail.canManage ? "green" : "gray"}>
                {detail.canManage
                  ? t("provider.events.ownedBadge", "Your event")
                  : t("provider.events.platformBadge", "Platform")}
              </Badge>
              {detail.recordingUrl ? (
                <Badge tone="green">
                  {t("provider.events.recordingAvailableBadge", "Recording available")}
                </Badge>
              ) : recordingWarningEligible(detail) ? (
                <Badge tone="warn">
                  {t(
                    "provider.eventLibrary.recordingPendingBadge",
                    "Recording pending",
                  )}
                </Badge>
              ) : null}
            </div>
            <p
              style={{
                fontSize: "12.5px",
                color: C.muted,
                lineHeight: 1.6,
                margin: "0 0 12px",
              }}
            >
              {detail.description}
            </p>
            <div style={{ display: "grid", gap: "7px", fontSize: "12px" }}>
              <SummaryRow
                label={t("provider.events.host")}
                value={eventHostName(detail)}
              />
              <SummaryRow
                label={t("provider.events.deadline")}
                value={formatDate(detail.registrationDeadline)}
              />
              <SummaryRow
                label={t("provider.events.capacity")}
                value={t("provider.events.registeredOf", {
                  registered: detail.registeredCount,
                  capacity: detail.capacity,
                })}
              />
              {detail.notes && (
                <SummaryRow
                  label={t("provider.events.notes")}
                  value={detail.notes}
                />
              )}
            </div>
            <div
              style={{
                display: "flex",
                gap: "6px",
                flexWrap: "wrap",
                marginTop: "10px",
              }}
            >
              {detail.canManage && detail.eventLink && (
                <a
                  href={detail.eventLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ga-btn ga-btn-secondary"
                >
                  <ExternalLink size={14} aria-hidden="true" />
                  {t("provider.events.openJoinLink", "Open join link")}
                </a>
              )}
              {detail.recordingUrl && (
                <a
                  href={detail.recordingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ga-btn ga-btn-secondary"
                >
                  <ExternalLink size={14} aria-hidden="true" />
                  {t("provider.events.openRecording", "Open recording")}
                </a>
              )}
              {(detail.status === "active" || detail.recordingUrl) && (
                <a
                  href={`/events/${detail.id}`}
                  className="ga-btn ga-btn-ghost"
                >
                  {t("provider.events.viewPublicPage", "View public page")}
                </a>
              )}
            </div>
            {recordingWarningEligible(detail) && (
              <div
                style={{
                  display: "flex",
                  gap: "6px",
                  alignItems: "flex-start",
                  marginTop: "10px",
                  background: "rgb(var(--c-amber-600) / 0.07)",
                  border: "1px solid rgb(var(--c-amber-600) / 0.18)",
                  borderRadius: "8px",
                  padding: "8px 10px",
                  fontSize: "12px",
                  color: C.warn,
                  lineHeight: 1.5,
                }}
              >
                <AlertTriangle
                  size={13}
                  style={{ flexShrink: 0, marginTop: "1px" }}
                  aria-hidden="true"
                />
                {t(
                  "provider.events.recordingRequired",
                  "Recording is required for every session",
                )}
              </div>
            )}

            {detail.canManage && (
              <EventRegistrationsPanel
                scope="provider"
                eventId={detail.id}
                namespace="provider"
                onChanged={() => load(page, tab, scope)}
              />
            )}

            {(detail.status === "active" || detail.recordingUrl) && (
              <div
                style={{
                  marginTop: "18px",
                  borderTop: `1px solid ${C.border}`,
                  paddingTop: "14px",
                }}
              >
                <EventComments
                  eventId={detail.id}
                  canModerate={Boolean(detail.canManage)}
                />
              </div>
            )}

            <div
              style={{
                display: "flex",
                gap: "6px",
                flexWrap: "wrap",
                marginTop: "16px",
                justifyContent: "flex-end",
              }}
            >
              {detail.canManage &&
                !["cancelled", "archived"].includes(detail.status) && (
                  <Button
                    variant="secondary"
                    icon={Pencil}
                    onClick={() => {
                      startEdit(detail);
                      setDetail(null);
                    }}
                  >
                    {t("provider.events.edit", "Edit")}
                  </Button>
                )}
              {statusActionsFor(detail).map((item) => {
                const Icon = item.icon;
                return (
                  <Button
                    key={item.action}
                    variant={item.variant}
                    icon={Icon}
                    onClick={() =>
                      setStatusTarget({ event: detail, action: item.action })
                    }
                  >
                    {item.label}
                  </Button>
                );
              })}
              {!detail.canManage && (
                <Button
                  variant="primary"
                  icon={ExternalLink}
                  onClick={() => {
                    setRegisterEvent(detail);
                    setDetail(null);
                  }}
                  disabled={Boolean(eventClosedReason(detail))}
                >
                  {eventClosedReason(detail)
                    ? eventClosedReason(detail) === "full"
                      ? t("provider.events.soldOut", "Sold out")
                      : t("provider.events.registrationClosed")
                    : t("provider.events.registerEvent")}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        preventClose={savingEvent}
        title={t("provider.events.create", "Create event")}
        subtitle={t(
          "provider.events.createSubtitle",
          "Publish a free live session. Attendees register through Germany Assist.",
        )}
        width={640}
      >
        {eventFormError && <ErrorBox>{eventFormError}</ErrorBox>}
        <EventFormFields
          form={eventForm}
          onChange={updateEventForm}
          variant="provider"
          mode="create"
          errors={eventErrors}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "16px",
            flexWrap: "wrap",
          }}
        >
          <Button variant="secondary" onClick={() => setCreateOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button loading={savingEvent} onClick={createEvent}>
            {t("provider.events.publish", "Publish event")}
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        preventClose={savingEdit}
        title={t("provider.events.editTitle", "Edit event")}
        subtitle={t(
          "provider.events.editSubtitle",
          "Update the session details and publish the recording once it is ready.",
        )}
        width={640}
      >
        {editFormError && <ErrorBox>{editFormError}</ErrorBox>}
        <EventFormFields
          form={editForm}
          onChange={updateEditForm}
          variant="provider"
          mode="edit"
          errors={editErrors}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "16px",
            flexWrap: "wrap",
          }}
        >
          <Button variant="secondary" onClick={() => setEditTarget(null)}>
            {t("common.cancel")}
          </Button>
          <Button loading={savingEdit} onClick={saveEdit}>
            {t("common.save", "Save")}
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(statusTarget)}
        onClose={() => !statusWorking && setStatusTarget(null)}
        preventClose={statusWorking}
        title={t("provider.events.statusConfirmTitle", {
          action: statusTarget ? statusActionLabel(statusTarget.action) : "",
        })}
        width={440}
      >
        <p
          style={{
            margin: 0,
            fontSize: "12.5px",
            lineHeight: 1.6,
            color: C.muted,
          }}
        >
          {statusConfirmBody(statusTarget)}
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
            disabled={statusWorking}
            onClick={() => setStatusTarget(null)}
          >
            {t("common.cancel")}
          </Button>
          <Button loading={statusWorking} onClick={applyStatusChange}>
            {t("provider.events.statusConfirmAction", "Confirm")}
          </Button>
        </div>
      </Modal>

      <EventRegistrationModal
        event={registerEvent}
        open={Boolean(registerEvent)}
        onClose={() => setRegisterEvent(null)}
        onRegistered={() => load(page, tab, scope)}
      />
    </div>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div
      style={{ display: "flex", gap: "12px", justifyContent: "space-between" }}
    >
      <span style={{ color: C.muted, flexShrink: 0 }}>{label}</span>
      <span
        style={{ fontWeight: 600, textAlign: "right", wordBreak: "break-word" }}
      >
        {value || "—"}
      </span>
    </div>
  );
}
