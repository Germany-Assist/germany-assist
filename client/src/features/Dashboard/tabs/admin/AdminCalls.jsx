import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Clock,
  Download,
  Phone,
  PhoneMissed,
  Play,
  Radio,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  getAdminCalls,
  getRecordingAudio,
} from "../../../../api/providerPortalApi";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  Select,
  StatCard,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  formatDateTime,
  errorText,
  C,
} from "../../../updatedDashboard/ui";
import { useT } from "../../../../i18n";

function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
  }
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function formatTalkTime(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function statusTone(status) {
  if (status === "active") return "blue";
  if (status === "ended") return "green";
  if (status === "missed" || status === "declined") return "red";
  if (status === "ringing") return "warn";
  return "gray";
}

export default function AdminCalls() {
  const t = useT();
  const [calls, setCalls] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    recorded: 0,
    totalDurationSeconds: 0,
    missed: 0,
  });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [recordedOnly, setRecordedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(null);
  const [openingId, setOpeningId] = useState("");
  const audioUrlRef = useRef("");

  const closePlayer = useCallback(() => {
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = "";
    setPlaying(null);
  }, []);

  useEffect(
    () => () => {
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    },
    [],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAdminCalls({
        search: search.trim() || undefined,
        status: status || undefined,
        hasRecording: recordedOnly ? true : undefined,
        limit: 100,
      });
      setCalls(data.data || []);
      setStats(
        data.stats || {
          total: 0,
          recorded: 0,
          totalDurationSeconds: 0,
          missed: 0,
        },
      );
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [recordedOnly, search, status, t]);

  useEffect(() => {
    const timer = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  const play = useCallback(
    async (recording) => {
      setOpeningId(recording.id);
      try {
        const blob = await getRecordingAudio(recording.id);
        const url = URL.createObjectURL(blob);
        if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = url;
        setPlaying({
          id: recording.id,
          url,
          mimeType: blob.type || recording.mimeType,
          author: recording.author,
        });
      } catch (err) {
        setError(errorText(err, t));
      } finally {
        setOpeningId("");
      }
    },
    [t],
  );

  const statusOptions = useMemo(
    () => [
      { value: "", label: t("calls.adminStatusAll") },
      { value: "ended", label: t("calls.status_ended") },
      { value: "missed", label: t("calls.status_missed") },
      { value: "declined", label: t("calls.status_declined") },
      { value: "active", label: t("calls.status_active") },
    ],
    [t],
  );

  return (
    <div>
      <PageHeader
        title={t("calls.adminTitle")}
        subtitle={t("calls.adminSubtitle")}
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={load}>
            {t("admin.common.refresh")}
          </Button>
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
          label={t("calls.adminTotal")}
          value={stats.total}
          hint={t("calls.adminTotalHint")}
          icon={Phone}
          tone={C.blue}
        />
        <StatCard
          label={t("calls.adminRecorded")}
          value={stats.recorded}
          hint={t("calls.adminRecordedHint")}
          icon={Radio}
          tone={C.green}
        />
        <StatCard
          label={t("calls.adminTalkTime")}
          value={formatTalkTime(stats.totalDurationSeconds)}
          hint={t("calls.adminTalkTimeHint")}
          icon={Clock}
          tone={C.sky}
        />
      </div>

      <Card>
        <CardHeader
          title={t("calls.adminListTitle")}
          subtitle={t("calls.adminListHint")}
        />
        <div
          style={{
            display: "flex",
            gap: "8px",
            flexWrap: "wrap",
            alignItems: "center",
            padding: "12px 16px",
            borderBottom: `1px solid ${C.border}`,
          }}
        >
          <div style={{ position: "relative", minWidth: "180px", flex: "1 1 200px" }}>
            <Search
              size={13}
              color={C.muted}
              style={{
                position: "absolute",
                left: "10px",
                top: "50%",
                transform: "translateY(-50%)",
              }}
            />
            <Input
              style={{ paddingLeft: "29px" }}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("calls.adminSearch")}
              aria-label={t("calls.adminSearch")}
            />
          </div>
          <Select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label={t("calls.adminStatusAll")}
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "12px",
              color: C.muted,
            }}
          >
            <input
              type="checkbox"
              checked={recordedOnly}
              onChange={(event) => setRecordedOnly(event.target.checked)}
            />
            {t("calls.adminRecordedOnly")}
          </label>
        </div>

        {loading ? (
          <Loading label={t("calls.adminLoading")} />
        ) : calls.length === 0 ? (
          <EmptyState
            icon={PhoneMissed}
            title={t("calls.adminEmptyTitle")}
            text={t("calls.adminEmptyText")}
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "12px",
                minWidth: "820px",
              }}
            >
              <thead>
                <tr style={{ textAlign: "left", color: C.muted }}>
                  <th style={{ padding: "10px 12px", fontWeight: 600 }}>
                    {t("calls.adminStarted")}
                  </th>
                  <th style={{ padding: "10px 12px", fontWeight: 600 }}>
                    {t("calls.adminParticipants")}
                  </th>
                  <th style={{ padding: "10px 12px", fontWeight: 600 }}>
                    {t("calls.adminOrder")}
                  </th>
                  <th style={{ padding: "10px 12px", fontWeight: 600 }}>
                    {t("calls.adminStatus")}
                  </th>
                  <th style={{ padding: "10px 12px", fontWeight: 600 }}>
                    {t("calls.adminDuration")}
                  </th>
                  <th style={{ padding: "10px 12px", fontWeight: 600 }}>
                    {t("calls.adminRecordings")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {calls.map((call) => (
                  <tr
                    key={call.id}
                    style={{ borderTop: `1px solid ${C.border}` }}
                  >
                    <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>
                      {formatDateTime(call.startedAt)}
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "3px",
                        }}
                      >
                        {(call.participants || []).map((participant) => (
                          <span
                            key={participant.id}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "5px",
                            }}
                          >
                            <Users size={11} color={C.muted} />
                            <span style={{ color: C.text, fontWeight: 600 }}>
                              {participant.name ||
                                participant.email ||
                                `#${participant.id}`}
                            </span>
                            <span style={{ color: C.muted }}>
                              {participant.isProvider
                                ? `· ${t("calls.adminProvider")}`
                                : `· ${t("calls.adminClient")}`}
                            </span>
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      {call.order ? (
                        <Link
                          to={`/dashboard/orders/${call.order.orderId}`}
                          style={{ color: C.blue, fontWeight: 600 }}
                        >
                          #{call.order.orderId}
                          {call.order.serviceTitle
                            ? ` · ${call.order.serviceTitle}`
                            : ""}
                        </Link>
                      ) : (
                        <span style={{ color: C.muted }}>
                          {t("calls.adminNoOrder")}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <Badge tone={statusTone(call.status)}>
                        {t(`calls.status_${call.status}`, call.status)}
                      </Badge>
                    </td>
                    <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>
                      {formatDuration(call.durationSeconds)}
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      {(call.recordings || []).length === 0 ? (
                        <span style={{ color: C.muted }}>
                          {t("calls.adminNoRecordings")}
                        </span>
                      ) : (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "4px",
                          }}
                        >
                          {call.recordings.map((recording) => (
                            <button
                              key={recording.id}
                              type="button"
                              onClick={() => play(recording)}
                              disabled={openingId === recording.id}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                border: "1px solid rgb(var(--ink-300))",
                                borderRadius: "7px",
                                background: "rgb(var(--white))",
                                padding: "5px 9px",
                                fontSize: "12px",
                                color: C.text,
                                cursor: "pointer",
                              }}
                            >
                              <Play size={11} />
                              {openingId === recording.id
                                ? t("calls.adminLoadingRecording")
                                : `${t("calls.adminPlay")}${
                                    recording.author?.name
                                      ? ` · ${recording.author.name}`
                                      : ""
                                  }`}
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(playing)}
        title={t("calls.adminPlayerTitle")}
        subtitle={
          playing?.author?.name
            ? t("calls.adminPlayerBy", { name: playing.author.name })
            : t("calls.adminPlayerHint")
        }
        onClose={closePlayer}
      >
        {playing && (
          <div style={{ display: "grid", gap: "12px" }}>
            <audio
              controls
              autoPlay
              src={playing.url}
              style={{ width: "100%" }}
            />
            <div style={{ fontSize: "12px", color: C.muted }}>
              {t("calls.adminPlayerNotice")}
            </div>
            <a
              href={playing.url}
              download={`call-recording.${(playing.mimeType || "audio/webm").includes("mp4") ? "m4a" : "webm"}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                color: C.blue,
                fontWeight: 600,
              }}
            >
              <Download size={13} />
              {t("calls.adminDownload")}
            </a>
          </div>
        )}
      </Modal>
    </div>
  );
}
