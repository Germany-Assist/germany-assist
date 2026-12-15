import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Archive,
  CalendarDays,
  Clock,
  ExternalLink,
  History,
  RefreshCw,
  Send,
  Users,
} from "lucide-react";
import {
  archiveTimeline,
  providerPrivateView,
} from "../../../api/serviceProviderApis";
import TimelineCreateModal from "../TimelineCreateModal";
import { useT } from "../../../i18n";
import {
  PageHeader,
  Card,
  Badge,
  Button,
  Tabs,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  money,
  formatDate,
  useSnack,
  errorText,
  isNotFoundError,
  C,
} from "../ui";

const endOfDayMs = (value) => {
  if (!value) return 0;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 0;
  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    23,
    59,
    59,
    999,
  );
};

const isTimelinePrevious = (timeline, now = Date.now()) => {
  if (timeline.isArchived) return true;
  const end = endOfDayMs(timeline.endDate);
  return Boolean(end) && end < now;
};

const timelineState = (timeline, now, t) => {
  if (timeline.isArchived) {
    return { label: t("provider.timeline.archived"), tone: "gray" };
  }
  const start = timeline.startDate
    ? new Date(timeline.startDate).getTime()
    : 0;
  const end = endOfDayMs(timeline.endDate);
  if (end && end < now) {
    return { label: t("provider.timeline.ended"), tone: "gray" };
  }
  if (start && start > now) {
    return { label: t("provider.timeline.upcoming"), tone: "warn" };
  }
  return { label: t("provider.timeline.ongoing"), tone: "green" };
};

function TimelineCard({ service, timeline, now, t, onArchive }) {
  const state = timelineState(timeline, now, t);
  const enrolled = Number(timeline.participantCount) || 0;
  const capacity = Number(timeline.maxParticipants) || 0;
  const fill = capacity
    ? Math.min(Math.round((enrolled / capacity) * 100), 100)
    : 0;
  const previous = isTimelinePrevious(timeline, now);

  return (
    <Card style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "13px 15px 12px", flex: 1 }}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[14px] font-semibold leading-tight text-ink-950">
              {timeline.label}
            </div>
            <div className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-ink-500">
              <CalendarDays size={11} aria-hidden="true" />
              {t("provider.workspace.timelineDates", {
                start: formatDate(timeline.startDate),
                end: formatDate(timeline.endDate),
              })}
            </div>
          </div>
          <Badge tone={state.tone}>{state.label}</Badge>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-ink-600">
          <span className="inline-flex items-center gap-1">
            <Users size={12} aria-hidden="true" />
            {capacity
              ? t("provider.timeline.membersAndCapacity", {
                  count: enrolled,
                  capacity,
                })
              : t("provider.workspace.enrolled", { count: enrolled })}
          </span>
          <span className="font-semibold text-ink-950">
            {money(timeline.price)}
          </span>
        </div>

        {capacity > 0 && (
          <div
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ink-100"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={capacity}
            aria-valuenow={Math.min(enrolled, capacity)}
            aria-label={t("provider.workspace.capacityAria", {
              enrolled,
              capacity,
            })}
          >
            <span
              className="block h-full rounded-full bg-solid"
              style={{ width: `${fill}%` }}
            />
          </div>
        )}

        {timeline.deadlineDate && (
          <p className="mt-2 mb-0 inline-flex items-center gap-1 text-[10.5px] text-ink-500">
            <Clock size={11} aria-hidden="true" />
            {t("provider.timeline.deadlineHint", {
              date: formatDate(timeline.deadlineDate),
            })}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 border-t border-paper-line px-3.5 py-2.5">
        <Link
          to={`/dashboard/services/${service.id}/timelines/${timeline.id}`}
          className="ga-btn ga-btn-secondary"
          style={{ padding: "5px 9px", fontSize: "11px" }}
        >
          {t("provider.workspace.openTimeline")}
          <ExternalLink size={12} aria-hidden="true" />
        </Link>
        {!previous && (
          <Link
            to={`/dashboard/services/${service.id}/timelines/${timeline.id}?compose=1`}
            className="ga-btn ga-btn-ghost"
            style={{ padding: "5px 9px", fontSize: "11px" }}
          >
            <Send size={12} aria-hidden="true" />
            {t("provider.workspace.newUpdate")}
          </Link>
        )}
        {!timeline.isArchived && (
          <Button
            variant="ghost"
            icon={Archive}
            onClick={() => onArchive(timeline)}
            style={{ padding: "5px 9px", fontSize: "11px" }}
          >
            {t("provider.timeline.archive", "Archive")}
          </Button>
        )}
      </div>
    </Card>
  );
}

