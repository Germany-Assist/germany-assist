import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Archive,
  Ban,
  BookOpen,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Download,
  ExternalLink,
  Pencil,
  RefreshCw,
  Search,
  Send,
  Users,
} from "lucide-react";
import {
  getAdminEvents,
  createAdminEvent,
  updateAdminEvent,
  changeAdminEventStatus,
  exportAllEventRegistrations,
  sendAdminRecordingReminder,
} from "../../../../api/providerPortalApi";
import EventDetailModal from "../../../events/EventDetailModal";
import EventFormFields from "../../../events/EventFormFields";
import EventRegistrationsPanel from "../../../events/EventRegistrationsPanel";
import EventComments from "../../../events/EventComments";
import EventThumbnail from "../../../events/EventThumbnail";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Tabs,
  StatCard,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  Pagination,
  formatDate,
  useMediaQuery,
  useSnack,
  errorText,
  C,
  TYPE_SCALE,
} from "../../../updatedDashboard/ui";
import { useT } from "../../../../i18n";
import {
  PLATFORM_HOST_NAME,
  eventFillPercent,
  eventHostName,
  eventIsPubliclyVisible,
  eventLifecycle,
  eventTimeLabel,
} from "../../../events/eventUtils";
import {
  emptyEventForm,
  eventToForm,
  eventToPayload,
  extractFieldErrors,
  validateEventForm,
} from "../../../events/eventFormUtils";

const TABS = [
  { value: "all", labelKey: "admin.status.all" },
  { value: "active", labelKey: "admin.status.active" },
  { value: "completed", labelKey: "admin.status.completed" },
  { value: "cancelled", labelKey: "admin.status.cancelled" },
  { value: "archived", labelKey: "admin.status.archived" },
];

const STATUS_TONES = {
  active: "green",
  completed: "blue",
  cancelled: "red",
  archived: "gray",
};

const HOST_OPTIONS = [
  { value: "all", labelKey: "admin.events.filters.allHosts" },
  { value: "platform", labelKey: "admin.events.filters.platform" },
  { value: "provider", labelKey: "admin.events.filters.providers" },
];

const QUICK_SEGMENTS = [
  { key: "needsAttention", labelKey: "admin.events.filters.needsAttention" },
  {
    key: "recordingsPending",
    labelKey: "admin.events.filters.recordingsPending",
  },
  { key: "upcoming", labelKey: "admin.events.filters.upcoming" },
  { key: "past", labelKey: "admin.events.filters.past" },
];

const FILTER_LABEL_STYLE = {
  display: "block",
  fontSize: `${TYPE_SCALE.meta}px`,
  fontWeight: 600,
  color: C.muted,
  lineHeight: 1.4,
};

function statusText(t, status) {
  switch (status) {
    case "active":
      return t("admin.status.active");
    case "completed":
      return t("admin.status.completed");
    case "cancelled":
      return t("admin.status.cancelled");
    case "archived":
      return t("admin.status.archived");
    default:
      return status || "";
  }
}

const LIFECYCLE_FALLBACK_KEYS = {
  liveSoon: "admin.events.lifecycle.liveSoon",
  upcoming: "admin.events.lifecycle.upcoming",
  registrationClosed: "admin.events.lifecycle.registrationClosed",
  endedNeedsCompletion: "admin.events.lifecycle.endedNeedsCompletion",
  cancelled: "admin.status.cancelled",
  archived: "admin.status.archived",
};

function lifecycleLabel(t, event) {
  const lifecycle = event ? eventLifecycle(event) : null;
  let fallbackKey = LIFECYCLE_FALLBACK_KEYS[lifecycle?.state];
  if (lifecycle?.state === "completed") {
    fallbackKey = lifecycle.needsRecording
      ? "admin.events.recordingPendingBadge"
      : "admin.events.recordingAvailableBadge";
  }
  const fallback = fallbackKey
    ? t(fallbackKey)
    : statusText(t, event?.status);
  if (lifecycle?.labelKey) return t(lifecycle.labelKey, fallback);
  return fallback;
}

function lifecycleTone(event) {
  const lifecycle = event ? eventLifecycle(event) : null;
  return lifecycle?.tone || STATUS_TONES[event?.status] || "gray";
}

function isPlatformHosted(event) {
  return eventHostName(event) === PLATFORM_HOST_NAME;
}

function ownershipLabel(t, event) {
  return isPlatformHosted(event)
    ? t("admin.events.ownership.platform")
    : t("admin.events.ownership.provider");
}

function isEditableStatus(status) {
  return !["cancelled", "archived"].includes(status);
}

