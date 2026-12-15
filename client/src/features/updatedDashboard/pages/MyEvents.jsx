import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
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
import { useT } from "../../../i18n";
import {
  PageHeader,
  Card,
  Badge,
  Button,
  Tabs,
  StatCard,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  Pagination,
  Field,
  Input,
  Textarea,
  useSnack,
  formatDate,
  errorText,
  C,
} from "../ui";

const TABS = [
  { value: "all", labelKey: "provider.common.all" },
  { value: "active", labelKey: "provider.status.active" },
  { value: "completed", labelKey: "provider.status.completed" },
  { value: "cancelled", labelKey: "provider.status.cancelled" },
  { value: "archived", labelKey: "provider.status.archived" },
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

const EMPTY_EVENT_FORM = {
  title: "",
  description: "",
  thumbnail: "",
  eventDate: "",
  startTime: "18:00",
  timezone: "Europe/Berlin",
  registrationDeadline: "",
  eventLink: "",
  capacity: 50,
  notes: "",
  isRecorded: true,
  recordingUrl: "",
};

const OPTIONAL_EVENT_FIELDS = [
  "thumbnail",
  "notes",
  "recordingUrl",
  "timezone",
];

/* Never post untouched optional inputs as empty strings: the API stores null
 * for a cleared file/link and keeps the existing value otherwise. */
function eventToPayload(form, { isEdit = false } = {}) {
  const payload = {
    title: String(form.title || "").trim(),
    description: String(form.description || "").trim(),
    eventDate: form.eventDate,
    startTime: form.startTime,
    registrationDeadline: form.registrationDeadline,
    capacity: Number(form.capacity) || 1,
  };
  if (isEdit) {
    payload.eventLink = String(form.eventLink || "").trim();
    payload.thumbnail = String(form.thumbnail || "").trim() || null;
    payload.notes = String(form.notes || "").trim() || null;
    payload.recordingUrl = String(form.recordingUrl || "").trim() || null;
    payload.timezone = String(form.timezone || "").trim() || "Europe/Berlin";
    return payload;
  }
  payload.eventLink = String(form.eventLink || "").trim();
  OPTIONAL_EVENT_FIELDS.forEach((field) => {
    const value = String(form[field] || "").trim();
    if (value) payload[field] = value;
  });
  return payload;
}

function isPastEvent(event) {
  if (!event) return false;
  if (event.status === "completed") return true;
  if (!event.eventDate) return false;
  const date = new Date(`${event.eventDate}T23:59:59`);
  return !Number.isNaN(date.getTime()) && date.getTime() < Date.now();
}

function eventToForm(event) {
  return {
    title: event.title || "",
    description: event.description || "",
    thumbnail: event.thumbnail || "",
    eventDate: event.eventDate || "",
    startTime: event.startTime || "18:00",
    timezone: event.timezone || "Europe/Berlin",
    registrationDeadline: event.registrationDeadline || "",
    eventLink: event.eventLink || "",
    capacity: event.capacity || 1,
    notes: event.notes || "",
    recordingUrl: event.recordingUrl || "",
  };
}

export default function MyEvents() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
    counts: null,
  });
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT_FORM);
  const [savingEvent, setSavingEvent] = useState(false);
  const [stats, setStats] = useState({
    active: 0,
    completed: 0,
    totalRegistrations: 0,
  });
  const [tab, setTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [registerEvent, setRegisterEvent] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_EVENT_FORM);
  const [savingEdit, setSavingEdit] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusWorking, setStatusWorking] = useState(false);
  const loadRequestRef = useRef(0);

  const load = useCallback(
    async (targetPage = 1, status = "all") => {
      const requestId = ++loadRequestRef.current;
      setLoading(true);
      setError("");
      try {
        const params = { page: targetPage, limit: 12 };
        if (status !== "all") params.status = status;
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
    load(page, tab);
  }, [load, page, tab]);

  const filtered = events;

  const counts = meta.counts || {
    all: events.length,
    active: events.filter((event) => event.status === "active").length,
    completed: events.filter((event) => event.status === "completed").length,
    cancelled: events.filter((event) => event.status === "cancelled").length,
    archived: events.filter((event) => event.status === "archived").length,
  };

  const updateEventForm = (key, value) =>
    setEventForm((current) => ({ ...current, [key]: value }));

  const createEvent = async () => {
    setSavingEvent(true);
    try {
      await createProviderEvent(eventToPayload(eventForm));
      showSnack(t("provider.events.created", "Event published successfully."));
      setCreateOpen(false);
      setEventForm(EMPTY_EVENT_FORM);
      await load(page, tab);
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setSavingEvent(false);
    }
  };

  const startEdit = (event) => {
    setEditTarget(event);
    setEditForm(eventToForm(event));
  };

  const updateEditForm = (key, value) =>
    setEditForm((current) => ({ ...current, [key]: value }));

  const saveEdit = async () => {
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      const payload = eventToPayload(editForm, { isEdit: true });
      // The server rejects isRecorded:false; every session is recorded.
      payload.isRecorded = true;
      await updateProviderEvent(editTarget.id, payload);
      showSnack(t("provider.events.updated", "Event updated."));
      setEditTarget(null);
      await load(page, tab);
    } catch (err) {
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
      await load(page, tab);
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
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title={t("home.events")}
        subtitle={t("provider.events.subtitle")}
        actions={
          <>
            <Button to="/dashboard/event-library" variant="secondary" icon={Video}>
                {t("provider.events.library")}
              </Button>
            <Button icon={Plus} onClick={() => setCreateOpen(true)}>
              {t("provider.events.create", "Create event")}
            </Button>
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={loading}
              onClick={() => load(page, tab)}
            >
              {t("provider.common.refresh")}
            </Button>
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <div
        style={{
          display: "flex",
          gap: "8px",
          alignItems: "flex-start",
          background: "rgb(var(--ink-900) / 0.05)",
          border: `1px solid ${C.border}`,
          borderRadius: "9px",
          padding: "10px 13px",
          marginBottom: "14px",
          fontSize: "11.5px",
          color: C.muted,
        }}
      >
        <Info
          size={14}
          color={C.blue}
          style={{ flexShrink: 0, marginTop: "1px" }}
        />
        {t("provider.events.info")}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "8px",
          flexWrap: "wrap",
          marginBottom: "6px",
        }}
      >
        <div
          style={{
            fontSize: "10px",
            fontWeight: 700,
            letterSpacing: "0.07em",
            textTransform: "uppercase",
            color: C.muted,
          }}
        >
          {t("provider.events.ownStatsTitle", "Your events")}
        </div>
      </div>
      <div
        className="ga-grid-3"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: "10px",
          marginBottom: "14px",
        }}
      >
        <StatCard
          label={t("provider.events.ownActive", "Your active events")}
          value={ownStats.active}
          hint={t("provider.events.openRegistration")}
          icon={Calendar}
          tone={C.green}
        />
        <StatCard
          label={t(
            "provider.events.ownRegistrations",
            "Registrations for your events",
          )}
          value={ownStats.totalRegistrations}
          hint={t("provider.clients.allTime")}
          icon={Users}
          tone={C.blue}
        />
        <StatCard
          label={t("provider.events.ownCompleted", "Your completed events")}
          value={ownStats.completed}
          hint={t("provider.events.recordingsAvailable")}
          icon={Video}
          tone={C.sky}
        />
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "8px",
          flexWrap: "wrap",
          marginBottom: "6px",
        }}
      >
        <div
          style={{
            fontSize: "10px",
            fontWeight: 700,
            letterSpacing: "0.07em",
            textTransform: "uppercase",
            color: C.muted,
          }}
        >
          {t("provider.events.platformStatsTitle", "Platform events")}
        </div>
      </div>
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
          label={t(
            "provider.events.platformActive",
            "Platform active events",
          )}
          value={platformStats.active}
          hint={t("provider.events.openRegistration")}
          icon={Calendar}
          tone={C.green}
        />
        <StatCard
          label={t(
            "provider.events.platformRegistrations",
            "Platform registrations",
          )}
          value={platformStats.totalRegistrations}
          hint={t("provider.clients.allTime")}
          icon={Users}
          tone={C.blue}
        />
        <StatCard
          label={t(
            "provider.events.platformCompleted",
            "Platform completed events",
          )}
          value={platformStats.completed}
          hint={t("provider.events.recordingsAvailable")}
          icon={Video}
          tone={C.sky}
        />
      </div>

      <Tabs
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

      {loading ? (
        <Loading label={t("provider.events.loading")} />
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            title={t("provider.events.emptyTitle")}
            text={t("provider.events.emptyText")}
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
          {filtered.map((event) => (
            <Card key={event.id} style={{ overflow: "hidden" }}>
              <div
                style={{
                  height: "96px",
                  background: event.thumbnail
                    ? `url(${event.thumbnail}) center/cover`
                    : "linear-gradient(120deg, rgb(var(--ink-900) / 0.12), rgb(var(--ink-400) / 0.18))",
                  position: "relative",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: "9px",
                    left: "9px",
                    display: "flex",
                    gap: "5px",
                  }}
                >
                  <Badge tone={statusTone[event.status] || "gray"}>
                    {t(statusKey(event.status))}
                  </Badge>
                  <Badge tone="sky">{t("provider.events.freeBadge")}</Badge>
                  <Badge tone={event.canManage ? "green" : "gray"}>
                    {event.canManage
                      ? t("provider.events.ownedBadge", "Your event")
                      : t("provider.events.platformBadge", "Platform")}
                  </Badge>
                </div>
                {event.status === "active" && (
                  <div
                    style={{ position: "absolute", top: "9px", right: "9px" }}
                  >
                    <Badge tone="red">
                      <Radio size={9} /> {t("provider.events.liveSoon")}
                    </Badge>
                  </div>
                )}
              </div>
              <div style={{ padding: "13px 15px" }}>
                <div
                  style={{ fontSize: "13.5px", fontWeight: 600, color: C.text }}
                >
                  {event.title}
                </div>
                <div
                  style={{
                    fontSize: "11.5px",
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
                    fontSize: "11px",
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
                    <Calendar size={12} /> {formatDate(event.eventDate)}
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <Clock size={12} /> {event.startTime} · {event.timezone}
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <Users size={12} /> {event.registeredCount}/{event.capacity}
                  </span>
                </div>
                {isPastEvent(event) && !event.recordingUrl && (
                  <div
                    style={{
                      display: "flex",
                      gap: "6px",
                      alignItems: "flex-start",
                      marginTop: "9px",
                      background: "rgb(var(--c-amber-600) / 0.07)",
                      border: "1px solid rgb(var(--c-amber-600) / 0.18)",
                      borderRadius: "8px",
                      padding: "7px 9px",
                      fontSize: "11px",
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
                <div style={{ display: "flex", gap: "6px", marginTop: "12px", flexWrap: "wrap" }}>
                  <Button
                    variant="secondary"
                    onClick={() => setDetail(event)}
                    style={{ padding: "5px 10px", fontSize: "11px" }}
                  >
                    {t("provider.common.details")}
                  </Button>
                  {event.canManage &&
                    !["cancelled", "archived"].includes(event.status) && (
                      <Button
                        variant="secondary"
                        icon={Pencil}
                        onClick={() => startEdit(event)}
                        style={{ padding: "5px 10px", fontSize: "11px" }}
                      >
                        {t("provider.events.edit", "Edit")}
                      </Button>
                    )}
                  {!event.canManage && (
                    <Button
                      variant="ghost"
                      icon={ExternalLink}
                      onClick={() => setRegisterEvent(event)}
                      disabled={event.registrationOpen === false}
                      style={{ padding: "5px 10px", fontSize: "11px" }}
                    >
                      {event.registrationOpen === false
                        ? t("provider.events.closed")
                        : t("provider.events.register")}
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
                          setStatusTarget({ event, action: item.action })
                        }
                        style={{ padding: "5px 10px", fontSize: "11px" }}
                      >
                        {item.label}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </Card>
          ))}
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

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.title}
        subtitle={`${formatDate(detail?.eventDate)} · ${detail?.startTime} ${detail?.timezone || ""}`}
        width={560}
      >
        {detail && (
          <div>
            <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
              <Badge tone={statusTone[detail.status] || "gray"}>
                {t(statusKey(detail.status))}
              </Badge>
              <Badge tone="sky">{t("provider.events.freeBadge")}</Badge>
              <Badge tone={detail.canManage ? "green" : "gray"}>
                {detail.canManage
                  ? t("provider.events.ownedBadge", "Your event")
                  : t("provider.events.platformBadge", "Platform")}
              </Badge>
              {detail.isRecorded && (
                <Badge tone="blue">{t("provider.events.alwaysRecorded")}</Badge>
              )}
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
                value={detail.hostName}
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
            {isPastEvent(detail) && !detail.recordingUrl && (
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
                  fontSize: "11.5px",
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
                  disabled={detail.registrationOpen === false}
                >
                  {detail.registrationOpen === false
                    ? t("provider.events.registrationClosed")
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
        <div style={{ display: "grid", gap: "10px" }}>
          <Field label={t("provider.events.titleLabel", "Title")} required>
            <Input
              value={eventForm.title}
              maxLength={80}
              onChange={(event) => updateEventForm("title", event.target.value)}
            />
          </Field>
          <Field
            label={t("provider.events.descriptionLabel", "Description")}
            required
            hint={t(
              "provider.events.descriptionHint",
              "At least 100 characters so attendees know what to expect.",
            )}
          >
            <Textarea
              rows={4}
              value={eventForm.description}
              maxLength={2000}
              onChange={(event) =>
                updateEventForm("description", event.target.value)
              }
            />
          </Field>
          <Field
            label={t("provider.events.thumbnailLabel", "Thumbnail URL")}
            hint={t(
              "provider.events.thumbnailHint",
              "Shown in the event catalogue and in social previews.",
            )}
          >
            <Input
              value={eventForm.thumbnail}
              placeholder="https://…"
              onChange={(event) =>
                updateEventForm("thumbnail", event.target.value)
              }
            />
          </Field>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "10px",
            }}
          >
            <Field
              label={t("provider.events.dateLabel", "Event date")}
              required
            >
              <Input
                type="date"
                value={eventForm.eventDate}
                onChange={(event) =>
                  updateEventForm("eventDate", event.target.value)
                }
              />
            </Field>
            <Field
              label={t("provider.events.startLabel", "Start time")}
              required
            >
              <Input
                type="time"
                value={eventForm.startTime}
                onChange={(event) =>
                  updateEventForm("startTime", event.target.value)
                }
              />
            </Field>
            <Field
              label={t(
                "provider.events.deadlineLabel",
                "Registration deadline",
              )}
              required
            >
              <Input
                type="date"
                value={eventForm.registrationDeadline}
                onChange={(event) =>
                  updateEventForm("registrationDeadline", event.target.value)
                }
              />
            </Field>
            <Field
              label={t("provider.events.capacityLabel", "Capacity")}
              required
            >
              <Input
                type="number"
                min={1}
                value={eventForm.capacity}
                onChange={(event) =>
                  updateEventForm("capacity", event.target.value)
                }
              />
            </Field>
          </div>
          <Field
            label={t("provider.events.linkLabel", "Join link")}
            required
            hint={t(
              "provider.events.linkHint",
              "The link is only sent to registered attendees.",
            )}
          >
            <Input
              value={eventForm.eventLink}
              placeholder="https://meet.google.com/…"
              onChange={(event) =>
                updateEventForm("eventLink", event.target.value)
              }
            />
          </Field>
          <Field label={t("provider.events.timezoneLabel", "Timezone")}>
            <Input
              value={eventForm.timezone}
              onChange={(event) =>
                updateEventForm("timezone", event.target.value)
              }
            />
          </Field>
          <Field label={t("provider.events.notesLabel", "Notes for attendees")}>
            <Input
              value={eventForm.notes}
              maxLength={500}
              onChange={(event) => updateEventForm("notes", event.target.value)}
            />
          </Field>
        </div>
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
        <div style={{ display: "grid", gap: "10px" }}>
          <Field label={t("provider.events.titleLabel", "Title")} required>
            <Input
              value={editForm.title}
              maxLength={80}
              onChange={(event) =>
                updateEditForm("title", event.target.value)
              }
            />
          </Field>
          <Field
            label={t("provider.events.descriptionLabel", "Description")}
            required
            hint={t(
              "provider.events.descriptionHint",
              "At least 100 characters so attendees know what to expect.",
            )}
          >
            <Textarea
              rows={4}
              value={editForm.description}
              maxLength={2000}
              onChange={(event) =>
                updateEditForm("description", event.target.value)
              }
            />
          </Field>
          <Field
            label={t("provider.events.thumbnailLabel", "Thumbnail URL")}
            hint={t(
              "provider.events.thumbnailHint",
              "Shown in the event catalogue and in social previews.",
            )}
          >
            <Input
              value={editForm.thumbnail}
              placeholder="https://…"
              onChange={(event) =>
                updateEditForm("thumbnail", event.target.value)
              }
            />
          </Field>
          <Field
            label={t("provider.events.linkLabel", "Join link")}
            required
            hint={t(
              "provider.events.linkHint",
              "The link is only sent to registered attendees.",
            )}
          >
            <Input
              value={editForm.eventLink}
              placeholder="https://meet.google.com/…"
              onChange={(event) =>
                updateEditForm("eventLink", event.target.value)
              }
            />
          </Field>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "10px",
            }}
          >
            <Field
              label={t("provider.events.dateLabel", "Event date")}
              required
            >
              <Input
                type="date"
                value={editForm.eventDate}
                onChange={(event) =>
                  updateEditForm("eventDate", event.target.value)
                }
              />
            </Field>
            <Field
              label={t("provider.events.startLabel", "Start time")}
              required
            >
              <Input
                type="time"
                value={editForm.startTime}
                onChange={(event) =>
                  updateEditForm("startTime", event.target.value)
                }
              />
            </Field>
            <Field
              label={t(
                "provider.events.deadlineLabel",
                "Registration deadline",
              )}
              required
            >
              <Input
                type="date"
                value={editForm.registrationDeadline}
                onChange={(event) =>
                  updateEditForm("registrationDeadline", event.target.value)
                }
              />
            </Field>
            <Field
              label={t("provider.events.capacityLabel", "Capacity")}
              required
            >
              <Input
                type="number"
                min={1}
                value={editForm.capacity}
                onChange={(event) =>
                  updateEditForm("capacity", event.target.value)
                }
              />
            </Field>
          </div>
          <Field
            label={t("provider.events.recordingUrlLabel", "Recording URL")}
            hint={t(
              "provider.events.recordingUrlHint",
              "Publish the recording link here after the session. Attendees only see it once it is set.",
            )}
          >
            <Input
              value={editForm.recordingUrl}
              placeholder="https://…"
              onChange={(event) =>
                updateEditForm("recordingUrl", event.target.value)
              }
            />
          </Field>
          <div
            style={{
              display: "flex",
              gap: "6px",
              alignItems: "flex-start",
              background: C.light,
              border: `1px solid ${C.border}`,
              borderRadius: "8px",
              padding: "8px 10px",
              fontSize: "11px",
              color: C.muted,
              lineHeight: 1.5,
            }}
          >
            <Info size={12} style={{ flexShrink: 0, marginTop: "1px" }} />
            {t(
              "provider.events.recordingLocked",
              "Every session is recorded. Recording cannot be turned off.",
            )}
          </div>
          <Field label={t("provider.events.timezoneLabel", "Timezone")}>
            <Input
              value={editForm.timezone}
              onChange={(event) =>
                updateEditForm("timezone", event.target.value)
              }
            />
          </Field>
          <Field label={t("provider.events.notesLabel", "Notes for attendees")}>
            <Input
              value={editForm.notes}
              maxLength={500}
              onChange={(event) =>
                updateEditForm("notes", event.target.value)
              }
            />
          </Field>
        </div>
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
        <p style={{ margin: 0, fontSize: "12.5px", lineHeight: 1.6, color: C.muted }}>
          {t(
            "provider.events.statusConfirmBodyImmediate",
            "Update the status of {title}? This takes effect immediately.",
            { title: statusTarget?.event?.title || "" },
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
        onRegistered={() => load(page, tab)}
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
