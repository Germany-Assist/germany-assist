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

const TIMEZONES = [
  "Europe/Berlin",
  "Europe/London",
  "Europe/Paris",
  "Asia/Dubai",
  "America/New_York",
  "UTC",
];

const TABS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "archived", label: "Archived" },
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
};

export default function AdminEvents() {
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
      setStats(data.stats || { active: 0, completed: 0, totalRegistrations: 0 });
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
    () => (tab === "all" ? events : events.filter((event) => event.status === tab)),
    [events, tab],
  );

  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, eventDate: dateFromNow(14), registrationDeadline: dateFromNow(12) });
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
    });
    setFormError("");
    setFormOpen(true);
  };

  const validate = () => {
    if (!form.title.trim() || form.title.trim().length < 3)
      return "Add an event title.";
    if (form.description.trim().length < 100)
      return "Description must be at least 100 characters.";
    if (!form.eventDate) return "Choose the event date.";
    if (!form.startTime) return "Choose the start time.";
    if (!form.registrationDeadline) return "Choose the registration deadline.";
    if (form.registrationDeadline > form.eventDate)
      return "The deadline must be on or before the event date.";
    if (!/^https?:\/\/.+\..+/.test(form.eventLink))
      return "Enter a valid event link (https://…).";
    if (Number(form.capacity) < 1)
      return "Capacity must be at least 1 participant.";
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
        thumbnail: form.thumbnail || null,
      };
      if (editing) {
        await updateAdminEvent(editing.id, payload);
        showSnack("Event updated.");
      } else {
        await createAdminEvent(payload);
        showSnack("Event published.");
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
      setEvents((rows) => rows.map((row) => (row.id === event.id ? updated : row)));
      setDetail(null);
      showSnack(`Event marked ${action === "cancel" ? "cancelled" : action === "archive" ? "archived" : action === "complete" ? "completed" : "active"}.`);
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
        title="Events"
        subtitle="Create and manage the free, always-recorded sessions shown to providers and clients."
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              Refresh
            </Button>
            <Button icon={CalendarPlus} onClick={openCreate}>
              Create Event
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
        <StatCard label="Active events" value={stats.active} hint="Open for registration" icon={Calendar} tone={C.green} />
        <StatCard label="Total registrations" value={stats.totalRegistrations} hint="All time" icon={Users} tone={C.blue} />
        <StatCard label="Completed" value={stats.completed} hint="Recordings available" icon={Video} tone={C.sky} />
      </div>

      <Tabs
        items={TABS.map((item) => ({ ...item, count: counts[item.value] }))}
        value={tab}
        onChange={setTab}
      />

      <Card>
        <CardHeader
          title={`${filtered.length} event${filtered.length === 1 ? "" : "s"}`}
          subtitle="Only admins can publish or edit platform events."
        />
        {loading ? (
          <Loading label="Loading events…" />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No events in this view"
            text="Publish a free session for providers and clients."
            action={
              <Button icon={CalendarPlus} onClick={openCreate}>
                Create event
              </Button>
            }
          />
        ) : (
          <div style={{ overflowX: "auto" }} className="ga-scroll">
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
              <thead>
                <tr style={{ color: C.muted, textAlign: "left" }}>
                  {["Event", "Date & time", "Capacity", "Status", "Actions"].map((header) => (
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
                    <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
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
                    <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                      <div>{formatDate(event.eventDate)}</div>
                      <div style={{ fontSize: "10.5px", color: C.muted }}>
                        {event.startTime} · {event.timezone}
                      </div>
                    </td>
                    <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                      {event.registeredCount} / {event.capacity}
                    </td>
                    <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                      <Badge tone={statusTone[event.status] || "gray"}>{event.status}</Badge>
                    </td>
                    <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                      <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                        <Button
                          variant="secondary"
                          onClick={() => setDetail(event)}
                          style={{ padding: "5px 9px", fontSize: "11px" }}
                        >
                          View
                        </Button>
                        {!["cancelled", "archived"].includes(event.status) && (
                          <Button
                            variant="ghost"
                            icon={Pencil}
                            onClick={() => openEdit(event)}
                            style={{ padding: "5px 9px", fontSize: "11px" }}
                          >
                            Edit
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
        title={editing ? "Edit event" : "Create event"}
        subtitle="Published immediately to providers and clients."
        width={620}
      >
        <ErrorBox>{formError}</ErrorBox>
        <div style={{ display: "grid", gap: "11px" }}>
          <Field label="Event title" required hint={`${form.title.length}/80 characters`}>
            <Input maxLength={80} value={form.title} onChange={(event) => update("title", event.target.value)} placeholder="e.g. How to apply for a German student visa" />
          </Field>
          <Field label="Description" required hint={`${form.description.length}/2000 · minimum 100 characters`}>
            <Textarea maxLength={2000} value={form.description} onChange={(event) => update("description", event.target.value)} placeholder="Agenda, target audience and outcome" style={{ minHeight: "92px" }} />
          </Field>
          <div className="ga-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <Field label="Date" required>
              <Input type="date" value={form.eventDate} onChange={(event) => update("eventDate", event.target.value)} />
            </Field>
            <Field label="Start time" required>
              <Input type="time" value={form.startTime} onChange={(event) => update("startTime", event.target.value)} />
            </Field>
            <Field label="Timezone">
              <Select value={form.timezone} onChange={(event) => update("timezone", event.target.value)}>
                {TIMEZONES.map((timezone) => (
                  <option key={timezone} value={timezone}>{timezone}</option>
                ))}
              </Select>
            </Field>
            <Field label="Registration deadline" required>
              <Input type="date" value={form.registrationDeadline} max={form.eventDate} onChange={(event) => update("registrationDeadline", event.target.value)} />
            </Field>
            <Field label="Max participants" required>
              <Input type="number" min={1} value={form.capacity} onChange={(event) => update("capacity", event.target.value)} />
            </Field>
            <Field label="Pricing" hint="All events are free.">
              <Input value="FREE — €0.00" disabled />
            </Field>
          </div>
          <Field label="Event link" required hint="Google Meet, Zoom or Teams link.">
            <Input value={form.eventLink} onChange={(event) => update("eventLink", event.target.value)} placeholder="https://meet.google.com/…" />
          </Field>
          <Field label="Thumbnail URL" hint="Optional · 4:3 image URL.">
            <Input value={form.thumbnail} onChange={(event) => update("thumbnail", event.target.value)} placeholder="https://…" />
          </Field>
          <Field label="Notes for attendees" hint={`${form.notes.length}/500 characters`}>
            <Input maxLength={500} value={form.notes} onChange={(event) => update("notes", event.target.value)} placeholder="Anything attendees should prepare" />
          </Field>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
          <Button variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button>
          <Button loading={saving} onClick={save}>{editing ? "Save changes" : "Publish event"}</Button>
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
              <Badge tone={statusTone[detail.status] || "gray"}>{detail.status}</Badge>
              <Badge tone="sky">FREE</Badge>
              {detail.isRecorded && <Badge tone="blue">Always recorded</Badge>}
            </div>
            <p style={{ fontSize: "12.5px", color: C.muted, lineHeight: 1.6, margin: "0 0 12px" }}>{detail.description}</p>
            <div style={{ display: "grid", gap: "7px", fontSize: "12px" }}>
              <SummaryRow label="Host" value={detail.hostName} />
              <SummaryRow label="Registration deadline" value={formatDate(detail.registrationDeadline)} />
              <SummaryRow label="Capacity" value={`${detail.registeredCount} / ${detail.capacity} registered`} />
              <SummaryRow label="Event link" value={detail.eventLink} />
              {detail.notes && <SummaryRow label="Notes" value={detail.notes} />}
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "16px", justifyContent: "flex-end" }}>
              <a href={detail.eventLink} target="_blank" rel="noreferrer">
                <Button variant="secondary" icon={ExternalLink}>Open link</Button>
              </a>
              {detail.status === "active" && (
                <>
                  <Button variant="secondary" icon={CheckCircle2} loading={working} onClick={() => changeStatus(detail, "complete")}>Mark completed</Button>
                  <Button variant="danger" icon={Ban} loading={working} onClick={() => changeStatus(detail, "cancel")}>Cancel event</Button>
                </>
              )}
              {detail.status !== "archived" && (
                <Button variant="ghost" icon={Archive} loading={working} onClick={() => changeStatus(detail, "archive")}>Archive</Button>
              )}
              {detail.status === "cancelled" && (
                <Button variant="success" icon={CalendarPlus} loading={working} onClick={() => changeStatus(detail, "activate")}>Reactivate</Button>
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
    <div style={{ display: "flex", gap: "12px", justifyContent: "space-between" }}>
      <span style={{ color: C.muted, flexShrink: 0 }}>{label}</span>
      <span style={{ fontWeight: 600, textAlign: "right", wordBreak: "break-word" }}>{value || "—"}</span>
    </div>
  );
}
