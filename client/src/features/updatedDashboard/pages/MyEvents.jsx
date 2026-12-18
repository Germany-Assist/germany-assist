import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Calendar,
  Clock,
  Users,
  RefreshCw,
  ExternalLink,
  Radio,
  Plus,
  Pencil,
  AlertTriangle,
  Archive,
  Ban,
  CheckCircle2,
  Copy,
  Link2,
  MoreHorizontal,
  Search,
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
import EventDetailModal from "../../events/EventDetailModal";
import PastSessionsPanel from "../../events/PastSessionsPanel";
import {
  RecordingQuickAdd,
  RecordingProviderBadge,
} from "../../events/RecordingQuickAdd";
import { useT } from "../../../i18n";
import {
  PageHeader,
  Card,
  Badge,
  Button,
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
import { FilterBar } from "../providerControls";
import {
  copyText,
  eventClosedReason,
  eventDateLabel,
  eventHostName,
  eventIsPubliclyVisible,
  eventLifecycle,
  eventTimeLabel,
} from "../../events/eventUtils";
import {
  emptyEventForm,
  eventToForm,
  eventToPayload,
  extractFieldErrors,
  validateEventForm,
} from "../../events/eventFormUtils";

const TABS = [
  { value: "all", labelKey: "provider.common.all" },
  { value: "active", labelKey: "provider.status.active" },
  { value: "completed", labelKey: "provider.status.completed" },
  { value: "cancelled", labelKey: "provider.status.cancelled" },
  { value: "archived", labelKey: "provider.status.archived" },
];

const VIEW_TABS = [
  { value: "events", key: "provider.events.tabEvents", fallback: "Events" },
  { value: "library", key: "provider.events.tabPast", fallback: "Past sessions" },
];

const SCOPE_FILTERS = [
  { value: "all", key: "provider.events.scopeAll", fallback: "All hosts" },
  { value: "own", key: "provider.events.scopeOwn", fallback: "Your events" },
  { value: "platform", key: "provider.events.scopePlatform", fallback: "Platform" },
];

const LIFECYCLE_FALLBACK = {
  liveSoon: "Live soon",
  upcoming: "Upcoming",
  endedNeedsCompletion: "Ended — needs completion",
  registrationClosed: "Registration closed",
  completed: "Completed",
  cancelled: "Cancelled",
  archived: "Archived",
};

const statusKey = (status) =>
  ({
    active: "provider.status.active",
    completed: "provider.status.completed",
    cancelled: "provider.status.cancelled",
    archived: "provider.status.archived",
  })[status] || status;

function recordingWarningEligible(event, lifecycle) {
  return Boolean(
    event?.canManage &&
      !event.recordingUrl &&
      lifecycle &&
      !["cancelled", "archived"].includes(lifecycle.state) &&
      (lifecycle.state === "endedNeedsCompletion" ||
        lifecycle.state === "completed"),
  );
}

function platformRecordingPending(event, lifecycle) {
  return Boolean(
    !event?.canManage &&
      !event?.recordingUrl &&
      lifecycle &&
      !["cancelled", "archived"].includes(lifecycle.state) &&
      (lifecycle.state === "endedNeedsCompletion" ||
        lifecycle.state === "completed"),
  );
}

function LifecycleBadge({ event, lifecycle, t }) {
  const state = lifecycle?.state;
  const key = lifecycle?.labelKey || statusKey(event.status);
  const fallback =
    LIFECYCLE_FALLBACK[state] || t(statusKey(event.status));
  return (
    <Badge tone={lifecycle?.tone || "gray"}>
      {state === "liveSoon" && <Radio size={9} aria-hidden="true" />}
      {t(key, fallback)}
    </Badge>
  );
}

function FilterSelect({ label, value, onChange, options }) {
  const t = useT();
  const selectId = useId();
  return (
    <div
      role="group"
      aria-label={t("provider.events.filterGroupAria", "Filter: {label}", {
        label,
      })}
      className="flex min-w-0 max-w-full flex-1 flex-col gap-1"
      style={{ flexBasis: "150px" }}
    >
      <label
        htmlFor={selectId}
        className="text-xs font-semibold"
        style={{ color: C.muted, lineHeight: 1.4 }}
      >
        {label}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        style={{
          width: "100%",
          minWidth: 0,
          minHeight: "44px",
          padding: "8px 10px",
          borderRadius: "8px",
          border: "1px solid rgb(var(--ink-300))",
          background: C.white,
          color: C.text,
          fontSize: "13px",
          fontFamily: "inherit",
          cursor: "pointer",
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function OverflowMenu({ open, onToggle, onClose, triggerLabel, menuLabel, items }) {
  const triggerRef = useRef(null);
  const containerRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!containerRef.current?.contains(event.target)) onClose();
    };
    const onKey = (event) => {
      if (event.key === "Escape") {
        onClose();
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose, open]);

  if (!items.length) return null;
  return (
    <div
      ref={containerRef}
      style={{ display: "inline-flex", position: "relative" }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={triggerLabel}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        onClick={onToggle}
        className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        style={{
          width: "44px",
          height: "44px",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "999px",
          border: "1px solid rgb(var(--ink-300))",
          background: C.white,
          color: C.muted,
          cursor: "pointer",
        }}
      >
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={menuLabel}
          style={{
            position: "absolute",
            bottom: "100%",
            insetInlineEnd: 0,
            marginBottom: "4px",
            minWidth: "190px",
            padding: "4px",
            borderRadius: "10px",
            border: `1px solid ${C.border}`,
            background: C.white,
            boxShadow: "0 10px 28px rgb(4 18 12 / 0.16)",
            zIndex: 30,
            display: "grid",
            gap: "2px",
          }}
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                role="menuitem"
                onClick={() => {
                  onClose();
                  triggerRef.current?.focus();
                  item.onClick();
                }}
                className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  minHeight: "44px",
                  padding: "8px 10px",
                  border: "none",
                  borderRadius: "8px",
                  background: "transparent",
                  color: item.tone === "danger" ? C.red : C.text,
                  fontSize: "13px",
                  fontWeight: 600,
                  textAlign: "start",
                  cursor: "pointer",
                }}
              >
                <Icon size={15} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      )}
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
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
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
  const [detailRegistrationCount, setDetailRegistrationCount] = useState(null);
  const [detailCommentCount, setDetailCommentCount] = useState(null);
  const [registerEvent, setRegisterEvent] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(emptyEventForm);
  const [editErrors, setEditErrors] = useState({});
  const [editFormError, setEditFormError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusWorking, setStatusWorking] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [recordingQuickAddId, setRecordingQuickAddId] = useState(null);
  const loadRequestRef = useRef(0);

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
      const requestId = ++loadRequestRef.current;
      setLoading(true);
      setError("");
      try {
        const params = {
          page: targetPage,
          limit: 12,
          includeStats: true,
        };
        if (tab !== "all") params.status = tab;
        if (scope !== "all") params.scope = scope;
        if (debouncedSearch) params.search = debouncedSearch;
        const data = await getMyEvents(params);
        if (requestId !== loadRequestRef.current) return;
        const rows = Array.isArray(data.data) ? data.data : [];
        setEvents(rows);
        setDetail((current) =>
          current
            ? rows.find((row) => String(row.id) === String(current.id)) ||
              current
            : null,
        );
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
    [debouncedSearch, scope, tab, t],
  );

  useEffect(() => {
    if (view === "library") return;
    load(page);
  }, [load, page, view]);

  const counts = meta.counts || {
    all: events.length,
    active: events.filter((event) => event.status === "active").length,
    completed: events.filter((event) => event.status === "completed").length,
    cancelled: events.filter((event) => event.status === "cancelled").length,
    archived: events.filter((event) => event.status === "archived").length,
  };
  const hasListFilters = Boolean(
    debouncedSearch || scope !== "all" || tab !== "all",
  );

  const setView = (nextView) => {
    setOpenMenuId(null);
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

  const createEvent = async () => {
    const localErrors = validateEventForm(eventForm, "create", t, {
      isAdmin: false,
    });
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
      await load(page);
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
    const localErrors = validateEventForm(editForm, "edit", t, {
      isAdmin: false,
    });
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
      await load(page);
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
      setOpenMenuId(null);
      await load(page);
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setStatusWorking(false);
    }
  };

  const canEditEvent = (event, lifecycle) =>
    Boolean(event?.canManage && lifecycle?.isEditable);
  const canCompleteEvent = (event) =>
    Boolean(event?.canManage && event.status === "active");
  const canArchiveEvent = (event) =>
    Boolean(
      event?.canManage && ["completed", "cancelled"].includes(event.status),
    );
  const canCancelEvent = (event) =>
    Boolean(event?.canManage && event.status === "active");

  const copyEventLink = async (event) => {
    const url = `${window.location.origin}/events/${event.id}`;
    const copied = await copyText(url);
    if (copied) {
      showSnack(t("provider.events.linkCopied", "Event link copied"));
    } else {
      showSnack(
        t("provider.events.linkCopyFailed", "Could not copy the link"),
        "error",
      );
    }
  };

  // "Create similar" (ADR-DESIGN-EVENTS-02 D7.1): open the create form
  // pre-filled from an existing event. A new session cannot inherit a
  // recording, so that field is cleared.
  const duplicateEvent = (event) => {
    const form = eventToForm(event);
    form.recordingUrl = "";
    setEventForm(form);
    setEventErrors({});
    setEventFormError("");
    setCreateOpen(true);
  };

  // Inline recording publish (ADR-ENG-EVENTS-RECORDING-01 D4.1): save just the
  // recording URL from the card quick-action or the detail Recording section.
  // Publishing emails confirmed registrants (server-side) and the list reload
  // reflects the new state everywhere.
  const saveRecordingUrl = async (event, url) => {
    try {
      await updateProviderEvent(event.id, { recordingUrl: url || null });
      showSnack(
        url
          ? t(
              "provider.events.recordingSaved",
              "Recording link saved.",
            )
          : t(
              "provider.events.recordingRemoved",
              "Recording link removed.",
            ),
      );
      setRecordingQuickAddId(null);
      await load(page);
    } catch (err) {
      showSnack(errorText(err, t), "error");
    }
  };

  const cardMenuItems = (event) => {
    const items = [];
    if (eventIsPubliclyVisible(event)) {
      items.push({
        key: "copy-link",
        label: t("provider.events.copyLink", "Copy event link"),
        icon: Link2,
        onClick: () => copyEventLink(event),
      });
    }
    if (event.canManage) {
      items.push({
        key: "duplicate",
        label: t("provider.events.duplicate", "Create similar"),
        icon: Copy,
        onClick: () => duplicateEvent(event),
      });
    }
    if (canCancelEvent(event)) {
      items.push({
        key: "cancel",
        label: t("provider.events.cancelEvent", "Cancel event"),
        icon: Ban,
        tone: "danger",
        onClick: () => setStatusTarget({ event, action: "cancel" }),
      });
    }
    return items;
  };

  const renderCardMenu = (event, menuKey) => {
    const items = cardMenuItems(event);
    if (!items.length) return null;
    const moreLabel = t("provider.events.moreActions", "More actions");
    return (
      <OverflowMenu
        open={openMenuId === menuKey}
        onToggle={() =>
          setOpenMenuId(openMenuId === menuKey ? null : menuKey)
        }
        onClose={() => setOpenMenuId(null)}
        triggerLabel={`${moreLabel}: ${event.title}`}
        menuLabel={moreLabel}
        items={items}
      />
    );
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

  const platformClosedLabel = (event) => {
    const closedReason = eventClosedReason(event);
    if (!closedReason) return null;
    return closedReason === "full"
      ? t("provider.events.soldOut", "Sold out")
      : t("provider.events.registrationClosed", "Registration closed");
  };

  const ownStats = {
    active: Number(stats?.own?.active ?? stats?.active ?? 0) || 0,
    completed: Number(stats?.own?.completed ?? stats?.completed ?? 0) || 0,
    totalRegistrations:
      Number(
        stats?.own?.totalRegistrations ?? stats?.totalRegistrations ?? 0,
      ) || 0,
  };
  const platformStats = {
    active: Number(stats?.platform?.active ?? 0) || 0,
    completed: Number(stats?.platform?.completed ?? 0) || 0,
    totalRegistrations:
      Number(stats?.platform?.totalRegistrations ?? 0) || 0,
  };
  const ownTotal =
    ownStats.active + ownStats.completed + ownStats.totalRegistrations;
  const platformTotal =
    platformStats.active +
    platformStats.completed +
    platformStats.totalRegistrations;

  const detailLifecycle = detail ? eventLifecycle(detail) : null;
  const detailClosedLabel = detail ? platformClosedLabel(detail) : null;
  const detailHasLinks = Boolean(
    detail &&
      ((detail.canManage && detail.eventLink) ||
        detail.recordingUrl ||
        eventIsPubliclyVisible(detail)),
  );
  const showDetailComments = Boolean(
    detail &&
      (detail.status === "active" ||
        (detail.status === "completed" && detail.recordingUrl)),
  );
  const detailBadges = detail
    ? [
        detail.status === "completed" ? (
          <Badge key="lifecycle" tone="blue">
            {t("provider.status.completed", "Completed")}
          </Badge>
        ) : (
          <React.Fragment key="lifecycle">
            <LifecycleBadge
              event={detail}
              lifecycle={detailLifecycle}
              t={t}
            />
          </React.Fragment>
        ),
        <Badge
          key="ownership"
          tone={detail.canManage ? "green" : "gray"}
        >
          {detail.canManage
            ? t("provider.events.ownedBadge", "Your event")
            : t("provider.events.platformBadge", "Platform")}
        </Badge>,
        detail.recordingUrl ? (
          <Badge key="recording" tone="green">
            {t("provider.events.recordingAvailableBadge", "Recording available")}
          </Badge>
        ) : detailLifecycle &&
          (detailLifecycle.state === "completed" ||
            detailLifecycle.state === "endedNeedsCompletion") &&
          !["cancelled", "archived"].includes(detailLifecycle.state) ? (
          <Badge key="recording" tone="warn">
            {t("provider.events.recordingPendingBadge", "Recording pending")}
          </Badge>
        ) : null,
      ].filter(Boolean)
    : [];

  const detailOverview = detail ? (
    <div>
      <EventThumbnail
        event={detail}
        height={110}
        iconSize={20}
        style={{
          border: `1px solid ${C.border}`,
          borderRadius: "10px",
          marginBottom: "12px",
        }}
      />
      {!detail.canManage && (
        <p
          role="note"
          style={{
            margin: "0 0 10px",
            padding: "8px 10px",
            borderRadius: "8px",
            border: `1px solid ${C.border}`,
            background: "rgb(var(--paper-subtle))",
            fontSize: "12px",
            color: C.muted,
            lineHeight: 1.5,
          }}
        >
          {t("provider.events.managedByPlatform", "Managed by Germany Assist")}
        </p>
      )}
      {detail.canManage &&
        detailLifecycle?.state === "endedNeedsCompletion" && (
          <div
            style={{
              display: "flex",
              gap: "6px",
              alignItems: "flex-start",
              marginBottom: "10px",
              background: "rgb(var(--c-amber-50))",
              border: "1px solid rgb(var(--c-amber-200))",
              borderRadius: "8px",
              padding: "8px 10px",
              fontSize: "12px",
              color: "rgb(var(--c-amber-800))",
              lineHeight: 1.5,
            }}
          >
            <AlertTriangle
              size={13}
              style={{ flexShrink: 0, marginTop: "1px" }}
              aria-hidden="true"
            />
            {t(
              "provider.events.endedNeedsCompletionCue",
              "This session has ended. Mark it completed to close registration and publish the recording.",
            )}
          </div>
        )}
      {recordingWarningEligible(detail, detailLifecycle) &&
        detailLifecycle?.state === "completed" && (
          <section
            aria-label={t("provider.events.recordingSection", "Recording")}
            style={{ marginBottom: "12px" }}
          >
            <h3
              style={{
                fontSize: "13px",
                fontWeight: 600,
                color: C.text,
                margin: "0 0 6px",
              }}
            >
              {t("provider.events.recordingSection", "Recording")}
            </h3>
            <RecordingQuickAdd
              initialUrl={detail.recordingUrl || ""}
              onSave={(url) => saveRecordingUrl(detail, url)}
              t={t}
            />
          </section>
        )}
      {platformRecordingPending(detail, detailLifecycle) && (
        <p
          role="note"
          style={{
            margin: "0 0 10px",
            fontSize: "12px",
            color: C.muted,
            lineHeight: 1.5,
          }}
        >
          {t(
            "provider.events.recordingPendingPlatform",
            "Recording pending — managed by Germany Assist.",
          )}
        </p>
      )}
      <p
        style={{
          fontSize: "13px",
          color: C.text,
          lineHeight: 1.6,
          margin: "0 0 12px",
          whiteSpace: "pre-line",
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
      {detailHasLinks && (
        <div
          style={{
            display: "flex",
            gap: "6px",
            flexWrap: "wrap",
            marginTop: "12px",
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
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                flexWrap: "wrap",
              }}
            >
              <a
                href={detail.recordingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ga-btn ga-btn-secondary"
              >
                <ExternalLink size={14} aria-hidden="true" />
                {t("provider.events.openRecording", "Open recording")}
              </a>
              <RecordingProviderBadge url={detail.recordingUrl} t={t} />
            </span>
          )}
          {eventIsPubliclyVisible(detail) && (
            <Button variant="ghost" to={`/events/${detail.id}`}>
              {t("provider.events.viewPublicPage", "View public page")}
            </Button>
          )}
        </div>
      )}
    </div>
  ) : null;

  const detailHasActions = Boolean(
    detail &&
      (canEditEvent(detail, detailLifecycle) ||
        canCompleteEvent(detail) ||
        canArchiveEvent(detail) ||
        canCancelEvent(detail) ||
        (!detail.canManage && detail.status === "active")),
  );
  const detailFooter = detail && detailHasActions ? (
    <div
      style={{
        display: "flex",
        gap: "8px",
        flexWrap: "wrap",
        justifyContent: "flex-end",
        width: "100%",
      }}
    >
      {canEditEvent(detail, detailLifecycle) && (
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
      {canCompleteEvent(detail) && (
        <Button
          variant="secondary"
          icon={CheckCircle2}
          onClick={() =>
            setStatusTarget({ event: detail, action: "complete" })
          }
        >
          {t("provider.events.markCompleted", "Mark completed")}
        </Button>
      )}
      {canArchiveEvent(detail) && (
        <Button
          variant="secondary"
          icon={Archive}
          onClick={() =>
            setStatusTarget({ event: detail, action: "archive" })
          }
        >
          {t("provider.events.archiveEvent", "Archive")}
        </Button>
      )}
      {canCancelEvent(detail) && (
        <Button
          variant="danger"
          icon={Ban}
          onClick={() => setStatusTarget({ event: detail, action: "cancel" })}
        >
          {t("provider.events.cancelEvent", "Cancel event")}
        </Button>
      )}
      {!detail.canManage && detail.status === "active" && (
        <Button
          variant={detailClosedLabel ? "secondary" : "primary"}
          icon={ExternalLink}
          disabled={Boolean(detailClosedLabel)}
          onClick={() => {
            if (detailClosedLabel) return;
            setRegisterEvent(detail);
            setDetail(null);
          }}
        >
          {detailClosedLabel ||
            t("provider.events.registerEvent", "Register for this event")}
        </Button>
      )}
    </div>
  ) : null;

  return (
    <div className="ga-page-enter">
      {snack}
      <PageHeader
        title={t("home.events")}
        subtitle={t("provider.events.subtitle")}
        actions={
          <>
            <Button variant="ghost" to="/dashboard/guide">
              {t("provider.events.eventGuide", "Event guide")}
            </Button>
            <Button icon={Plus} onClick={openCreate}>
              {t("provider.events.create", "Create event")}
            </Button>
            {view === "events" && (
              <Button
                variant="secondary"
                icon={RefreshCw}
                loading={loading}
                onClick={() => load(page)}
              >
                {t("provider.common.refresh")}
              </Button>
            )}
          </>
        }
      />

      <FilterBar
        label={t("provider.events.filterAria", "Filter events")}
        role={view === "events" ? "search" : "group"}
        style={{
          background: C.white,
          border: `1px solid ${C.border}`,
          borderRadius: "12px",
          marginBottom: "12px",
        }}
      >
        <div
          role="group"
          aria-label={t("provider.events.viewLabel", "View")}
          className="flex min-w-0 max-w-full flex-col gap-1"
        >
          <span
            className="text-xs font-semibold"
            style={{ color: C.muted, lineHeight: 1.4 }}
          >
            {t("provider.events.viewLabel", "View")}
          </span>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "2px",
              padding: "3px",
              borderRadius: "999px",
              border: `1px solid ${C.border}`,
              background: "rgb(var(--paper-subtle))",
              maxWidth: "100%",
              flexWrap: "wrap",
            }}
          >
            {VIEW_TABS.map((item) => {
              const active = view === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  className={`ga-tab ${active ? "active" : ""}`}
                  aria-pressed={active}
                  onClick={() => setView(item.value)}
                  style={{
                    flexShrink: 0,
                    borderColor: active ? undefined : "transparent",
                    background: active ? undefined : "transparent",
                  }}
                >
                  {t(item.key, item.fallback)}
                </button>
              );
            })}
          </div>
        </div>

        {view === "events" && (
          <>
            <div
              role="group"
              aria-label={t("provider.events.filterGroupAria", "Filter: {label}", {
                label: t("provider.events.searchLabel", "Search"),
              })}
              className="flex min-w-0 max-w-full flex-1 flex-col gap-1"
              style={{ flexBasis: "220px" }}
            >
              <label
                htmlFor="my-events-search"
                className="text-xs font-semibold"
                style={{ color: C.muted, lineHeight: 1.4 }}
              >
                {t("provider.events.searchLabel", "Search")}
              </label>
              <div className="relative w-full min-w-0">
                <Search
                  size={14}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: "rgb(var(--ink-400))" }}
                />
                <input
                  id="my-events-search"
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder={t(
                    "provider.events.searchPlaceholder",
                    "Search by title, description or host",
                  )}
                  className="ga-input"
                  style={{ paddingLeft: "30px", minHeight: "44px" }}
                />
              </div>
            </div>
            <FilterSelect
              label={t("provider.events.scopeLabel", "Show")}
              value={scope}
              onChange={(next) => {
                setScope(next);
                setPage(1);
              }}
              options={SCOPE_FILTERS.map((item) => ({
                value: item.value,
                label: t(item.key, item.fallback),
              }))}
            />
            <FilterSelect
              label={t("provider.events.statusLabel", "Status")}
              value={tab}
              onChange={(nextTab) => {
                setTab(nextTab);
                setPage(1);
              }}
              options={TABS.map((item) => ({
                value: item.value,
                label:
                  counts[item.value] !== undefined &&
                  counts[item.value] !== null
                    ? `${t(item.labelKey)} (${counts[item.value]})`
                    : t(item.labelKey),
              }))}
            />
          </>
        )}
      </FilterBar>

      {view === "library" ? (
        <PastSessionsPanel />
      ) : (
        <>
          <ErrorBox>{error}</ErrorBox>

          {(ownTotal > 0 || platformTotal > 0) && (
            <div
              data-testid="events-stats-summary"
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "baseline",
                gap: "2px 12px",
                marginBottom: "12px",
                fontSize: "12px",
                color: C.muted,
                lineHeight: 1.5,
              }}
            >
              {ownTotal > 0 && (
                <span
                  style={{
                    display: "inline-flex",
                    flexWrap: "wrap",
                    alignItems: "baseline",
                    gap: "2px 8px",
                    minWidth: 0,
                  }}
                >
                  <strong style={{ fontWeight: 600, color: C.muted }}>
                    {t("provider.events.ownStatsTitle", "Your events")}
                  </strong>
                  {ownStats.active > 0 && (
                    <span>
                      {t("provider.events.ownActive", "Your active events")}:{" "}
                      {ownStats.active}
                    </span>
                  )}
                  {ownStats.totalRegistrations > 0 && (
                    <span>
                      {t(
                        "provider.events.ownRegistrations",
                        "Registrations for your events",
                      )}
                      : {ownStats.totalRegistrations}
                    </span>
                  )}
                  {ownStats.completed > 0 && (
                    <span>
                      {t(
                        "provider.events.ownCompleted",
                        "Your completed events",
                      )}
                      : {ownStats.completed}
                    </span>
                  )}
                </span>
              )}
              {platformTotal > 0 && (
                <span
                  style={{
                    display: "inline-flex",
                    flexWrap: "wrap",
                    alignItems: "baseline",
                    gap: "2px 8px",
                    minWidth: 0,
                  }}
                >
                  <strong style={{ fontWeight: 600, color: C.muted }}>
                    {t(
                      "provider.events.platformStatsTitle",
                      "Platform events",
                    )}
                  </strong>
                  {platformStats.active > 0 && (
                    <span>
                      {t(
                        "provider.events.platformActive",
                        "Platform active events",
                      )}
                      : {platformStats.active}
                    </span>
                  )}
                  {platformStats.totalRegistrations > 0 && (
                    <span>
                      {t(
                        "provider.events.platformRegistrations",
                        "Platform registrations",
                      )}
                      : {platformStats.totalRegistrations}
                    </span>
                  )}
                  {platformStats.completed > 0 && (
                    <span>
                      {t(
                        "provider.events.platformCompleted",
                        "Platform completed events",
                      )}
                      : {platformStats.completed}
                    </span>
                  )}
                </span>
              )}
            </div>
          )}

          {error ? null : loading ? (
            <Loading label={t("provider.events.loading")} />
          ) : events.length === 0 ? (
            <Card>
              <EmptyState
                title={t("provider.events.emptyTitle")}
                text={
                  hasListFilters
                    ? t(
                        "provider.events.emptyFiltered",
                        "No events match these filters.",
                      )
                    : t(
                        "provider.events.emptyText",
                        "You haven't published an event yet.",
                      )
                }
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
                {events.map((event) => {
                  const lifecycle = eventLifecycle(event);
                  const capacity = Number(event.capacity) || 0;
                  const registered = Number(event.registeredCount) || 0;
                  const fillPercent =
                    capacity > 0
                      ? Math.min(
                          Math.round((registered / capacity) * 100),
                          100,
                        )
                      : 0;
                  const fillColor =
                    fillPercent >= 100
                      ? C.red
                      : fillPercent >= 80
                        ? C.warn
                        : C.muted;
                  const closedLabel = platformClosedLabel(event);
                  const showCompletionCue = Boolean(
                    event.canManage &&
                      lifecycle?.state === "endedNeedsCompletion",
                  );
                  const showRecordingWarning = Boolean(
                    recordingWarningEligible(event, lifecycle) &&
                      lifecycle?.state === "completed",
                  );
                  const showPendingBadge = Boolean(
                    lifecycle?.state === "endedNeedsCompletion" &&
                      !event.recordingUrl,
                  );
                  return (
                    <Card key={event.id} style={{ position: "relative" }}>
                      <div style={{ position: "relative" }}>
                        <EventThumbnail
                          event={event}
                          height={64}
                          iconSize={18}
                          style={{
                            borderBottom: `1px solid ${C.border}`,
                            borderTopLeftRadius: "11px",
                            borderTopRightRadius: "11px",
                          }}
                        />
                        <div
                          style={{
                            position: "absolute",
                            top: "9px",
                            left: "9px",
                            right: "9px",
                            display: "flex",
                            gap: "5px",
                            flexWrap: "wrap",
                          }}
                        >
                          <LifecycleBadge
                            event={event}
                            lifecycle={lifecycle}
                            t={t}
                          />
                          <Badge tone={event.canManage ? "green" : "gray"}>
                            {event.canManage
                              ? t("provider.events.ownedBadge", "Your event")
                              : t(
                                  "provider.events.platformBadge",
                                  "Platform",
                                )}
                          </Badge>
                          {showPendingBadge && (
                            <Badge tone="warn">
                              {t(
                                "provider.events.recordingPendingBadge",
                                "Recording pending",
                              )}
                            </Badge>
                          )}
                        </div>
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
                          title={event.description}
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
                            {eventDateLabel(event)}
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
                            <span
                              style={{
                                color: fillColor,
                                fontWeight:
                                  fillPercent >= 80 ? 600 : undefined,
                              }}
                            >
                              {registered}/{capacity} · {fillPercent}%
                            </span>
                          </span>
                        </div>
                        {capacity > 0 && (
                          <div
                            role="progressbar"
                            aria-label={t("public.events.fillRateLabel", "Fill rate")}
                            aria-valuemin={0}
                            aria-valuemax={capacity}
                            aria-valuenow={Math.min(registered, capacity)}
                            aria-valuetext={`${registered}/${capacity} · ${fillPercent}%`}
                            style={{
                              marginTop: "6px",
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
                                background: fillColor,
                                borderRadius: "999px",
                              }}
                            />
                          </div>
                        )}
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
                        {showCompletionCue && (
                          <div
                            style={{
                              display: "flex",
                              gap: "6px",
                              alignItems: "flex-start",
                              marginTop: "9px",
                              background: "rgb(var(--c-amber-50))",
                              border:
                                "1px solid rgb(var(--c-amber-200))",
                              borderRadius: "8px",
                              padding: "7px 9px",
                              fontSize: "12px",
                              color: "rgb(var(--c-amber-800))",
                              lineHeight: 1.5,
                            }}
                          >
                            <AlertTriangle
                              size={12}
                              style={{ flexShrink: 0, marginTop: "1px" }}
                              aria-hidden="true"
                            />
                            {t(
                              "provider.events.endedNeedsCompletionCue",
                              "This session has ended. Mark it completed to close registration and publish the recording.",
                            )}
                          </div>
                        )}
                        {showRecordingWarning && (
                          <>
                            <div
                              style={{
                                display: "flex",
                                gap: "6px",
                                alignItems: "flex-start",
                                marginTop: "9px",
                                background: "rgb(var(--c-amber-50))",
                                border:
                                  "1px solid rgb(var(--c-amber-200))",
                                borderRadius: "8px",
                                padding: "7px 9px",
                                fontSize: "12px",
                                color: "rgb(var(--c-amber-800))",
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
                                "No recording yet. Add the recording URL so attendees can watch it.",
                              )}
                            </div>
                            <div style={{ marginTop: "8px" }}>
                              <Button
                                variant="secondary"
                                icon={Link2}
                                aria-expanded={
                                  recordingQuickAddId === event.id
                                }
                                onClick={() =>
                                  setRecordingQuickAddId(
                                    recordingQuickAddId === event.id
                                      ? null
                                      : event.id,
                                  )
                                }
                              >
                                {t(
                                  "provider.events.addRecordingQuickAction",
                                  "Add recording",
                                )}
                              </Button>
                            </div>
                            {recordingQuickAddId === event.id && (
                              <div style={{ marginTop: "8px" }}>
                                <RecordingQuickAdd
                                  initialUrl={event.recordingUrl || ""}
                                  onSave={(url) =>
                                    saveRecordingUrl(event, url)
                                  }
                                  onCancel={() =>
                                    setRecordingQuickAddId(null)
                                  }
                                  t={t}
                                />
                              </div>
                            )}
                          </>
                        )}
                        {platformRecordingPending(event, lifecycle) && (
                          <p
                            role="note"
                            style={{
                              margin: "9px 0 0",
                              fontSize: "12px",
                              color: C.muted,
                              lineHeight: 1.5,
                            }}
                          >
                            {t(
                              "provider.events.recordingPendingPlatform",
                              "Recording pending — managed by Germany Assist.",
                            )}
                          </p>
                        )}
                        <div
                          style={{
                            display: "flex",
                            gap: "6px",
                            marginTop: "12px",
                            flexWrap: "wrap",
                            alignItems: "center",
                            position: "relative",
                          }}
                        >
                          <Button
                            variant="secondary"
                            onClick={() => setDetail(event)}
                          >
                            {t("provider.common.details")}
                          </Button>
                          {canEditEvent(event, lifecycle) && (
                            <Button
                              variant="secondary"
                              icon={Pencil}
                              onClick={() => startEdit(event)}
                            >
                              {t("provider.events.edit", "Edit")}
                            </Button>
                          )}
                          {canCompleteEvent(event) && (
                            <Button
                              variant="secondary"
                              icon={CheckCircle2}
                              onClick={() =>
                                setStatusTarget({
                                  event,
                                  action: "complete",
                                })
                              }
                            >
                              {t(
                                "provider.events.markCompleted",
                                "Mark completed",
                              )}
                            </Button>
                          )}
                          {canArchiveEvent(event) && (
                            <Button
                              variant="secondary"
                              icon={Archive}
                              onClick={() =>
                                setStatusTarget({
                                  event,
                                  action: "archive",
                                })
                              }
                            >
                              {t("provider.events.archiveEvent", "Archive")}
                            </Button>
                          )}
                          {!event.canManage && (
                            <Button
                              variant="secondary"
                              icon={ExternalLink}
                              onClick={() => setRegisterEvent(event)}
                              disabled={Boolean(closedLabel)}
                            >
                              {closedLabel ||
                                t(
                                  "provider.events.registerEvent",
                                  "Register for this event",
                                )}
                            </Button>
                          )}
                          {renderCardMenu(event, `card:${event.id}`)}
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
                  background: C.white,
                }}
              />
            </>
          )}
        </>
      )}

      {detail && (
        <EventDetailModal
          open={Boolean(detail)}
          onClose={() => setDetail(null)}
          title={detail.title}
          subtitle={[
            eventDateLabel(detail),
            eventTimeLabel(detail),
          ]
            .filter(Boolean)
            .join(" · ")}
          badges={detailBadges}
          overview={detailOverview}
          overviewLabel={t("provider.events.detail.overview", "Overview")}
          registrations={
            detail.canManage ? (
              <EventRegistrationsPanel
                scope="provider"
                eventId={detail.id}
                namespace="provider"
                eventStatus={detail.status}
                onChanged={() => load(page)}
                onCountChange={setDetailRegistrationCount}
              />
            ) : null
          }
          registrationsLabel={
            detail.canManage
              ? withCount(
                  t(
                    "provider.events.detail.registrations",
                    "Registrations",
                  ),
                  detailRegistrationCount,
                )
              : undefined
          }
          comments={
            showDetailComments ? (
              <EventComments
                eventId={detail.id}
                canModerate={Boolean(detail.canManage)}
                onCountChange={setDetailCommentCount}
              />
            ) : null
          }
          commentsLabel={
            showDetailComments
              ? withCount(
                  t("provider.events.detail.comments", "Comments"),
                  detailCommentCount,
                )
              : undefined
          }
          footer={detailFooter}
          width={640}
          tabsLabel={t(
            "provider.events.detail.tabsLabel",
            "Event details",
          )}
        />
      )}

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
              disabled={savingEvent}
              onClick={() => setCreateOpen(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button loading={savingEvent} onClick={createEvent}>
              {t("provider.events.publish", "Publish event")}
            </Button>
          </div>
        }
      >
        {eventFormError && <ErrorBox>{eventFormError}</ErrorBox>}
        <EventFormFields
          form={eventForm}
          onChange={updateEventForm}
          variant="provider"
          mode="create"
          errors={eventErrors}
        />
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
              disabled={savingEdit}
              onClick={() => setEditTarget(null)}
            >
              {t("common.cancel")}
            </Button>
            <Button loading={savingEdit} onClick={saveEdit}>
              {t("common.save", "Save")}
            </Button>
          </div>
        }
      >
        {editFormError && <ErrorBox>{editFormError}</ErrorBox>}
        <EventFormFields
          form={editForm}
          onChange={updateEditForm}
          variant="provider"
          mode="edit"
          errors={editErrors}
        />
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
          <Button
            loading={statusWorking}
            variant={
              statusTarget?.action === "cancel"
                ? "danger"
                : statusTarget?.action === "archive"
                  ? "secondary"
                  : "primary"
            }
            onClick={applyStatusChange}
          >
            {statusTarget
              ? statusActionLabel(statusTarget.action)
              : t("provider.events.statusConfirmAction", "Confirm")}
          </Button>
        </div>
      </Modal>

      <EventRegistrationModal
        event={registerEvent}
        open={Boolean(registerEvent)}
        onClose={() => setRegisterEvent(null)}
        onRegistered={() => load(page)}
      />
    </div>
  );
}

function withCount(label, count) {
  return count === null || count === undefined ? label : `${label} (${count})`;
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