function detailBadges(event, t) {
  const lifecycle = eventLifecycle(event);
  const badges = [
    <Badge
      key="lifecycle"
      tone={lifecycle?.tone || STATUS_TONES[event.status] || "gray"}
    >
      {lifecycleLabel(t, event)}
    </Badge>,
    <Badge key="host" tone={isPlatformHosted(event) ? "gray" : "blue"}>
      {ownershipLabel(t, event)}
    </Badge>,
  ];
  // Completed lifecycle badges already name the recording state, so only add a
  // separate recording badge when the lifecycle label does not carry it.
  if (lifecycle?.state !== "completed") {
    if (event.recordingUrl) {
      badges.push(
        <Badge key="recording" tone="green">
          {t("admin.events.recordingAvailableBadge")}
        </Badge>,
      );
    } else if (event.status === "completed") {
      badges.push(
        <Badge key="recording" tone="warn">
          {t("admin.events.recordingPendingBadge")}
        </Badge>,
      );
    }
  }
  return badges;
}

export default function AdminEvents() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
    counts: null,
  });
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [tab, setTab] = useState("all");
  const [host, setHost] = useState("all");
  const [when, setWhen] = useState("");
  const [needsAttention, setNeedsAttention] = useState(false);
  const [recordingsPending, setRecordingsPending] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [stats, setStats] = useState({
    active: 0,
    completed: 0,
    totalRegistrations: 0,
    needsAttention: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyEventForm);
  const [formErrors, setFormErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState(null);
  const [detailRegistrationCount, setDetailRegistrationCount] = useState(null);
  const [detailCommentCount, setDetailCommentCount] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [working, setWorking] = useState(false);
  const [exportingAll, setExportingAll] = useState(false);
  const [reminderWorkingId, setReminderWorkingId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setDetailRegistrationCount(null);
    setDetailCommentCount(null);
  }, [detail?.id]);

  const load = useCallback(
    async (targetPage = 1) => {
      setLoading(true);
      setError("");
      try {
        const params = { page: targetPage, limit: 20 };
        if (tab !== "all") params.status = tab;
        if (debouncedSearch) params.search = debouncedSearch;
        if (host !== "all") params.host = host;
        if (when) params.when = when;
        if (needsAttention) params.needsAttention = true;
        if (recordingsPending) params.recordingsPending = true;
        const data = await getAdminEvents(params);
        const rows = data.data || [];
        setEvents(rows);
        setStats(
          data.stats || {
            active: 0,
            completed: 0,
            totalRegistrations: 0,
            needsAttention: 0,
          },
        );
        setMeta(
          data.meta || {
            page: targetPage,
            limit: 20,
            total: rows.length,
            totalPages: 1,
            counts: null,
          },
        );
        setDetail((current) => {
          if (!current) return null;
          return (
            rows.find((row) => String(row.id) === String(current.id)) ||
            current
          );
        });
      } catch (err) {
        setEvents([]);
        setError(errorText(err, t));
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, host, needsAttention, recordingsPending, tab, t, when],
  );

  useEffect(() => {
    load(page);
  }, [load, page, reloadToken]);

  const counts = meta.counts || {
    all: meta.total || 0,
    active: 0,
    completed: 0,
    cancelled: 0,
    archived: 0,
  };

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFormErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyEventForm());
    setFormErrors({});
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (event) => {
    setEditing(event);
    setForm(eventToForm(event));
    setFormErrors({});
    setFormError("");
    setFormOpen(true);
  };

  const save = async () => {
    const errors = validateEventForm(
      form,
      editing ? "edit" : "create",
      t,
      { isAdmin: true },
    );
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setFormError("");
      return;
    }
    setSaving(true);
    setFormErrors({});
    setFormError("");
    try {
      const payload = eventToPayload(form, { isEdit: Boolean(editing) });
      if (editing) {
        await updateAdminEvent(editing.id, payload);
        showSnack(t("admin.events.updated"));
        setFormOpen(false);
        await load(page);
        return;
      }
      await createAdminEvent(payload);
      showSnack(t("admin.events.published"));
      setFormOpen(false);
      const hasActiveFilters =
        tab !== "all" ||
        host !== "all" ||
        Boolean(when) ||
        needsAttention ||
        Boolean(search.trim()) ||
        Boolean(debouncedSearch);
      if (hasActiveFilters) {
        setTab("all");
        setHost("all");
        setWhen("");
        setNeedsAttention(false);
        setSearch("");
        setDebouncedSearch("");
        setPage(1);
        setReloadToken((token) => token + 1);
      } else {
        await load(page);
      }
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors(fieldErrors);
      } else {
        setFormError(errorText(err, t));
      }
      showSnack(errorText(err, t), "error");
    } finally {
      setSaving(false);
    }
  };

  const statusActionLabel = (action) =>
    ({
      cancel: t("admin.events.cancelEvent"),
      archive: t("admin.events.archive"),
      complete: t("admin.events.markCompleted"),
      activate: t("admin.events.reactivate"),
    })[action] || action;

  const statusConfirmBody = (target) => {
    if (!target) return "";
    const title = target.event?.title || "";
    if (target.action === "cancel") {
      return t(
        "admin.events.statusConfirmCancelBody",
        "Cancel {title}? It disappears from public listings and confirmed registrants are notified by email.",
        { title },
      );
    }
    if (target.action === "archive") {
      return t(
        "admin.events.statusConfirmArchiveBody",
        "Archive {title}? It becomes read-only.",
        { title },
      );
    }
    if (target.action === "complete") {
      return t(
        "admin.events.statusConfirmCompleteBody",
        "Mark {title} as completed? Registration closes and you can publish the recording afterwards.",
        { title },
      );
    }
    return t(
      "admin.events.statusConfirmActivateBody",
      "Reactivate {title}? It becomes active and visible publicly if it is upcoming.",
      { title },
    );
  };

  const changeStatus = async () => {
    if (!statusTarget) return;
    const { event, action } = statusTarget;
    setWorking(true);
    try {
      const updated = await changeAdminEventStatus(event.id, action);
      setEvents((rows) =>
        rows.map((row) => (row.id === event.id ? updated : row)),
      );
      setStatusTarget(null);
      const markedMessages = {
        cancel: t("admin.events.markedCancelled"),
        archive: t("admin.events.markedArchived"),
        complete: t("admin.events.markedCompleted"),
        activate: t("admin.events.markedActive"),
      };
      showSnack(markedMessages[action] || t("admin.events.markedActive"));
      await load(page);
    } catch (err) {
      setStatusTarget(null);
      showSnack(errorText(err, t), "error");
    } finally {
      setWorking(false);
    }
  };

  const askStatus = (event, action) => {
    setDetail(null);
    setStatusTarget({ event, action });
  };

  // Bulk export of every registration across all events (ADR-DESIGN-EVENTS-02
  // D7.3) as a single CSV download.
  const exportAll = async () => {
    if (exportingAll) return;
    setExportingAll(true);
    try {
      const csv = await exportAllEventRegistrations();
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "event-registrations-all.csv";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      showSnack(
        t("admin.events.exportedAll", "All registrations exported as CSV."),
      );
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setExportingAll(false);
    }
  };

  const toggleSegment = (segment) => {
    if (segment === "needsAttention" || segment === "recordingsPending") {
      const isAttention = segment === "needsAttention";
      const next = isAttention ? !needsAttention : !recordingsPending;
      if (isAttention) setNeedsAttention(next);
      else setRecordingsPending(next);
      if (next) {
        setWhen("");
        if (isAttention) setRecordingsPending(false);
        else setNeedsAttention(false);
      }
    } else {
      const next = when === segment ? "" : segment;
      setWhen(next);
      if (next) {
        setNeedsAttention(false);
        setRecordingsPending(false);
      }
    }
    setTab("all");
    setPage(1);
  };

  // Manual "Send reminder" (ADR-ENG-EVENTS-RECORDING-01 D4.2): triggers the
  // creator reminder email for one event immediately.
  const sendReminder = async (event) => {
    setReminderWorkingId(event.id);
    try {
      await sendAdminRecordingReminder(event.id);
      showSnack(t("admin.events.recordingReminderSent"));
      // A manual reminder can exhaust the cadence and change the sidebar
      // recordings-pending badge — ask the shell to refetch it.
      window.dispatchEvent(new Event("ga:recordings-updated"));
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setReminderWorkingId(null);
    }
  };

  const editFromDetail = () => {
    if (!detail) return;
    const target = detail;
    setDetail(null);
    openEdit(target);
  };

  const commentsEligible = Boolean(
    detail &&
      (detail.status === "active" ||
        (detail.status === "completed" && detail.recordingUrl)),
  );
  const statusConfirmVariant =
    statusTarget?.action === "cancel"
      ? "danger"
      : ["archive", "activate"].includes(statusTarget?.action)
        ? "secondary"
        : "primary";

  const detailFooter = detail ? (
    <div
      style={{
        display: "flex",
        gap: "8px",
        flexWrap: "wrap",
        justifyContent: "flex-end",
        width: "100%",
      }}
    >
      {isEditableStatus(detail.status) && (
        <Button variant="secondary" icon={Pencil} onClick={editFromDetail}>
          {t("admin.common.edit")}
        </Button>
      )}
      {detail.status === "active" && (
        <Button
          variant="secondary"
          icon={CheckCircle2}
          onClick={() => askStatus(detail, "complete")}
        >
          {t("admin.events.markCompleted")}
        </Button>
      )}
      {detail.status !== "archived" && (
        <Button
          variant="secondary"
          icon={Archive}
          onClick={() => askStatus(detail, "archive")}
        >
          {t("admin.events.archive")}
        </Button>
      )}
      {["cancelled", "archived"].includes(detail.status) && (
        <Button
          variant="secondary"
          icon={CalendarPlus}
          onClick={() => askStatus(detail, "activate")}
        >
          {t("admin.events.reactivate")}
        </Button>
      )}
      {detail.status === "active" && (
        <Button
          variant="danger"
          icon={Ban}
          onClick={() => askStatus(detail, "cancel")}
        >
          {t("admin.events.cancelEvent")}
        </Button>
      )}
    </div>
  ) : null;

  return (
    <div>
      {snack}
      <PageHeader
        title={t("nav.events")}
        subtitle={t("admin.events.subtitle")}
        actions={
          <>
            <Link
              to="/dashboard/documentation"
              className="ga-btn ga-btn-ghost"
              style={{ minHeight: "44px" }}
            >
              <BookOpen size={14} aria-hidden="true" />
              {t("admin.events.guideLink")}
            </Link>
            <Button
              variant="secondary"
              icon={Download}
              loading={exportingAll}
              onClick={exportAll}
            >
              {t("admin.events.exportAll", "Export all registrations")}
            </Button>
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={loading}
              onClick={() => load(page)}
            >
              {t("admin.common.refresh")}
            </Button>
            <Button icon={CalendarPlus} onClick={openCreate}>
              {t("admin.events.create")}
            </Button>
          </>
        }
      />

      <div
        className="ga-grid-3"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        <StatCard
          label={t("admin.events.stats.active")}
          value={stats.open ?? stats.active ?? 0}
          hint={t("admin.events.stats.activeHint")}
          icon={Calendar}
          tone={C.green}
        />
        <StatCard
          label={t("admin.events.stats.registrations")}
          value={stats.totalRegistrations ?? 0}
          hint={t("admin.events.stats.registrationsHint")}
          icon={Users}
          tone={C.blue}
        />
        <StatCard
          label={t("admin.events.stats.needsAttention")}
          value={stats.needsAttention ?? 0}
          hint={t("admin.events.stats.needsAttentionHint")}
          icon={AlertTriangle}
          tone={C.warn}
          onClick={() => toggleSegment("needsAttention")}
        />
      </div>

      {/* Compact summary strip (ADR-DESIGN-EVENTS-02 D7.4) — all values are
          derived from existing event/registration columns, no new tracking. */}
      <div
        data-testid="admin-events-summary-strip"
        className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-paper-line bg-white px-4 py-2 text-[12px] text-ink-600"
      >
        <span className="tabular-nums">
          {t("admin.events.stats.stripUpcoming", "Upcoming: {count}", {
            count: stats.upcoming ?? 0,
          })}
        </span>
        <span className="tabular-nums">
          {t("admin.events.stats.stripRegistrations", "Registrations: {count}", {
            count: stats.totalRegistrations ?? 0,
          })}
        </span>
        <span className="tabular-nums">
          {t("admin.events.stats.stripFillRate", "Average fill rate: {count}%", {
            count: stats.fillRate ?? 0,
          })}
        </span>
        <button
          type="button"
          onClick={() => toggleSegment("recordingsPending")}
          aria-pressed={recordingsPending}
          className="tabular-nums link-underline"
          style={{
            minHeight: "44px",
            display: "inline-flex",
            alignItems: "center",
            background: "none",
            border: "none",
            padding: 0,
            cursor: "pointer",
            color: recordingsPending ? C.text : C.muted,
            fontWeight: recordingsPending ? 600 : 400,
            fontSize: "inherit",
          }}
        >
          {t(
            "admin.events.stats.stripRecordingsPending",
            "Recordings pending: {count}",
            { count: stats.recordingsPending ?? 0 },
          )}
        </button>
      </div>

      <section
        aria-label={t("admin.events.filters.ariaLabel")}
        style={{ marginBottom: "12px" }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            gap: "10px",
          }}
        >
          <div style={{ flex: "1 1 240px", minWidth: 0, maxWidth: "420px" }}>
            <label
              htmlFor="admin-events-search"
              style={FILTER_LABEL_STYLE}
            >
              {t("admin.events.searchLabel", "Search events")}
            </label>
            <div style={{ position: "relative", marginTop: "4px" }}>
              <Search
                size={15}
                aria-hidden="true"
                style={{
                  position: "absolute",
                  insetInlineStart: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: C.muted,
                }}
              />
              <input
                id="admin-events-search"
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={t(
                  "admin.events.searchPlaceholder",
                  "Search by title, description or host",
                )}
                className="ga-input"
                style={{
                  paddingInlineStart: "32px",
                  minHeight: "44px",
                }}
              />
            </div>
          </div>
          <div style={{ flex: "0 1 200px", minWidth: "150px" }}>
            <label htmlFor="admin-events-host" style={FILTER_LABEL_STYLE}>
              {t("admin.events.filters.hostLabel")}
            </label>
            <select
              id="admin-events-host"
              className="ga-input"
              value={host}
              onChange={(event) => {
                setHost(event.target.value);
                setTab("all");
                setPage(1);
              }}
              style={{ marginTop: "4px", minHeight: "44px" }}
            >
              {HOST_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.labelKey)}
                </option>
              ))}
            </select>
          </div>
          <div
            role="group"
            aria-label={t("admin.events.filters.quickLabel")}
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
              alignItems: "center",
              marginInlineStart: "auto",
            }}
          >
            {QUICK_SEGMENTS.map((segment) => {
              const active =
                segment.key === "needsAttention"
                  ? needsAttention
                  : segment.key === "recordingsPending"
                    ? recordingsPending
                    : when === segment.key;
              return (
                <button
                  key={segment.key}
                  type="button"
                  aria-pressed={active}
                  className={`ga-tab ${active ? "active" : ""}`}
                  onClick={() => toggleSegment(segment.key)}
                  style={{ minHeight: "44px" }}
                >
                  {t(segment.labelKey)}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <Tabs
        ariaLabel={t("admin.events.statusFilterLabel")}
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

      <Card>
        <CardHeader
          title={t("admin.events.count", undefined, {
            count: meta.total ?? events.length,
          })}
          subtitle={t("admin.events.cardSubtitle")}
        />
        {error ? (
          <div role="alert" style={{ padding: "14px 16px" }}>
            <ErrorBox>{error}</ErrorBox>
          </div>
        ) : loading ? (
          <div style={{ padding: "14px 16px" }}>
            <Loading label={t("admin.events.loading")} />
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            title={t("admin.events.emptyTitle")}
            text={t("admin.events.emptyText")}
            action={
              <Button icon={CalendarPlus} onClick={openCreate}>
                {t("admin.events.create")}
              </Button>
            }
          />
        ) : isDesktop ? (
          <EventsTable
            events={events}
            t={t}
            onView={setDetail}
            onEdit={openEdit}
            onStatus={askStatus}
            onSendReminder={sendReminder}
            reminderWorkingId={reminderWorkingId}
          />
        ) : (
          <EventsCardList
            events={events}
            t={t}
            onView={setDetail}
            onEdit={openEdit}
            onStatus={askStatus}
            onSendReminder={sendReminder}
            reminderWorkingId={reminderWorkingId}
          />
        )}
        <Pagination
          page={meta.page || page}
          pages={meta.totalPages || 1}
          loading={loading}
          onPrevious={() => setPage(Math.max((meta.page || page) - 1, 1))}
          onNext={() => setPage((meta.page || page) + 1)}
          style={{ borderTop: `1px solid ${C.border}` }}
        />
      </Card>

      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        preventClose={saving}
        title={editing ? t("admin.events.editTitle") : t("admin.events.create")}
        subtitle={
          editing && !isPlatformHosted(editing)
            ? t("admin.events.providerHostedNote", {
                host: eventHostName(editing),
              })
            : t("admin.events.publishHint")
        }
        width={640}
        footer={
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "8px",
              flexWrap: "wrap",
            }}
          >
            <Button
              variant="secondary"
              disabled={saving}
              onClick={() => setFormOpen(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button loading={saving} onClick={save}>
              {editing ? t("common.save") : t("admin.events.publish")}
            </Button>
          </div>
        }
      >
        {formError && <ErrorBox>{formError}</ErrorBox>}
        <EventFormFields
          form={form}
          onChange={update}
          variant="admin"
          mode={editing ? "edit" : "create"}
          errors={formErrors}
        />
      </Modal>

      <EventDetailModal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.title}
        subtitle={
          detail
            ? `${formatDate(detail.eventDate)} · ${eventTimeLabel(detail)}`
            : ""
        }
        badges={detail ? detailBadges(detail, t) : null}
        overview={
          detail ? (
            <EventOverview event={detail} t={t} onAddRecording={editFromDetail} />
          ) : null
        }
        overviewLabel={t("admin.events.detail.overview")}
        registrations={
          detail ? (
            <EventRegistrationsPanel
              scope="admin"
              eventId={detail.id}
              namespace="admin"
              eventStatus={detail.status}
              onChanged={() => load(page)}
              onCountChange={setDetailRegistrationCount}
            />
          ) : null
        }
        registrationsLabel={
          detail
            ? withCount(
                t("admin.events.registrations.title"),
                detailRegistrationCount,
              )
            : undefined
        }
        comments={
          detail && commentsEligible ? (
            <EventComments
              eventId={detail.id}
              canModerate
              onCountChange={setDetailCommentCount}
            />
          ) : null
        }
        commentsLabel={
          commentsEligible
            ? withCount(
                t("admin.events.detail.comments"),
                detailCommentCount,
              )
            : undefined
        }
        footer={detailFooter}
        width={640}
        tabsLabel={t("admin.events.detail.tabsLabel")}
      />

      <Modal
        open={Boolean(statusTarget)}
        onClose={() => !working && setStatusTarget(null)}
        preventClose={working}
        title={t("admin.events.statusConfirmTitle", {
          action: statusTarget
            ? statusActionLabel(statusTarget.action)
            : "",
        })}
        width={440}
        footer={
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "8px",
              flexWrap: "wrap",
            }}
          >
            <Button
              variant="secondary"
              disabled={working}
              onClick={() => setStatusTarget(null)}
            >
              {t("common.cancel")}
            </Button>
            <Button
              variant={statusConfirmVariant}
              loading={working}
              onClick={changeStatus}
            >
              {t("admin.events.statusConfirmAction", "Confirm")}
            </Button>
          </div>
        }
      >
        <p
          style={{
            margin: 0,
            fontSize: `${TYPE_SCALE.body}px`,
            lineHeight: 1.6,
            color: C.muted,
          }}
        >
          {statusConfirmBody(statusTarget)}
        </p>
      </Modal>
    </div>
  );
}

