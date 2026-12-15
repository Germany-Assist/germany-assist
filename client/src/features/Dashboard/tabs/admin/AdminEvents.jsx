import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  CalendarPlus,
  Users,
  Video,
  RefreshCw,
  Pencil,
  Ban,
  Archive,
  CheckCircle2,
  ExternalLink,
  Search,
  AlertTriangle,
} from "lucide-react";
import {
  getAdminEvents,
  createAdminEvent,
  updateAdminEvent,
  changeAdminEventStatus,
} from "../../../../api/providerPortalApi";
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
  useSnack,
  errorText,
} from "../../../updatedDashboard/ui";
import { useT } from "../../../../i18n";
import {
  eventHostName,
  eventTimeLabel,
  todayDateString,
} from "../../../events/eventUtils";
import {
  eventToForm,
  eventToPayload,
  extractFieldErrors,
} from "../../../events/eventFormUtils";

const TABS = [
  { value: "all", labelKey: "admin.status.all" },
  { value: "active", labelKey: "admin.status.active" },
  { value: "completed", labelKey: "admin.status.completed" },
  { value: "cancelled", labelKey: "admin.status.cancelled" },
  { value: "archived", labelKey: "admin.status.archived" },
];

const statusTone = {
  active: "green",
  completed: "blue",
  cancelled: "red",
  archived: "gray",
};

function dateFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function emptyAdminForm() {
  return {
    title: "",
    description: "",
    thumbnail: "",
    eventDate: dateFromNow(14),
    startTime: "18:00",
    endTime: "19:00",
    timezone: "Europe/Berlin",
    registrationDeadline: dateFromNow(12),
    eventLink: "",
    capacity: 100,
    notes: "",
    recordingUrl: "",
  };
}

