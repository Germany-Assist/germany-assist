import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CalendarPlus,
  Clock,
  Users,
  Video,
  RefreshCw,
  ExternalLink,
  Ban,
  Archive,
  CheckCircle2,
  Info,
} from "lucide-react";
import {
  getMyEvents,
  createProviderEvent,
  changeProviderEventStatus,
} from "../../../api/providerPortalApi";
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
} from "../ui";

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

function todayPlus(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

const emptyForm = {
  title: "",
  description: "",
  thumbnail: "",
  eventDate: todayPlus(14),
  startTime: "18:00",
  timezone: "Europe/Berlin",
  registrationDeadline: todayPlus(12),
  eventLink: "",
  capacity: 100,
  notes: "",
};

const statusTone = {
  active: "green",
  completed: "blue",
  cancelled: "red",
  archived: "gray",
};

export default function MyEvents() {
  const { snack, showSnack } = useSnack();
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({ active: 0, completed: 0, totalRegistrations: 0 });
  const [tab, setTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState(null);
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getMyEvents({ limit: 100 });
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

  const filtered = useMemo(
    () => (tab === "all" ? events : events.filter((event) => event.status === tab)),
    [events, tab],
  );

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

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const resetForm = () => {
    setForm(emptyForm);
    setStep(1);
    setFormError("");
  };

  const validateStep = () => {
    if (!form.title.trim() || form.title.trim().length < 3) return "Add an event title.";
    if (form.description.trim().length < 100) return "Description must be at least 100 characters.";
    if (!form.eventDate) return "Choose the event date.";
    if (!form.startTime) return "Choose the start time.";
    if (!form.registrationDeadline) return "Choose the registration deadline.";
    if (form.registrationDeadline > form.eventDate) return "The deadline must be on or before the event date.";
    if (!/^https?:\/\/.+\..+/.test(form.eventLink)) return "Enter a valid event link (https://…).";
    if (Number(form.capacity) < 1) return "Capacity must be at least 1 participant.";
    return "";
  };

  const next = () => {
    const message = validateStep();
    if (message) {
      setFormError(message);
      return;
    }
    setFormError("");
    setStep(2);
  };

  const submit = async () => {
    setSaving(true);
    setFormError("");
    try {
      await createProviderEvent({
        ...form,
        capacity: Number(form.capacity),
        thumbnail: form.thumbnail || null,
      });
      setFormOpen(false);
      resetForm();
      showSnack("Event submitted. It is now active in your event library.");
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
      const updated = await changeProviderEventStatus(event.id, action);
      setEvents((rows) => rows.map((row) => (row.id === event.id ? updated : row)));
      setDetail(null);
      showSnack(`Event ${action === "cancel" ? "cancelled" : action === "archive" ? "archived" : "updated"}.`);
      load();
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setWorking(false);
    }
  };

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title="My Events"
        subtitle="Manage your free webinars and live sessions — always recorded and saved in your event library."
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              Refresh
            </Button>
            <Button
              icon={CalendarPlus}
              onClick={() => {
                resetForm();
                setFormOpen(true);
              }}
            >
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

      {loading ? (
        <Loading label="Loading events…" />
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No events in this view"
            text="Host a free session to build trust and reach new clients. All events are recorded automatically."
            action={
              <Button
                icon={CalendarPlus}
                onClick={() => {
                  resetForm();
                  setFormOpen(true);
                }}
              >
                Create your first event
              </Button>
            }
          />
        </Card>
      ) : (
        <div
          className="ga-grid-2"
          style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "12px" }}
        >
          {filtered.map((event) => (
            <Card key={event.id} style={{ overflow: "hidden" }}>
              <div
                style={{
                  height: "96px",
                  background: event.thumbnail
                    ? `url(${event.thumbnail}) center/cover`
                    : "linear-gradient(120deg, rgba(2,76,238,0.12), rgba(73,183,223,0.18))",
                  position: "relative",
                }}
              >
                <div style={{ position: "absolute", top: "9px", left: "9px", display: "flex", gap: "5px" }}>
                  <Badge tone={statusTone[event.status] || "gray"}>{event.status}</Badge>
                  <Badge tone="sky">FREE</Badge>
                </div>
              </div>
              <div style={{ padding: "13px 15px" }}>
                <div style={{ fontSize: "13.5px", fontWeight: 600, color: C.text }}>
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
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    <Calendar size={12} /> {formatDate(event.eventDate)}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    <Clock size={12} /> {event.startTime} · {event.timezone}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    <Users size={12} /> {event.registeredCount}/{event.capacity}
                  </span>
                </div>
                <div style={{ display: "flex", gap: "6px", marginTop: "12px" }}>
                  <Button
                    variant="secondary"
                    onClick={() => setDetail(event)}
                    style={{ padding: "5px 10px", fontSize: "11px" }}
                  >
                    Details
                  </Button>
                  <a href={event.eventLink} target="_blank" rel="noreferrer">
                    <Button
                      variant="ghost"
                      icon={ExternalLink}
                      style={{ padding: "5px 10px", fontSize: "11px" }}
                    >
                      Event link
                    </Button>
                  </a>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create event modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={step === 1 ? "Create event" : "Review your event"}
        subtitle={
          step === 1
            ? "Step 1 of 2 — event details, capacity and link."
            : "Step 2 of 2 — confirm and publish."
        }
        width={620}
      >
        <ErrorBox>{formError}</ErrorBox>

        {step === 1 ? (
          <div style={{ display: "grid", gap: "11px" }}>
            <Field label="Event title" required hint={`${form.title.length}/80 characters`}>
              <Input
                maxLength={80}
                value={form.title}
                onChange={(event) => update("title", event.target.value)}
                placeholder="e.g. How to apply for a German student visa"
              />
            </Field>
            <Field
              label="Description"
              required
              hint={`${form.description.length}/2000 · minimum 100 characters. Include the agenda and outcome.`}
            >
              <Textarea
                maxLength={2000}
                value={form.description}
                onChange={(event) => update("description", event.target.value)}
                placeholder="What will attendees learn? Who is it for? What is the agenda?"
                style={{ minHeight: "92px" }}
              />
            </Field>
            <div className="ga-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <Field label="Date" required>
                <Input
                  type="date"
                  value={form.eventDate}
                  onChange={(event) => update("eventDate", event.target.value)}
                />
              </Field>
              <Field label="Start time" required>
                <Input
                  type="time"
                  value={form.startTime}
                  onChange={(event) => update("startTime", event.target.value)}
                />
              </Field>
              <Field label="Timezone">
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
              <Field label="Registration deadline" required>
                <Input
                  type="date"
                  value={form.registrationDeadline}
                  max={form.eventDate}
                  onChange={(event) => update("registrationDeadline", event.target.value)}
                />
              </Field>
              <Field label="Max participants" required>
                <Input
                  type="number"
                  min={1}
                  value={form.capacity}
                  onChange={(event) => update("capacity", event.target.value)}
                />
              </Field>
              <Field label="Pricing" hint="All events on Germany Assists are free.">
                <Input value="FREE — €0.00" disabled />
              </Field>
            </div>
            <Field label="Event link" required hint="Google Meet, Zoom or Teams link.">
              <Input
                value={form.eventLink}
                onChange={(event) => update("eventLink", event.target.value)}
                placeholder="https://meet.google.com/…"
              />
            </Field>
            <Field label="Thumbnail URL" hint="Optional · 4:3 image URL (JPG or PNG).">
              <Input
                value={form.thumbnail}
                onChange={(event) => update("thumbnail", event.target.value)}
                placeholder="https://…"
              />
            </Field>
            <Field label="Notes for attendees" hint={`${form.notes.length}/500 characters`}>
              <Input
                maxLength={500}
                value={form.notes}
                onChange={(event) => update("notes", event.target.value)}
                placeholder="Anything attendees should prepare before joining"
              />
            </Field>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" }}>
              <Button variant="secondary" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button onClick={next}>Continue →</Button>
            </div>
          </div>
        ) : (
          <div>
            <div
              style={{
                border: `1px solid ${C.border}`,
                borderRadius: "10px",
                padding: "14px",
                background: C.light,
                display: "grid",
                gap: "8px",
                fontSize: "12px",
              }}
            >
              <SummaryRow label="Title" value={form.title} />
              <SummaryRow label="Date & time" value={`${formatDate(form.eventDate)} · ${form.startTime}`} />
              <SummaryRow label="Timezone" value={form.timezone} />
              <SummaryRow label="Registration deadline" value={formatDate(form.registrationDeadline)} />
              <SummaryRow label="Max participants" value={form.capacity} />
              <SummaryRow label="Price" value="FREE — €0.00" />
              <SummaryRow label="Event link" value={form.eventLink} />
              <SummaryRow label="Recording" value="Always recorded & saved" />
            </div>
            <div
              style={{
                display: "flex",
                gap: "7px",
                alignItems: "flex-start",
                marginTop: "12px",
                fontSize: "11.5px",
                color: C.muted,
              }}
            >
              <Info size={14} color={C.blue} style={{ flexShrink: 0, marginTop: "1px" }} />
              Your event is published immediately. Registered attendees will be notified of any
              cancellation.
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", marginTop: "18px" }}>
              <Button variant="secondary" onClick={() => setStep(1)}>
                ← Back
              </Button>
              <Button loading={saving} onClick={submit}>
                Publish event
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Event detail modal */}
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
            <p style={{ fontSize: "12.5px", color: C.muted, lineHeight: 1.6, margin: "0 0 12px" }}>
              {detail.description}
            </p>
            <div style={{ display: "grid", gap: "7px", fontSize: "12px" }}>
              <SummaryRow label="Registration deadline" value={formatDate(detail.registrationDeadline)} />
              <SummaryRow label="Capacity" value={`${detail.registeredCount} / ${detail.capacity} registered`} />
              <SummaryRow label="Event link" value={detail.eventLink} />
              {detail.notes && <SummaryRow label="Notes" value={detail.notes} />}
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "16px", justifyContent: "flex-end" }}>
              <a href={detail.eventLink} target="_blank" rel="noreferrer">
                <Button variant="secondary" icon={ExternalLink}>
                  Open link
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
                    Mark completed
                  </Button>
                  <Button
                    variant="danger"
                    icon={Ban}
                    loading={working}
                    onClick={() => changeStatus(detail, "cancel")}
                  >
                    Cancel event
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
                  Archive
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
    <div style={{ display: "flex", gap: "12px", justifyContent: "space-between" }}>
      <span style={{ color: C.muted, flexShrink: 0 }}>{label}</span>
      <span style={{ fontWeight: 600, textAlign: "right", wordBreak: "break-word" }}>{value || "—"}</span>
    </div>
  );
}
