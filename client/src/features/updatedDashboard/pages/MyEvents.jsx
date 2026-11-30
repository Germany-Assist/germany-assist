import React, { useCallback, useEffect, useMemo, useState } from "react";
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
} from "lucide-react";
import { getMyEvents } from "../../../api/providerPortalApi";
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

export default function MyEvents() {
  const t = useT();
  const [events, setEvents] = useState([]);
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

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getMyEvents({ limit: 100 });
      setEvents(data.data || []);
      setStats(
        data.stats || { active: 0, completed: 0, totalRegistrations: 0 },
      );
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      tab === "all" ? events : events.filter((event) => event.status === tab),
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

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      <PageHeader
        title={t("home.events")}
        subtitle={t("provider.events.subtitle")}
        actions={
          <>
            <Link to="/updated-dashboard/event-library">
              <Button variant="secondary" icon={Video}>
                {t("provider.events.library")}
              </Button>
            </Link>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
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
          background: "rgba(2,76,238,0.05)",
          border: `1px solid ${C.border}`,
          borderRadius: "9px",
          padding: "10px 13px",
          marginBottom: "14px",
          fontSize: "11.5px",
          color: C.muted,
        }}
      >
        <Info size={14} color={C.blue} style={{ flexShrink: 0, marginTop: "1px" }} />
        {t("provider.events.info")}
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
          label={t("provider.stat.activeEvents")}
          value={stats.active}
          hint={t("provider.events.openRegistration")}
          icon={Calendar}
          tone={C.green}
        />
        <StatCard
          label={t("provider.stat.totalRegistrations")}
          value={stats.totalRegistrations}
          hint={t("provider.clients.allTime")}
          icon={Users}
          tone={C.blue}
        />
        <StatCard
          label={t("provider.status.completed")}
          value={stats.completed}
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
        onChange={setTab}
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
                    : "linear-gradient(120deg, rgba(2,76,238,0.12), rgba(73,183,223,0.18))",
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
                </div>
                {event.status === "active" && (
                  <div style={{ position: "absolute", top: "9px", right: "9px" }}>
                    <Badge tone="red">
                      <Radio size={9} /> {t("provider.events.liveSoon")}
                    </Badge>
                  </div>
                )}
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
                <div style={{ display: "flex", gap: "6px", marginTop: "12px" }}>
                  <Button
                    variant="secondary"
                    onClick={() => setDetail(event)}
                    style={{ padding: "5px 10px", fontSize: "11px" }}
                  >
                    {t("provider.common.details")}
                  </Button>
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
        width={560}
      >
        {detail && (
          <div>
            <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
              <Badge tone={statusTone[detail.status] || "gray"}>
                {t(statusKey(detail.status))}
              </Badge>
              <Badge tone="sky">{t("provider.events.freeBadge")}</Badge>
              {detail.isRecorded && <Badge tone="blue">{t("provider.events.alwaysRecorded")}</Badge>}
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
              <SummaryRow label={t("provider.events.host")} value={detail.hostName} />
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
                <SummaryRow label={t("provider.events.notes")} value={detail.notes} />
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

function SummaryRow({ label, value }) {
  return (
    <div style={{ display: "flex", gap: "12px", justifyContent: "space-between" }}>
      <span style={{ color: C.muted, flexShrink: 0 }}>{label}</span>
      <span
        style={{ fontWeight: 600, textAlign: "right", wordBreak: "break-word" }}
      >
        {value || "—"}
      </span>
    </div>
  );
}
