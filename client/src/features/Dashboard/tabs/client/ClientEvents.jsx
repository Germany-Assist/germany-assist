import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  CalendarPlus,
  Clock,
  ExternalLink,
  RefreshCw,
  Video,
} from "lucide-react";
import {
  cancelClientRegistration,
  getClientRegistrations,
  getPublicEvents,
} from "../../../../api/providerPortalApi";
import EventCard from "../../../events/EventCard";
import EventLibraryCard from "../../../events/EventLibraryCard";
import EventRegistrationModal from "../../../events/EventRegistrationModal";
import { useT } from "../../../../i18n/index.jsx";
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
  useSnack,
  formatDate,
  errorText,
} from "../../../updatedDashboard/ui";
import {
  eventCalendarUrl,
  eventDateLabel,
  eventHasRecording,
  eventHostName,
  eventTimeLabel,
} from "../../../events/eventUtils";

const TABS = [
  { value: "upcoming", key: "client.events.upcoming", fallback: "Upcoming" },
  { value: "registrations", key: "client.events.myRegistrations", fallback: "My registrations" },
  { value: "past", key: "client.events.pastSessions", fallback: "Past & recordings" },
];

export default function ClientEvents() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [tab, setTab] = useState("upcoming");
  const [upcoming, setUpcoming] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [past, setPast] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registerEvent, setRegisterEvent] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [upcomingData, registrationsData, pastData] = await Promise.all([
        getPublicEvents(),
        getClientRegistrations(),
        getPublicEvents({ past: "true" }),
      ]);
      setUpcoming(Array.isArray(upcomingData?.data) ? upcomingData.data : []);
      setRegistrations(
        Array.isArray(registrationsData?.data) ? registrationsData.data : [],
      );
      setPast(Array.isArray(pastData?.data) ? pastData.data : []);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const confirmCancel = async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    try {
      await cancelClientRegistration(cancelTarget.id);
      setCancelTarget(null);
      showSnack(
        t(
          "client.events.cancelledToast",
          "Registration cancelled. The seat is free again.",
        ),
      );
      await load();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setCancelling(false);
    }
  };

  const tabItems = TABS.map((item) => ({
    value: item.value,
    label: t(item.key, item.fallback),
    count:
      item.value === "upcoming"
        ? upcoming.length
        : item.value === "registrations"
          ? registrations.length
          : past.length,
  }));

  return (
    <div>
      {snack}
      <PageHeader
        title={t("home.events")}
        subtitle={t(
          "client.events.subtitle",
          "Free live sessions from Germany Assist and verified providers. Register, manage your seats and rewatch published recordings in one place.",
        )}
        actions={
          <Button variant="secondary" icon={RefreshCw} loading={loading} onClick={load}>
            {t("client.common.refresh")}
          </Button>
        }
      />

      <Tabs items={tabItems} value={tab} onChange={setTab} />

      {error ? (
        <div role="alert">
          <ErrorBox>{error}</ErrorBox>
        </div>
      ) : loading ? (
        <Loading label={t("client.events.loading")} />
      ) : tab === "upcoming" ? (
        upcoming.length === 0 ? (
          <Card>
            <EmptyState
              title={t("client.events.emptyTitle")}
              text={t("client.events.emptyBody")}
            />
          </Card>
        ) : (
          <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((event) => (
              <li key={event.id}>
                <EventCard event={event} onRegister={setRegisterEvent} />
              </li>
            ))}
          </ul>
        )
      ) : tab === "registrations" ? (
        registrations.length === 0 ? (
          <Card>
            <EmptyState
              icon={Calendar}
              title={t(
                "client.events.registrationsEmptyTitle",
                "No registrations yet",
              )}
              text={t(
                "client.events.registrationsEmptyBody",
                "Register for an upcoming session and it will appear here with your seat status.",
              )}
              action={
                <Button variant="primary" onClick={() => setTab("upcoming")}>
                  {t("public.events.browseSessions", "Browse sessions")}
                </Button>
              }
            />
          </Card>
        ) : (
          <ul className="grid gap-4">
            {registrations.map((registration) => {
              const event = registration.event;
              if (!event) return null;
              const eventCancelled = ["cancelled", "archived"].includes(
                event.status,
              );
              const registrationCancelled = registration.status === "cancelled";
              const canCancel =
                registration.status === "confirmed" &&
                event.status === "active" &&
                !eventCancelled;
              return (
                <li key={registration.id}>
                  <article className="rounded-2xl border border-paper-line bg-white p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={registrationCancelled ? "red" : "green"}>
                            {registrationCancelled
                              ? t("client.events.registrationCancelled", "Cancelled")
                              : t("client.events.registrationConfirmed", "Confirmed")}
                          </Badge>
                          {eventCancelled && (
                            <Badge tone="red">
                              {t("public.events.cancelled", "Cancelled")}
                            </Badge>
                          )}
                          {eventHasRecording(event) && (
                            <Badge tone="blue">
                              {t("public.events.recordingAvailable", "Recording available")}
                            </Badge>
                          )}
                        </div>
                        <h3 className="mt-2 text-[15px] font-semibold text-ink-950">
                          <Link
                            to={`/events/${event.id}`}
                            className="hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                          >
                            {event.title}
                          </Link>
                        </h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            {eventDateLabel(event)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            {eventTimeLabel(event)}
                          </span>
                          <span>{eventHostName(event)}</span>
                        </div>
                        <p className="mt-2 text-[12px] text-ink-500">
                          {t(
                            "client.events.registrationDate",
                            "Registered {date}",
                            { date: formatDate(registration.createdAt) },
                          )}
                        </p>
                        {eventCancelled && (
                          <p className="mt-2 text-[12px] text-ink-600">
                            {t(
                              "client.events.eventCancelledNote",
                              "This session was cancelled. No action is needed from you.",
                            )}
                          </p>
                        )}
                        {!eventCancelled && !registrationCancelled && (
                          <p className="mt-2 text-[12px] text-ink-500">
                            {t(
                              "client.events.joinLinkNote",
                              "The session join link is sent to your account email. You can add the session to your calendar anytime.",
                            )}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {!eventCancelled && !registrationCancelled && (
                          <a
                            href={eventCalendarUrl(event.id)}
                            download
                            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-300 bg-white px-4 text-[13px] font-medium text-ink-700 hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                          >
                            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                            {t("public.events.addToCalendar", "Add to calendar")}
                          </a>
                        )}
                        {eventHasRecording(event) && (
                          <a
                            href={event.recordingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-solid px-4 text-[13px] font-semibold text-on-solid hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                          >
                            {t("provider.eventLibrary.openRecording", "Watch recording")}
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                        <Link
                          to={`/events/${event.id}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-300 bg-white px-4 text-[13px] font-medium text-ink-700 hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                        >
                          {t("client.events.details", "Details")}
                        </Link>
                        {canCancel && (
                          <Button
                            variant="ghost"
                            onClick={() => setCancelTarget(registration)}
                          >
                            {t("client.events.cancelRegistration", "Cancel registration")}
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )
      ) : past.length === 0 ? (
        <Card>
          <EmptyState
            icon={Video}
            title={t("client.events.pastEmptyTitle", "No recorded sessions yet")}
            text={t(
              "client.events.pastEmptyBody",
              "Published recordings from past sessions will appear here.",
            )}
          />
        </Card>
      ) : (
        <div className="grid gap-3">
          {past.map((event) => (
            <EventLibraryCard key={event.id} event={event} />
          ))}
        </div>
      )}

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => !cancelling && setCancelTarget(null)}
        preventClose={cancelling}
        title={t("client.events.cancelConfirmTitle", "Cancel your registration?")}
        width={440}
      >
        <p style={{ margin: 0, fontSize: "13px", lineHeight: 1.6 }}>
          {t(
            "client.events.cancelConfirmBody",
            "Cancel your seat for {title}? Your spot becomes available to someone else.",
            { title: cancelTarget?.event?.title || "" },
          )}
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
            disabled={cancelling}
            onClick={() => setCancelTarget(null)}
          >
            {t("client.events.keepRegistration", "Keep registration")}
          </Button>
          <Button
            variant="danger"
            loading={cancelling}
            onClick={confirmCancel}
          >
            {t("client.events.cancelRegistration", "Cancel registration")}
          </Button>
        </div>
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
