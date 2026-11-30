import React, { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  Clock,
  Users,
  RefreshCw,
  ExternalLink,
  Video,
} from "lucide-react";
import { getPublicEvents } from "../../../../api/providerPortalApi";
import EventRegistrationModal from "../../../events/EventRegistrationModal";
import {
  PageHeader,
  Card,
  Badge,
  Button,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  formatDate,
  errorText,
  C,
} from "../../../updatedDashboard/ui";

export default function ClientEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [registerEvent, setRegisterEvent] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getPublicEvents();
      setEvents(data.data || []);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title="Events"
        subtitle="Free live sessions from the Germany Assists team. Every event is recorded and saved to your library."
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      {loading ? (
        <Loading label="Loading events…" />
      ) : events.length === 0 ? (
        <Card>
          <EmptyState
            title="No upcoming events"
            text="New free sessions will appear here as soon as the Germany Assists team publishes them."
          />
        </Card>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "12px",
          }}
        >
          {events.map((event) => (
            <Card key={event.id} style={{ overflow: "hidden" }}>
              <div
                style={{
                  height: "100px",
                  background: event.thumbnail
                    ? `url(${event.thumbnail}) center/cover`
                    : "linear-gradient(120deg, rgba(2,76,238,0.12), rgba(73,183,223,0.18))",
                  position: "relative",
                }}
              >
                <div style={{ position: "absolute", top: "9px", left: "9px", display: "flex", gap: "5px" }}>
                  <Badge tone="green">Upcoming</Badge>
                  <Badge tone="sky">FREE</Badge>
                </div>
              </div>
              <div style={{ padding: "13px 15px" }}>
                <div style={{ fontSize: "13.5px", fontWeight: 600 }}>{event.title}</div>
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
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "9px", fontSize: "11px", color: C.muted }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    <Calendar size={12} /> {formatDate(event.eventDate)}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    <Clock size={12} /> {event.startTime}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    <Users size={12} /> {event.registeredCount}/{event.capacity}
                  </span>
                </div>
                <div style={{ display: "flex", gap: "6px", marginTop: "12px" }}>
                  <Button variant="secondary" onClick={() => setDetail(event)} style={{ padding: "5px 10px", fontSize: "11px" }}>
                    Details
                  </Button>
                  <Button
                    variant="ghost"
                    icon={ExternalLink}
                    onClick={() => setRegisterEvent(event)}
                    disabled={event.registrationOpen === false}
                    style={{ padding: "5px 10px", fontSize: "11px" }}
                  >
                    {event.registrationOpen === false ? "Closed" : "Register"}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.title}
        subtitle={`${formatDate(detail?.eventDate)} · ${detail?.startTime} ${detail?.timezone || ""}`}
        width={540}
      >
        {detail && (
          <div>
            <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
              <Badge tone="green">Upcoming</Badge>
              <Badge tone="sky">FREE</Badge>
              {detail.isRecorded && <Badge tone="blue">Always recorded</Badge>}
            </div>
            <p style={{ fontSize: "12.5px", color: C.muted, lineHeight: 1.6, margin: "0 0 12px" }}>
              {detail.description}
            </p>
            <div style={{ display: "grid", gap: "7px", fontSize: "12px" }}>
              <Row label="Host" value={detail.hostName} />
              <Row label="Registration deadline" value={formatDate(detail.registrationDeadline)} />
              <Row label="Capacity" value={`${detail.registeredCount} / ${detail.capacity}`} />
              {detail.notes && <Row label="Notes" value={detail.notes} />}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "16px" }}>
              <Button
                icon={Video}
                onClick={() => {
                  setRegisterEvent(detail);
                  setDetail(null);
                }}
                disabled={detail.registrationOpen === false}
              >
                {detail.registrationOpen === false ? "Registration closed" : "Register now"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <EventRegistrationModal
        event={registerEvent}
        open={Boolean(registerEvent)}
        onClose={() => setRegisterEvent(null)}
        onRegistered={load}
      />
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div style={{ display: "flex", gap: "12px", justifyContent: "space-between" }}>
      <span style={{ color: C.muted }}>{label}</span>
      <span style={{ fontWeight: 600, textAlign: "right" }}>{value || "—"}</span>
    </div>
  );
}