function withCount(label, count) {
  return count === null || count === undefined ? label : `${label} (${count})`;
}

function capacitySummary(event) {
  const capacity = Number(event.capacity) || 0;
  const registered = Number(event.registeredCount) || 0;
  const percent =
    capacity > 0
      ? Math.min(Math.round((registered / capacity) * 100), 100)
      : 0;
  return `${registered} / ${capacity} · ${percent}%`;
}

/** Thin fill-rate bar for table cells and card lists (ADR-DESIGN-EVENTS-02 D7). */
function FillBar({ event }) {
  const t = useT();
  const capacity = Number(event.capacity) || 0;
  const registered = Number(event.registeredCount) || 0;
  if (capacity <= 0) return null;
  const percent = eventFillPercent(event);
  return (
    <div
      role="progressbar"
      aria-label={t("public.events.fillRateLabel", "Fill rate")}
      aria-valuemin={0}
      aria-valuemax={capacity}
      aria-valuenow={Math.min(registered, capacity)}
      aria-valuetext={`${registered} / ${capacity} · ${percent}%`}
      style={{
        marginTop: "4px",
        height: "6px",
        minWidth: "80px",
        borderRadius: "999px",
        background: "rgb(var(--ink-100))",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: `${percent}%`,
          height: "100%",
          background: "rgb(var(--solid))",
          borderRadius: "999px",
        }}
      />
    </div>
  );
}

