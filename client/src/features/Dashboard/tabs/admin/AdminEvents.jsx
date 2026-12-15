import React, { useCallback, useEffect, useMemo, useState } from "react";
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
} from "lucide-react";
import {
  getAdminEvents,
  createAdminEvent,
  updateAdminEvent,
  changeAdminEventStatus,
} from "../../../../api/providerPortalApi";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  Textarea,
  Select,
  Field,
  Tabs,
  StatCard,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  formatDate,
  useSnack,
  errorText,
  C,
} from "../../../updatedDashboard/ui";
import { useT } from "../../../../i18n";

const TIMEZONES = [
  "Europe/Berlin",
  "Europe/London",
  "Europe/Paris",
  "Asia/Dubai",
  "America/New_York",
  "UTC",
];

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
  return date.toISOString().slice(0, 10);
}

const emptyForm = {
  title: "",
  description: "",
  thumbnail: "",
  eventDate: dateFromNow(14),
  startTime: "18:00",
  timezone: "Europe/Berlin",
  registrationDeadline: dateFromNow(12),
  eventLink: "",
  capacity: 100,
  notes: "",
  recordingUrl: "",
};

export default function AdminEvents() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({
    active: 0,
    completed: 0,
    totalRegistrations: 0,
  });
  const [tab, setTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState(null);
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAdminEvents({ limit: 100, status: "all" });
      setEvents(data.data || []);
      setStats(
        data.stats || { active: 0, completed: 0, totalRegistrations: 0 },
      );
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      all: events.length,
      active: events.filter((event) => event.status === "active").length,
      completed: events.filter((event) => event.status === "completed").length,
      cancelled: events.filter((event) => event.status === "cancelled").length,
      archived: events.filter((event) => event.status === "archived").length,
    }),
    [events],
  );

  const filtered = useMemo(
    () =>
      tab === "all" ? events : events.filter((event) => event.status === tab),
    [events, tab],
  );

  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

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
    setForm({
      ...emptyForm,
      eventDate: dateFromNow(14),
      registrationDeadline: dateFromNow(12),
      recordingUrl: "",
    });
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (event) => {
    setEditing(event);
    setForm({
      title: event.title || "",
      description: event.description || "",
      thumbnail: event.thumbnail || "",
      eventDate: event.eventDate,
      startTime: event.startTime,
      timezone: event.timezone || "Europe/Berlin",
      registrationDeadline: event.registrationDeadline,
      eventLink: event.eventLink,
      capacity: event.capacity,
      notes: event.notes || "",
      recordingUrl: event.recordingUrl || "",
    });
    setFormError("");
    setFormOpen(true);
  };

  const validate = () => {
    if (!form.title.trim() || form.title.trim().length < 3)
      return t("admin.events.validation.title");
    if (form.description.trim().length < 100)
      return t("admin.events.validation.description");
    if (!form.eventDate) return t("admin.events.validation.date");
    if (!form.startTime) return t("admin.events.validation.startTime");
    if (!form.registrationDeadline)
      return t("admin.events.validation.deadline");
    if (form.registrationDeadline > form.eventDate)
      return t("admin.events.validation.deadlineAfterDate");
    if (!/^https?:\/\/.+\..+/.test(form.eventLink))
      return t("admin.events.validation.link");
    if (!Number.isInteger(Number(form.capacity)) || Number(form.capacity) < 1 || Number(form.capacity) > 1000)
      return t("admin.events.validation.capacity");
    if (
      form.thumbnail?.trim() &&
      !/^https?:\/\/.+\..+/.test(form.thumbnail.trim())
    )
      return t("admin.events.validation.thumbnail");
    if (
      form.recordingUrl?.trim() &&
      !/^https?:\/\/.+\..+/.test(form.recordingUrl.trim())
    )
      return t("admin.events.validation.recording");
    return "";
  };

  const save = async () => {
    const message = validate();
    if (message) {
      setFormError(message);
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        ...form,
        capacity: Number(form.capacity),
        thumbnail: form.thumbnail?.trim() || null,
        notes: form.notes?.trim() || null,
        recordingUrl: form.recordingUrl?.trim() || null,
      };
      if (editing) {
        await updateAdminEvent(editing.id, payload);
        showSnack(t("admin.events.updated"));
      } else {
        await createAdminEvent(payload);
        showSnack(t("admin.events.published"));
      }
      setFormOpen(false);
      load();
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (event, action) => {
    setWorking(true);
    try {
      const updated = await changeAdminEventStatus(event.id, action);
      setEvents((rows) =>
        rows.map((row) => (row.id === event.id ? updated : row)),
      );
      setDetail(null);
      const markedMessages = {
        cancel: t("admin.events.markedCancelled"),
        archive: t("admin.events.markedArchived"),
        complete: t("admin.events.markedCompleted"),
        activate: t("admin.events.markedActive"),
      };
      showSnack(markedMessages[action] || t("admin.events.markedActive"));
      load();
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setWorking(false);
    }
  };

  return (
    <div>
      {snack}
      <PageHeader
        title={t("nav.events")}
        subtitle={t("admin.events.subtitle")}
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              {t("admin.common.refresh")}
            </Button>
            <Button icon={CalendarPlus} onClick={openCreate}>
              {t("admin.events.create")}
            </Button>
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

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
          tone={C.green}
        />
        <StatCard
          label={t("admin.events.stats.registrations")}
          value={stats.totalRegistrations}
          hint={t("admin.events.stats.allTime")}
          icon={Users}
          tone={C.blue}
        />
        <StatCard
          label={t("admin.status.completed")}
          value={stats.completed}
          hint={t("admin.events.stats.recordings")}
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
        onChange={setTab}
      />

      <Card>
        <CardHeader
          title={t("admin.events.count", undefined, { count: filtered.length })}
          subtitle={t("admin.events.adminOnly")}
        />
        {loading ? (
          <Loading label={t("admin.events.loading")} />
        ) : filtered.length === 0 ? (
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
                <tr style={{ color: C.muted, textAlign: "left" }}>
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
                        borderBottom: `1px solid ${C.border}`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((event) => (
                  <tr key={event.id} className="ga-row">
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                      }}
                    >
                      <div style={{ fontWeight: 600 }}>{event.title}</div>
                      <div
                        style={{
                          fontSize: "10.5px",
                          color: C.muted,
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
                        borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                      }}
                    >
                      <div>{formatDate(event.eventDate)}</div>
                      <div style={{ fontSize: "10.5px", color: C.muted }}>
                        {event.startTime} · {event.timezone}
                      </div>
                    </td>
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                      }}
                    >
                      {event.registeredCount} / {event.capacity}
                    </td>
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                      }}
                    >
                      <Badge tone={statusTone[event.status] || "gray"}>
                        {statusText(event.status)}
                      </Badge>
                    </td>
                    <td
                      style={{
                        padding: "11px 14px",
                        borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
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
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? t("admin.events.editTitle") : t("admin.events.create")}
        subtitle={t("admin.events.publishHint")}
        width={620}
      >
        <ErrorBox>{formError}</ErrorBox>
        <div style={{ display: "grid", gap: "11px" }}>
          <Field
            label={t("admin.events.fields.title")}
            required
            hint={t("admin.events.fields.titleHint", undefined, {
              count: form.title.length,
            })}
          >
            <Input
              maxLength={80}
              value={form.title}
              onChange={(event) => update("title", event.target.value)}
              placeholder={t("admin.events.fields.titlePlaceholder")}
            />
          </Field>
          <Field
            label={t("admin.events.fields.description")}
            required
            hint={t("admin.events.fields.descriptionHint", undefined, {
              count: form.description.length,
            })}
          >
            <Textarea
              maxLength={2000}
              required
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              placeholder={t("admin.events.fields.descriptionPlaceholder")}
              style={{ minHeight: "92px" }}
            />
          </Field>
          <div
            className="ga-grid-2"
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
            }}
          >
            <Field label={t("admin.events.fields.date")} required>
              <Input
                type="date"
                value={form.eventDate}
                onChange={(event) => update("eventDate", event.target.value)}
              />
            </Field>
            <Field label={t("admin.events.fields.startTime")} required>
              <Input
                type="time"
                value={form.startTime}
                onChange={(event) => update("startTime", event.target.value)}
              />
            </Field>
            <Field label={t("admin.events.fields.timezone")}>
              <Select
                value={form.timezone}
                onChange={(event) => update("timezone", event.target.value)}
              >
                {TIMEZONES.map((timezone) => (
                  <option key={timezone} value={timezone}>
                    {timezone}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("admin.events.fields.deadline")} required>
              <Input
                type="date"
                value={form.registrationDeadline}
                max={form.eventDate}
                onChange={(event) =>
                  update("registrationDeadline", event.target.value)
                }
              />
            </Field>
            <Field label={t("admin.events.fields.capacity")} required>
              <Input
                type="number"
                min={1}
                max={1000}
                value={form.capacity}
                onChange={(event) => update("capacity", event.target.value)}
              />
            </Field>
            <Field
              label={t("admin.events.fields.pricing")}
              hint={t("admin.events.fields.pricingHint")}
            >
              <Input value={t("admin.events.fields.freeValue")} disabled />
            </Field>
          </div>
          <Field
            label={t("admin.events.fields.link")}
            required
            hint={t("admin.events.fields.linkHint")}
          >
            <Input
              value={form.eventLink}
              onChange={(event) => update("eventLink", event.target.value)}
              placeholder="https://meet.google.com/…"
            />
          </Field>
          <Field
            label={t("admin.events.fields.thumbnail")}
            hint={t("admin.events.fields.thumbnailHint")}
          >
            <Input
              value={form.thumbnail}
              onChange={(event) => update("thumbnail", event.target.value)}
              placeholder="https://…"
            />
          </Field>
          <Field
            label={t("admin.events.fields.notes")}
            hint={t("admin.events.fields.notesHint", undefined, {
              count: form.notes.length,
            })}
          >
            <Input
              maxLength={500}
              value={form.notes}
              onChange={(event) => update("notes", event.target.value)}
              placeholder={t("admin.events.fields.notesPlaceholder")}
            />
          </Field>
          <Field
            label={t("admin.events.fields.recordingUrl")}
            hint={t("admin.events.fields.recordingUrlHint")}
          >
            <Input
              value={form.recordingUrl}
              onChange={(event) => update("recordingUrl", event.target.value)}
              placeholder="https://…"
            />
          </Field>
        </div>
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
        subtitle={`${formatDate(detail?.eventDate)} · ${detail?.startTime} ${detail?.timezone || ""}`}
        width={560}
      >
        {detail && (
          <div>
            <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
              <Badge tone={statusTone[detail.status] || "gray"}>
                {statusText(detail.status)}
              </Badge>
              <Badge tone="sky">{t("admin.events.freeBadge")}</Badge>
              {detail.isRecorded && (
                <Badge tone="blue">{t("admin.events.alwaysRecorded")}</Badge>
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
                label={t("admin.events.host")}
                value={detail.hostName}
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
            <div
              style={{
                display: "flex",
                gap: "6px",
                flexWrap: "wrap",
                marginTop: "16px",
                justifyContent: "flex-end",
              }}
            >
              <a href={detail.eventLink} target="_blank" rel="noreferrer">
                <Button variant="secondary" icon={ExternalLink}>
                  {t("admin.events.openLink")}
                </Button>
              </a>
              {detail.status === "active" && (
                <>
                  <Button
                    variant="secondary"
                    icon={CheckCircle2}
                    loading={working}
                    onClick={() => changeStatus(detail, "complete")}
                  >
                    {t("admin.events.markCompleted")}
                  </Button>
                  <Button
                    variant="danger"
                    icon={Ban}
                    loading={working}
                    onClick={() => changeStatus(detail, "cancel")}
                  >
                    {t("admin.events.cancelEvent")}
                  </Button>
                </>
              )}
              {detail.status !== "archived" && (
                <Button
                  variant="ghost"
                  icon={Archive}
                  loading={working}
                  onClick={() => changeStatus(detail, "archive")}
                >
                  {t("admin.events.archive")}
                </Button>
              )}
              {["cancelled", "archived"].includes(detail.status) && (
                <Button
                  variant="success"
                  icon={CalendarPlus}
                  loading={working}
                  onClick={() => changeStatus(detail, "activate")}
                >
                  {t("admin.events.reactivate")}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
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