export default function AdminEvents() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
    counts: null,
  });
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [stats, setStats] = useState({
    active: 0,
    completed: 0,
    totalRegistrations: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyAdminForm);
  const [formErrors, setFormErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(
    async (targetPage = 1) => {
      setLoading(true);
      setError("");
      try {
        const params = { page: targetPage, limit: 20 };
        if (tab !== "all") params.status = tab;
        if (debouncedSearch) params.search = debouncedSearch;
        const data = await getAdminEvents(params);
        setEvents(data.data || []);
        setStats(
          data.stats || { active: 0, completed: 0, totalRegistrations: 0 },
        );
        setMeta(
          data.meta || {
            page: targetPage,
            limit: 20,
            total: (data.data || []).length,
            totalPages: 1,
            counts: null,
          },
        );
      } catch (err) {
        setEvents([]);
        setError(errorText(err, t));
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, tab, t],
  );

  useEffect(() => {
    load(page);
  }, [load, page]);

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

  const statusText = (status) => {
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
        return status;
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyAdminForm());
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

  const validate = () => {
    const errors = {};
    if (!form.title?.trim() || form.title.trim().length < 3) {
      errors.title = t("admin.events.validation.title");
    }
    if (String(form.description || "").trim().length < 100) {
      errors.description = t("admin.events.validation.description");
    }
    if (!form.eventDate) errors.eventDate = t("admin.events.validation.date");
    if (!form.startTime) {
      errors.startTime = t("admin.events.validation.startTime");
    }
    if (form.endTime && form.startTime && form.endTime <= form.startTime) {
      errors.endTime = t(
        "admin.events.validation.endTime",
        "End time must be after the start time.",
      );
    }
    if (!form.registrationDeadline) {
      errors.registrationDeadline = t("admin.events.validation.deadline");
    } else if (form.registrationDeadline > form.eventDate) {
      errors.registrationDeadline = t(
        "admin.events.validation.deadlineAfterDate",
      );
    }
    if (!/^https?:\/\/.+\..+/.test(String(form.eventLink || ""))) {
      errors.eventLink = t("admin.events.validation.link");
    }
    if (
      !Number.isInteger(Number(form.capacity)) ||
      Number(form.capacity) < 1 ||
      Number(form.capacity) > 1000
    ) {
      errors.capacity = t("admin.events.validation.capacity");
    }
    if (
      form.thumbnail?.trim() &&
      !/^https?:\/\/.+\..+/.test(form.thumbnail.trim())
    ) {
      errors.thumbnail = t("admin.events.validation.thumbnail");
    }
    if (
      form.recordingUrl?.trim() &&
      !/^https?:\/\/.+\..+/.test(form.recordingUrl.trim())
    ) {
      errors.recordingUrl = t("admin.events.validation.recording");
    }
    if (
      !editing &&
      form.eventDate &&
      form.eventDate < todayDateString()
    ) {
      errors.eventDate = t(
        "admin.events.validation.datePast",
        "Choose today or a future date for a new event.",
      );
    }
    return errors;
  };

  const save = async () => {
    const errors = validate();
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
      } else {
        await createAdminEvent(payload);
        showSnack(t("admin.events.published"));
      }
      setFormOpen(false);
      await load(page);
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      setFormErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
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

  const detailCompletedWithoutRecording =
    detail?.status === "completed" && !detail.recordingUrl;

  return (
    <div>
      {snack}
      <PageHeader
        title={t("nav.events")}
        subtitle={t("admin.events.subtitle")}
        actions={
          <>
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
          value={stats.active}
          hint={t("admin.events.stats.activeHint")}
          icon={Calendar}
          tone={C_GREEN}
        />
        <StatCard
          label={t("admin.events.stats.registrations")}
          value={stats.totalRegistrations}
          hint={t("admin.events.stats.allTime")}
          icon={Users}
          tone={C_BLUE}
        />
        <StatCard
          label={t("admin.status.completed")}
          value={stats.completed}
          hint={t(
            "admin.events.stats.completedSessions",
            "Completed sessions",
          )}
          icon={Video}
          tone={C_SKY}
        />
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "8px",
          marginBottom: "12px",
        }}
      >
        <div style={{ position: "relative", flex: "1 1 260px", maxWidth: "420px" }}>
          <label htmlFor="admin-events-search" className="sr-only">
            {t("admin.events.searchLabel", "Search events")}
          </label>
          <Search
            size={15}
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "10px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "rgb(var(--ink-400))",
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
              "Search by title or description",
            )}
            className="ga-input"
            style={{ paddingLeft: "32px", minHeight: "40px" }}
          />
        </div>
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

      <Card>
        <CardHeader
          title={t("admin.events.count", undefined, {
            count: meta.total ?? events.length,
          })}
          subtitle={t("admin.events.adminOnly")}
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
        ) : (
          <div style={{ overflowX: "auto" }} className="ga-scroll">
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "12px",
              }}
            >
              <thead>
                <tr style={{ color: C_MUTED, textAlign: "left" }}>
                  {[
                    t("admin.events.table.event"),
                    t("admin.events.table.dateTime"),
                    t("admin.events.table.capacity"),
                    t("admin.common.status"),
                    t("admin.events.table.actions"),
                  ].map((header) => (
                    <th
                      key={header}
                      style={{
                        padding: "9px 14px",
                        fontSize: "10px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        borderBottom: "1px solid rgb(var(--ink-900) / 0.10)",
                        whiteSpace: "nowrap",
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
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: "1px solid rgb(var(--ink-900) / 0.06)",
                      }}
                    >
                      <div style={{ fontWeight: 600 }}>{event.title}</div>
                      <div
                        style={{
                          fontSize: "11px",
                          color: C_MUTED,
                          maxWidth: "380px",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {event.description}
                      </div>
                    </td>
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: "1px solid rgb(var(--ink-900) / 0.06)",
                      }}
                    >
                      <div>{formatDate(event.eventDate)}</div>
                      <div style={{ fontSize: "11px", color: C_MUTED }}>
                        {eventTimeLabel(event)}
                      </div>
                    </td>
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: "1px solid rgb(var(--ink-900) / 0.06)",
                      }}
                    >
                      {event.registeredCount} / {event.capacity}
                    </td>
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: "1px solid rgb(var(--ink-900) / 0.06)",
                      }}
                    >
                      <Badge tone={statusTone[event.status] || "gray"}>
                        {statusText(event.status)}
                      </Badge>
                    </td>
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: "1px solid rgb(var(--ink-900) / 0.06)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          gap: "5px",
                          flexWrap: "wrap",
                        }}
                      >
                        <Button
                          variant="secondary"
                          onClick={() => setDetail(event)}
                          style={{ padding: "5px 9px", fontSize: "11px" }}
                        >
                          {t("admin.common.view")}
                        </Button>
                        {!["cancelled", "archived"].includes(event.status) && (
                          <Button
                            variant="ghost"
                            icon={Pencil}
                            onClick={() => openEdit(event)}
                            style={{ padding: "5px 9px", fontSize: "11px" }}
                          >
                            {t("admin.common.edit")}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={meta.page || page}
          pages={meta.totalPages || 1}
          loading={loading}
          onPrevious={() => setPage(Math.max((meta.page || page) - 1, 1))}
          onNext={() => setPage((meta.page || page) + 1)}
          style={{ borderTop: "1px solid rgb(var(--ink-900) / 0.08)" }}
        />
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        preventClose={saving}
        title={editing ? t("admin.events.editTitle") : t("admin.events.create")}
        subtitle={t("admin.events.publishHint")}
        width={640}
      >
        {formError && <ErrorBox>{formError}</ErrorBox>}
        <EventFormFields
          form={form}
          onChange={update}
          variant="admin"
          mode={editing ? "edit" : "create"}
          errors={formErrors}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "16px",
          }}
        >
          <Button variant="secondary" onClick={() => setFormOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button loading={saving} onClick={save}>
            {editing ? t("common.save") : t("admin.events.publish")}
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.title}
        subtitle={`${formatDate(detail?.eventDate)} · ${eventTimeLabel(detail)}`}
        width={640}
      >
        {detail && (
          <div>
            <div
              style={{
                display: "flex",
                gap: "6px",
                marginBottom: "10px",
                flexWrap: "wrap",
              }}
            >
              <Badge tone={statusTone[detail.status] || "gray"}>
                {statusText(detail.status)}
              </Badge>
              <Badge tone="sky">{t("admin.events.freeBadge")}</Badge>
              {detail.recordingUrl ? (
                <Badge tone="green">
                  {t(
                    "admin.events.recordingAvailableBadge",
                    "Recording available",
                  )}
                </Badge>
              ) : detailCompletedWithoutRecording ? (
                <Badge tone="warn">
                  {t("admin.events.recordingPendingBadge", "Recording pending")}
                </Badge>
              ) : null}
            </div>
            {detail.thumbnail && (
              <div
                style={{
                  marginBottom: "10px",
                  borderRadius: "10px",
                  overflow: "hidden",
                  border: "1px solid rgb(var(--ink-900) / 0.10)",
                }}
              >
                <EventThumbnail event={detail} height={140} />
              </div>
            )}
            <p
              style={{
                fontSize: "12.5px",
                color: C_MUTED,
                lineHeight: 1.6,
                margin: "0 0 12px",
              }}
            >
              {detail.description}
            </p>
            <div style={{ display: "grid", gap: "7px", fontSize: "12px" }}>
              <SummaryRow
                label={t("admin.events.host")}
                value={eventHostName(detail)}
              />
              <SummaryRow
                label={t("admin.events.fields.deadline")}
                value={formatDate(detail.registrationDeadline)}
              />
              <SummaryRow
                label={t("admin.events.table.capacity")}
                value={t("admin.events.registeredOf", undefined, {
                  registered: detail.registeredCount,
                  capacity: detail.capacity,
                })}
              />
              <SummaryRow
                label={t("admin.events.fields.link")}
                value={detail.eventLink}
              />
              {detail.notes && (
                <SummaryRow
                  label={t("admin.events.notes")}
                  value={detail.notes}
                />
              )}
              {detail.recordingUrl && (
                <SummaryRow
                  label={t("admin.events.fields.recordingUrl")}
                  value={detail.recordingUrl}
                />
              )}
            </div>
            {detailCompletedWithoutRecording && (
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
                  color: "rgb(var(--c-amber-600))",
                  lineHeight: 1.5,
                }}
              >
                <AlertTriangle
                  size={13}
                  style={{ flexShrink: 0, marginTop: "1px" }}
                  aria-hidden="true"
                />
                {t(
                  "admin.events.recordingMissing",
                  "This completed event has no recording URL yet. Add it from Edit.",
                )}
              </div>
            )}
            <div
              style={{
                display: "flex",
                gap: "6px",
                flexWrap: "wrap",
                marginTop: "10px",
              }}
            >
              {detail.eventLink && (
                <a
                  href={detail.eventLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ga-btn ga-btn-secondary"
                >
                  <ExternalLink size={14} aria-hidden="true" />
                  {t("admin.events.openLink")}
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
                  {t("admin.events.openRecording", "Open recording")}
                </a>
              )}
              {(detail.status === "active" || detail.recordingUrl) && (
                <Link
                  to={`/events/${detail.id}`}
                  className="ga-btn ga-btn-ghost"
                >
                  {t("admin.events.viewPublicPage", "View public page")}
                </Link>
              )}
            </div>

            <EventRegistrationsPanel
              scope="admin"
              eventId={detail.id}
              namespace="admin"
              onChanged={() => load(page)}
            />

            {(detail.status === "active" || detail.recordingUrl) && (
              <div
                style={{
                  marginTop: "18px",
                  borderTop: "1px solid rgb(var(--ink-900) / 0.10)",
                  paddingTop: "14px",
                }}
              >
                <EventComments eventId={detail.id} canModerate />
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
              {detail.status === "active" && (
                <>
                  <Button
                    variant="secondary"
                    icon={CheckCircle2}
                    onClick={() => askStatus(detail, "complete")}
                  >
                    {t("admin.events.markCompleted")}
                  </Button>
                  <Button
                    variant="danger"
                    icon={Ban}
                    onClick={() => askStatus(detail, "cancel")}
                  >
                    {t("admin.events.cancelEvent")}
                  </Button>
                </>
              )}
              {detail.status !== "archived" && (
                <Button
                  variant="ghost"
                  icon={Archive}
                  onClick={() => askStatus(detail, "archive")}
                >
                  {t("admin.events.archive")}
                </Button>
              )}
              {["cancelled", "archived"].includes(detail.status) && (
                <Button
                  variant="success"
                  icon={CalendarPlus}
                  onClick={() => askStatus(detail, "activate")}
                >
                  {t("admin.events.reactivate")}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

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
      >
        <p
          style={{
            margin: 0,
            fontSize: "13px",
            lineHeight: 1.6,
            color: C_MUTED,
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
            disabled={working}
            onClick={() => setStatusTarget(null)}
          >
            {t("common.cancel")}
          </Button>
          <Button loading={working} onClick={changeStatus}>
            {t("admin.events.statusConfirmAction", "Confirm")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

const C_GREEN = "rgb(var(--c-emerald-600))";
const C_BLUE = "rgb(var(--solid))";
const C_SKY = "rgb(var(--c-cyan-600))";
const C_MUTED = "rgb(var(--ink-500))";

function SummaryRow({ label, value }) {
  return (
    <div
      style={{ display: "flex", gap: "12px", justifyContent: "space-between" }}
    >
      <span style={{ color: C_MUTED, flexShrink: 0 }}>{label}</span>
      <span
        style={{ fontWeight: 600, textAlign: "right", wordBreak: "break-word" }}
      >
        {value || "—"}
      </span>
    </div>
  );
}