function HostCell({ event, t }) {
  const platform = isPlatformHosted(event);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: "4px",
        minWidth: 0,
      }}
    >
      <span
        style={{
          fontWeight: 600,
          color: C.text,
          overflowWrap: "anywhere",
        }}
      >
        {eventHostName(event)}
      </span>
      <Badge tone={platform ? "gray" : "blue"}>{ownershipLabel(t, event)}</Badge>
    </div>
  );
}

function EventsTable({ events, t, onView, onEdit, onStatus, onSendReminder, reminderWorkingId }) {
  const headers = [
    t("admin.events.table.event"),
    t("admin.events.table.host"),
    t("admin.events.table.dateTime"),
    t("admin.events.table.capacity"),
    t("admin.common.status"),
    t("admin.events.table.actions"),
  ];
  const cellStyle = {
    padding: "10px 12px",
    borderBottom: "1px solid rgb(var(--ink-200))",
    verticalAlign: "top",
  };
  return (
    <div
      className="ga-scroll"
      role="region"
      aria-label={t("admin.events.table.caption")}
      tabIndex={0}
      style={{ overflowX: "auto" }}
    >
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: `${TYPE_SCALE.meta}px`,
        }}
      >
        <caption className="sr-only">
          {t("admin.events.table.caption")}
        </caption>
        <thead>
          <tr style={{ color: C.muted }}>
            {headers.map((header) => (
              <th
                key={header}
                scope="col"
                style={{
                  padding: "9px 12px",
                  fontSize: `${TYPE_SCALE.meta}px`,
                  fontWeight: 600,
                  borderBottom: `1px solid ${C.border}`,
                  whiteSpace: "nowrap",
                  textAlign: "start",
                }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id} className="ga-row">
              <td style={{ ...cellStyle, minWidth: "200px" }}>
                <div style={{ fontWeight: 600, color: C.text }}>
                  {event.title}
                </div>
                {event.description && (
                  <div
                    title={event.description}
                    style={{
                      fontSize: `${TYPE_SCALE.meta}px`,
                      color: C.muted,
                      maxWidth: "320px",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      marginTop: "2px",
                    }}
                  >
                    {event.description}
                  </div>
                )}
              </td>
              <td style={{ ...cellStyle, minWidth: "140px" }}>
                <HostCell event={event} t={t} />
              </td>
              <td style={{ ...cellStyle, whiteSpace: "nowrap" }}>
                <div>{formatDate(event.eventDate)}</div>
                <div
                  style={{
                    fontSize: `${TYPE_SCALE.meta}px`,
                    color: C.muted,
                  }}
                >
                  {eventTimeLabel(event)}
                </div>
              </td>
              <td
                style={{
                  ...cellStyle,
                  whiteSpace: "nowrap",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {capacitySummary(event)}
                <FillBar event={event} />
              </td>
              <td style={cellStyle}>
                <Badge tone={lifecycleTone(event)}>
                  {lifecycleLabel(t, event)}
                </Badge>
              </td>
              <td style={cellStyle}>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  <Button variant="secondary" onClick={() => onView(event)}>
                    {t("admin.common.view")}
                  </Button>
                  {isEditableStatus(event.status) && (
                    <Button
                      variant="ghost"
                      icon={Pencil}
                      onClick={() => onEdit(event)}
                    >
                      {t("admin.common.edit")}
                    </Button>
                  )}
                  {eventLifecycle(event)?.state === "endedNeedsCompletion" && (
                    <Button
                      variant="secondary"
                      icon={CheckCircle2}
                      onClick={() => onStatus(event, "complete")}
                    >
                      {t("admin.events.markCompleted")}
                    </Button>
                  )}
                  {event.status === "completed" && !event.recordingUrl && (
                    <Button
                      variant="secondary"
                      icon={Pencil}
                      onClick={() => onEdit(event)}
                    >
                      {t("admin.events.addRecording")}
                    </Button>
                  )}
                  {event.status === "completed" &&
                    !event.recordingUrl &&
                    onSendReminder && (
                      <Button
                        variant="secondary"
                        icon={Send}
                        loading={reminderWorkingId === event.id}
                        disabled={reminderWorkingId === event.id}
                        onClick={() => onSendReminder(event)}
                      >
                        {t("admin.events.sendRecordingReminder")}
                      </Button>
                    )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EventsCardList({ events, t, onView, onEdit, onStatus, onSendReminder, reminderWorkingId }) {
  return (
    <ul
      aria-label={t("admin.events.listLabel")}
      style={{ listStyle: "none", margin: 0, padding: 0 }}
    >
      {events.map((event) => (
        <li
          key={event.id}
          style={{
            padding: "12px 14px",
            borderBottom: `1px solid ${C.border}`,
            display: "grid",
            gap: "8px",
            minWidth: 0,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h3
              style={{
                margin: 0,
                fontSize: `${TYPE_SCALE.sectionTitle}px`,
                fontWeight: 600,
                color: C.text,
                lineHeight: 1.35,
                overflowWrap: "anywhere",
              }}
            >
              {event.title}
            </h3>
            {event.description && (
              <p
                title={event.description}
                style={{
                  margin: "3px 0 0",
                  fontSize: `${TYPE_SCALE.meta}px`,
                  color: C.muted,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {event.description}
              </p>
            )}
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              alignItems: "center",
            }}
          >
            <HostCell event={event} t={t} />
            <Badge tone={lifecycleTone(event)}>
              {lifecycleLabel(t, event)}
            </Badge>
          </div>
          <dl
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: "6px 12px",
              margin: 0,
              fontSize: `${TYPE_SCALE.meta}px`,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <dt style={{ color: C.muted }}>
                {t("admin.events.table.dateTime")}
              </dt>
              <dd
                style={{
                  margin: "2px 0 0",
                  fontWeight: 600,
                  overflowWrap: "anywhere",
                }}
              >
                {formatDate(event.eventDate)} · {eventTimeLabel(event)}
              </dd>
            </div>
            <div style={{ minWidth: 0 }}>
              <dt style={{ color: C.muted }}>
                {t("admin.events.table.capacity")}
              </dt>
              <dd
                style={{
                  margin: "2px 0 0",
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {capacitySummary(event)}
                <FillBar event={event} />
              </dd>
            </div>
          </dl>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <Button variant="secondary" onClick={() => onView(event)}>
              {t("admin.common.view")}
            </Button>
            {isEditableStatus(event.status) && (
              <Button
                variant="ghost"
                icon={Pencil}
                onClick={() => onEdit(event)}
              >
                {t("admin.common.edit")}
              </Button>
            )}
            {eventLifecycle(event)?.state === "endedNeedsCompletion" && (
              <Button
                variant="secondary"
                icon={CheckCircle2}
                onClick={() => onStatus(event, "complete")}
              >
                {t("admin.events.markCompleted")}
              </Button>
            )}
            {event.status === "completed" && !event.recordingUrl && (
              <Button
                variant="secondary"
                icon={Pencil}
                onClick={() => onEdit(event)}
              >
                {t("admin.events.addRecording")}
              </Button>
            )}
            {event.status === "completed" &&
              !event.recordingUrl &&
              onSendReminder && (
                <Button
                  variant="secondary"
                  icon={Send}
                  loading={reminderWorkingId === event.id}
                  disabled={reminderWorkingId === event.id}
                  onClick={() => onSendReminder(event)}
                >
                  {t("admin.events.sendRecordingReminder")}
                </Button>
              )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function EventOverview({ event, t, onAddRecording }) {
  const completedWithoutRecording =
    event.status === "completed" && !event.recordingUrl;
  const capacity = Number(event.capacity) || 0;
  const registered = Number(event.registeredCount) || 0;
  const fillPercent =
    capacity > 0 ? Math.min(Math.round((registered / capacity) * 100), 100) : 0;
  const fillTone =
    fillPercent >= 100
      ? "rgb(var(--c-red-600))"
      : fillPercent >= 80
        ? "rgb(var(--c-amber-600))"
        : "rgb(var(--solid))";
  const showPublicPage = eventIsPubliclyVisible(event);

  return (
    <div style={{ display: "grid", gap: "12px" }}>
      {event.thumbnail && (
        <div
          style={{
            borderRadius: "10px",
            overflow: "hidden",
            border: `1px solid ${C.border}`,
          }}
        >
          <EventThumbnail event={event} height={140} />
        </div>
      )}
      {event.description && (
        <p
          style={{
            margin: 0,
            fontSize: `${TYPE_SCALE.body}px`,
            color: C.muted,
            lineHeight: 1.6,
          }}
        >
          {event.description}
        </p>
      )}
      <div style={{ display: "grid", gap: "8px", fontSize: `${TYPE_SCALE.meta}px` }}>
        <SummaryRow
          label={t("admin.events.host")}
          value={`${eventHostName(event)} · ${ownershipLabel(t, event)}`}
        />
        <SummaryRow
          label={t("admin.events.fields.deadline")}
          value={formatDate(event.registrationDeadline)}
        />
        <div style={{ display: "grid", gap: "4px" }}>
          <SummaryRow
            label={t("admin.events.table.capacity")}
            value={`${t("admin.events.registeredOf", undefined, {
              registered,
              capacity,
            })} · ${fillPercent}%`}
          />
          <div
            role="progressbar"
            aria-label={t("admin.events.table.capacity")}
            aria-valuemin={0}
            aria-valuemax={capacity}
            aria-valuenow={Math.min(registered, capacity)}
            aria-valuetext={t("admin.events.registeredOf", undefined, {
              registered,
              capacity,
            })}
            style={{
              height: "6px",
              borderRadius: "999px",
              background: "rgb(var(--ink-100))",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${fillPercent}%`,
                height: "100%",
                background: fillTone,
                borderRadius: "999px",
              }}
            />
          </div>
        </div>
        <SummaryRow
          label={t("admin.events.fields.link")}
          value={event.eventLink}
        />
        {event.notes && (
          <SummaryRow label={t("admin.events.notes")} value={event.notes} />
        )}
        {event.recordingUrl && (
          <SummaryRow
            label={t("admin.events.fields.recordingUrl")}
            value={event.recordingUrl}
          />
        )}
      </div>

      {completedWithoutRecording && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            alignItems: "center",
            background: "rgb(var(--c-amber-50))",
            border: "1px solid rgb(var(--c-amber-200))",
            borderRadius: "8px",
            padding: "8px 10px",
            fontSize: `${TYPE_SCALE.meta}px`,
            color: C.warn,
            lineHeight: 1.5,
          }}
        >
          <AlertTriangle size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span style={{ flex: "1 1 180px" }}>
            {t("admin.events.recordingMissing")}
          </span>
          <Button variant="secondary" icon={Pencil} onClick={onAddRecording}>
            {t("admin.events.addRecording")}
          </Button>
        </div>
      )}

      {(event.eventLink || event.recordingUrl || showPublicPage) && (
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {event.eventLink && (
            <a
              href={event.eventLink}
              target="_blank"
              rel="noopener noreferrer"
              className="ga-btn ga-btn-secondary"
              style={{ minHeight: "44px" }}
            >
              <ExternalLink size={14} aria-hidden="true" />
              {t("admin.events.openLink")}
            </a>
          )}
          {event.recordingUrl && (
            <a
              href={event.recordingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ga-btn ga-btn-secondary"
              style={{ minHeight: "44px" }}
            >
              <ExternalLink size={14} aria-hidden="true" />
              {t("admin.events.openRecording")}
            </a>
          )}
          {showPublicPage && (
            <Link
              to={`/events/${event.id}`}
              className="ga-btn ga-btn-ghost"
              style={{ minHeight: "44px" }}
            >
              {t("admin.events.viewPublicPage")}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div
      style={{
        display: "flex",
        gap: "12px",
        justifyContent: "space-between",
      }}
    >
      <span style={{ color: C.muted, flexShrink: 0 }}>{label}</span>
      <span
        style={{
          fontWeight: 600,
          textAlign: "end",
          wordBreak: "break-word",
          minWidth: 0,
        }}
      >
        {value || "—"}
      </span>
    </div>
  );
}
