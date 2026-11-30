import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, Users, Video, ArrowRight, Radio } from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import EventRegistrationModal from "../features/events/EventRegistrationModal";
import { getPublicEvents } from "../api/providerPortalApi";
import {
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
} from "../features/updatedDashboard/ui";

export default function EventsPage() {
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
    <div style={{ minHeight: "100vh", background: C.light, fontFamily: "'Outfit', sans-serif" }}>
      <NavigationBar />
      <div style={{ maxWidth: "1120px", margin: "0 auto", padding: "34px 20px 60px" }}>
        <div
          style={{
            borderRadius: "18px",
            padding: "28px 26px",
            marginBottom: "18px",
            background:
              "linear-gradient(120deg, rgba(2,76,238,0.10), rgba(73,183,223,0.16))",
            border: `1px solid ${C.border}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "6px" }}>
            <Badge tone="red">
              <Radio size={9} /> Live sessions
            </Badge>
            <Badge tone="sky">Always free</Badge>
          </div>
          <h1 style={{ margin: 0, fontSize: "28px", fontWeight: 800, letterSpacing: "-0.02em", color: C.text }}>
            Events & live sessions
          </h1>
          <p style={{ margin: "6px 0 0", maxWidth: "680px", fontSize: "13.5px", lineHeight: 1.65, color: C.muted }}>
            Free webinars and live Q&amp;A sessions hosted by the Germany Assists team.
            Every event is recorded and saved to your event library so you never miss out.
          </p>
          <div style={{ display: "flex", gap: "8px", marginTop: "16px", flexWrap: "wrap" }}>
            <Link to="/services">
              <Button variant="secondary">
                Browse services <ArrowRight size={13} />
              </Button>
            </Link>
            <Link to="/signup">
              <Button>Create a free account</Button>
            </Link>
          </div>
        </div>

        <ErrorBox>{error}</ErrorBox>

        {loading ? (
          <Loading label="Loading events…" />
        ) : events.length === 0 ? (
          <Card>
            <EmptyState
              title="No upcoming events"
              text="New free sessions are published regularly. Check back soon."
            />
          </Card>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
              gap: "14px",
            }}
          >
            {events.map((event) => (
              <Card key={event.id} style={{ overflow: "hidden" }}>
                <div
                  style={{
                    height: "120px",
                    background: event.thumbnail
                      ? `url(${event.thumbnail}) center/cover`
                      : "linear-gradient(120deg, rgba(2,76,238,0.14), rgba(73,183,223,0.22))",
                    position: "relative",
                  }}
                >
                  <div style={{ position: "absolute", top: "10px", left: "10px", display: "flex", gap: "5px" }}>
                    <Badge tone="green">Upcoming</Badge>
                    <Badge tone="sky">FREE</Badge>
                  </div>
                </div>
                <div style={{ padding: "15px 16px" }}>
                  <div style={{ fontSize: "14px", fontWeight: 700, color: C.text }}>{event.title}</div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: C.muted,
                      marginTop: "4px",
                      lineHeight: 1.55,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {event.description}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "10px", fontSize: "11.5px", color: C.muted }}>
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
                  <div style={{ display: "flex", gap: "6px", marginTop: "13px" }}>
                    <Button variant="secondary" onClick={() => setDetail(event)} style={{ padding: "6px 11px", fontSize: "11.5px" }}>
                      Details
                    </Button>
                    <Button
                      onClick={() => setRegisterEvent(event)}
                      disabled={event.registrationOpen === false}
                      style={{ padding: "6px 11px", fontSize: "11.5px" }}
                    >
                      {event.registrationOpen === false ? "Registration closed" : "Register free"}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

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
              <Badge tone="green">Upcoming</Badge>
              <Badge tone="sky">FREE</Badge>
              {detail.isRecorded && <Badge tone="blue">Always recorded</Badge>}
            </div>
            <p style={{ fontSize: "13px", color: C.muted, lineHeight: 1.65, margin: "0 0 12px" }}>
              {detail.description}
            </p>
            <div style={{ display: "grid", gap: "8px", fontSize: "12.5px" }}>
              <Row label="Host" value={detail.hostName} />
              <Row label="Registration deadline" value={formatDate(detail.registrationDeadline)} />
              <Row label="Capacity" value={`${detail.registeredCount} / ${detail.capacity}`} />
              {detail.notes && <Row label="Notes" value={detail.notes} />}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "18px" }}>
              <Button
                icon={Video}
                onClick={() => {
                  setRegisterEvent(detail);
                  setDetail(null);
                }}
                disabled={detail.registrationOpen === false}
              >
                {detail.registrationOpen === false ? "Registration closed" : "Register free"}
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