export default function ServiceTimelines() {
  const t = useT();
  const { serviceId } = useParams();
  const { snack, showSnack } = useSnack();
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get("view") === "previous" ? "previous" : "current";
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiveError, setArchiveError] = useState("");
  const [archiving, setArchiving] = useState(false);
  const loadRequestRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const data = await providerPrivateView(serviceId);
      if (requestId !== loadRequestRef.current) return;
      if (data?.type !== "timeline") {
        setNotFound(true);
        return;
      }
      setService(data);
    } catch (err) {
      if (requestId !== loadRequestRef.current) return;
      if (isNotFoundError(err)) setNotFound(true);
      else setError(errorText(err, t));
    } finally {
      if (requestId === loadRequestRef.current) setLoading(false);
    }
  }, [serviceId, t]);

  useEffect(() => {
    load();
  }, [load]);

  const now = Date.now();
  const timelines = useMemo(
    () =>
      (Array.isArray(service?.timelines) ? service.timelines : []).filter(
        (timeline) => !Array.isArray(timeline.timelines),
      ),
    [service],
  );
  const current = timelines.filter(
    (timeline) => !isTimelinePrevious(timeline, now),
  );
  const previous = timelines.filter((timeline) =>
    isTimelinePrevious(timeline, now),
  );
  const shown = view === "previous" ? previous : current;

  const setView = (next) => {
    const params = new URLSearchParams(searchParams);
    if (next === "previous") params.set("view", "previous");
    else params.delete("view");
    setSearchParams(params, { replace: true });
  };

  const openArchive = (timeline) => {
    setArchiveTarget(timeline);
    setArchiveError("");
  };

  const archive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    setArchiveError("");
    try {
      await archiveTimeline(archiveTarget.id);
      setArchiveTarget(null);
      showSnack(t("provider.timeline.archivedToast", "Timeline archived."));
      await load();
    } catch (err) {
      setArchiveError(errorText(err, t));
    } finally {
      setArchiving(false);
    }
  };

  if (loading) return <Loading label={t("provider.timeline.loading")} />;

  if (notFound) {
    return (
      <Card>
        <EmptyState
          title={t("provider.workspace.notFoundTitle")}
          text={t("provider.workspace.notFoundText")}
          action={
            <Link to="/dashboard/services">
              <Button variant="secondary" icon={ArrowLeft}>
                {t("provider.workspace.backToServices")}
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  if (error || !service) {
    return (
      <div style={{ animation: "fadeUp 0.3s ease both" }}>
        <ErrorBox>{error || t("provider.timeline.loadError")}</ErrorBox>
        <Button variant="secondary" icon={RefreshCw} onClick={load}>
          {t("provider.common.refresh")}
        </Button>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-3 text-start"
      style={{ animation: "fadeUp 0.3s ease both" }}
    >
      {snack}
      <Link
        to={`/dashboard/services/${service.id}`}
        className="inline-flex min-h-9 w-fit items-center gap-1.5 text-[12.5px] font-semibold text-ink-600 no-underline hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        {t("provider.timeline.backToService")}
      </Link>

      <PageHeader
        title={t("provider.timeline.allTitle")}
        subtitle={t("provider.timeline.allSubtitle", {
          service: service.title,
        })}
        actions={
          <>
            <Button
              variant="secondary"
              icon={CalendarDays}
              onClick={() => setCreateOpen(true)}
            >
              {t("provider.workspace.createTimeline")}
            </Button>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              {t("provider.common.refresh")}
            </Button>
          </>
        }
      />

      <Tabs
        items={[
          {
            value: "current",
            label: t("provider.timeline.tabCurrent"),
            count: current.length,
          },
          {
            value: "previous",
            label: t("provider.timeline.tabPrevious"),
            count: previous.length,
          },
        ]}
        value={view}
        onChange={setView}
      />

      {shown.length === 0 ? (
        <Card>
          <EmptyState
            title={
              view === "previous"
                ? t("provider.timeline.noPreviousTitle")
                : t("provider.timeline.noCurrentTitle")
            }
            text={
              view === "previous"
                ? t("provider.timeline.noPreviousText")
                : t("provider.timeline.noCurrentText")
            }
            action={
              view === "current" && timelines.length === 0 ? (
                <Button
                  variant="secondary"
                  icon={CalendarDays}
                  onClick={() => setCreateOpen(true)}
                >
                  {t("provider.timeline.createFirst")}
                </Button>
              ) : view === "current" ? (
                <Button
                  variant="secondary"
                  icon={History}
                  onClick={() => setView("previous")}
                >
                  {t("provider.timeline.previousTimelines")}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  icon={CalendarDays}
                  onClick={() => setView("current")}
                >
                  {t("provider.timeline.currentTimelines")}
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {shown.map((timeline) => (
            <TimelineCard
              key={timeline.id}
              service={service}
              timeline={timeline}
              now={now}
              t={t}
              onArchive={openArchive}
            />
          ))}
        </div>
      )}
      <TimelineCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        serviceId={service.id}
        onCreated={async () => {
          await load();
          showSnack(
            t("provider.timeline.createdToast", "Timeline created."),
          );
        }}
      />
      <Modal
        open={Boolean(archiveTarget)}
        onClose={() => !archiving && setArchiveTarget(null)}
        title={t("provider.timeline.archiveTitle", "Archive this timeline?")}
        subtitle={t(
          "provider.timeline.archiveSubtitle",
          "Archived timelines move to Previous and stop accepting new enrollments.",
        )}
        width={440}
      >
        <ErrorBox>{archiveError}</ErrorBox>
        <div style={{ fontSize: "12.5px", color: C.muted, lineHeight: 1.6 }}>
          {t("provider.timeline.archiveBody", {
            label: archiveTarget?.label || "",
          })}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "18px",
            flexWrap: "wrap",
          }}
        >
          <Button variant="secondary" onClick={() => setArchiveTarget(null)}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="danger"
            icon={Archive}
            loading={archiving}
            onClick={archive}
          >
            {t("provider.timeline.archiveConfirm", "Archive timeline")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
