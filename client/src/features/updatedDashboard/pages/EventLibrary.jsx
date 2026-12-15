import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  RefreshCw,
  Video,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";
import { getMyEvents } from "../../../api/providerPortalApi";
import { useT } from "../../../i18n";
import {
  PageHeader,
  Card,
  Badge,
  Button,
  EmptyState,
  Loading,
  ErrorBox,
  Pagination,
  formatDate,
  errorText,
  C,
} from "../ui";

export default function EventLibrary() {
  const t = useT();
  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loadRequestRef = useRef(0);

  const load = useCallback(
    async (targetPage = 1) => {
      const requestId = ++loadRequestRef.current;
      setLoading(true);
      setError("");
      try {
        const data = await getMyEvents({
          past: "true",
          page: targetPage,
          limit: 12,
        });
        if (requestId !== loadRequestRef.current) return;
        setEvents(Array.isArray(data?.data) ? data.data : []);
        setMeta(
          data?.meta || {
            page: targetPage,
            totalPages: 1,
            total: Array.isArray(data?.data) ? data.data.length : 0,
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
    load(page);
  }, [load, page]);

  const pastEvents = events;

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      <PageHeader
        title={t("provider.nav.eventLibrary")}
        subtitle={t("provider.eventLibrary.subtitle")}
        actions={
          <>
            <Link to="/dashboard/events">
              <Button variant="secondary" icon={ArrowLeft}>
                {t("provider.eventLibrary.upcoming")}
              </Button>
            </Link>
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={loading}
              onClick={() => load(page)}
            >
              {t("provider.common.refresh")}
            </Button>
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      {loading ? (
        <Loading label={t("provider.eventLibrary.loading")} />
      ) : pastEvents.length === 0 ? (
        <Card>
          <EmptyState
            icon={Video}
            title={t("provider.eventLibrary.emptyTitle")}
            text={t("provider.eventLibrary.emptyText")}
          />
        </Card>
      ) : (
        <>
        <div style={{ display: "grid", gap: "10px" }}>
          {pastEvents.map((event) => {
            // The API only returns recordingUrl once the recording is published.
            const url = event.recordingUrl || "";
            return (
              <Card key={event.id} style={{ padding: "14px 16px" }}>
                <div
                  style={{
                    display: "flex",
                    gap: "12px",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      width: "96px",
                      height: "64px",
                      borderRadius: "9px",
                      background: event.thumbnail
                        ? `url(${event.thumbnail}) center/cover`
                        : "linear-gradient(120deg, rgb(var(--ink-900) / 0.12), rgb(var(--ink-400) / 0.18))",
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: C.blue,
                    }}
                  >
                    {!event.thumbnail && <Video size={20} />}
                  </div>
                  <div style={{ flex: 1, minWidth: "220px" }}>
                    <div
                      style={{
                        display: "flex",
                        gap: "7px",
                        flexWrap: "wrap",
                        alignItems: "center",
                      }}
                    >
                      <span style={{ fontSize: "13.5px", fontWeight: 700 }}>
                        {event.title}
                      </span>
                      <Badge
                        tone={url ? "blue" : "gray"}
                      >
                        {url
                          ? t("provider.eventLibrary.recorded")
                          : t(
                              "provider.eventLibrary.recordingPendingBadge",
                              "Recording pending",
                            )}
                      </Badge>
                      {event.isRecorded && (
                        <Badge tone="green">
                          {t("provider.events.alwaysRecorded")}
                        </Badge>
                      )}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: "10px",
                        flexWrap: "wrap",
                        marginTop: "5px",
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
                      {event.hostName && (
                        <span>
                          {t("provider.eventLibrary.host", {
                            host: event.hostName,
                          })}
                        </span>
                      )}
                    </div>
                    {event.description && (
                      <div
                        style={{
                          fontSize: "12px",
                          color: C.muted,
                          lineHeight: 1.6,
                          marginTop: "7px",
                        }}
                      >
                        {event.description}
                      </div>
                    )}
                    <div style={{ marginTop: "11px" }}>
                      {url ? (
                        <a href={url} target="_blank" rel="noreferrer">
                          <Button variant="primary" icon={ExternalLink}>
                            {t("provider.eventLibrary.openRecording")}
                          </Button>
                        </a>
                      ) : (
                        <div
                          style={{
                            fontSize: "11.5px",
                            color: C.muted,
                            background: C.light,
                            border: `1px solid ${C.border}`,
                            borderRadius: "8px",
                            padding: "8px 11px",
                            display: "inline-block",
                          }}
                        >
                          {t("provider.eventLibrary.recordingPending")}
                        </div>
                      )}
                    </div>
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
          onPrevious={() => setPage(Math.max((meta.page || page) - 1, 1))}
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
    </div>
  );
}
