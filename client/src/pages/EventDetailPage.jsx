import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  RefreshCw,
  Users,
  Video,
} from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import EventRegistrationModal from "../features/events/EventRegistrationModal";
import EventComments from "../features/events/EventComments";
import ShareEventButton from "../features/events/ShareEventButton";
import JoinSessionButton from "../features/events/JoinSessionButton";
import AddToCalendarMenu from "../features/events/AddToCalendarMenu";
import { getClientRegistrations, getPublicEvent } from "../api/providerPortalApi";
import { useAuth } from "../contexts/AuthContext";
import { errorText, formatDateOnly } from "../features/updatedDashboard/ui";
import {
  eventClosedReason,
  eventDateLabel,
  eventHasRecording,
  eventHostName,
  eventLifecycle,
  eventTimeLabel,
  isLiveSoon,
} from "../features/events/eventUtils";
import { RecordingProviderBadge } from "../features/events/RecordingQuickAdd";
import { useT } from "../i18n";

export default function EventDetailPage() {
  const t = useT();
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [myRegistration, setMyRegistration] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const data = await getPublicEvent(id);
      setEvent(data);
      setMyRegistration(null);
      if (isAuthenticated) {
        try {
          const registrations = await getClientRegistrations();
          const rows = Array.isArray(registrations?.data)
            ? registrations.data
            : [];
          const match = rows.find(
            (row) =>
              String(row?.event?.id) === String(data?.id) &&
              row?.status === "confirmed",
          );
          setMyRegistration(match || null);
        } catch {
          // Roles without a client registrations list (provider/admin) are
          // treated as not registered on this public page.
          setMyRegistration(null);
        }
      }
    } catch (err) {
      setEvent(null);
      if (err?.response?.status === 404) setNotFound(true);
      else setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated, t]);

  useEffect(() => {
    load();
  }, [load]);

  const hostName = eventHostName(event);
  const hostLink =
    event?.host?.id && event?.host?.type !== "platform"
      ? `/service-provider/${event.host.id}`
      : null;
  const closedReason = eventClosedReason(event);
  const closedLabel =
    closedReason === "full"
      ? t("public.events.soldOut", "Sold out")
      : t("public.events.registrationClosed", "Registration closed");
  const recordingAvailable = eventHasRecording(event);
  // ADR-ENG-EVENTS-RECORDING-01 D4.3: past recorded sessions without a
  // published recording yet set the "Recording coming soon" expectation.
  const lifecycle = event ? eventLifecycle(event) : null;
  const recordingComingSoon = Boolean(
    event &&
      !recordingAvailable &&
      event.isRecorded !== false &&
      (lifecycle?.state === "completed" ||
        lifecycle?.state === "endedNeedsCompletion"),
  );
  const liveSoon = isLiveSoon(event);
  const spotsLeft = Number(event?.spotsLeft);
  const capacity = Number(event?.capacity) || 0;
  const registered = Number(event?.registeredCount) || 0;
  const confirmed = Boolean(myRegistration);

  return (
    <div className="min-h-screen bg-paper pb-24 text-left selection:bg-solid-strong selection:text-white md:pb-0">
      <NavigationBar />
      <main id="main-content" className="scroll-mt-16 lg:scroll-mt-20">
        {loading ? (
          <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6">
            <p role="status" className="text-[13px] text-ink-500">
              {t("public.events.loadingDetail", "Loading session…")}
            </p>
            <div className="mt-6 h-10 w-2/3 animate-pulse rounded-lg bg-ink-200 motion-reduce:animate-none" />
            <div className="mt-4 h-4 w-1/2 animate-pulse rounded bg-ink-200 motion-reduce:animate-none" />
          </div>
        ) : notFound ? (
          <section className="mx-auto max-w-[720px] px-4 py-20 text-center sm:px-6">
            <p className="eyebrow justify-center">
              {t("public.events.notFoundEyebrow", "Session unavailable")}
            </p>
            <h1 className="display-lg mt-4">
              {t("public.events.notFoundTitle", "This session isn’t available")}
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-ink-500">
              {t(
                "public.events.notFoundBody",
                "It may have been cancelled or the link is incorrect. Browse upcoming and recorded sessions instead.",
              )}
            </p>
            <Link
              to="/events"
              className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-solid px-6 text-sm font-semibold text-on-solid hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t("public.events.backToEvents", "Back to events")}
            </Link>
          </section>
        ) : error ? (
          <section className="mx-auto max-w-[720px] px-4 py-20 sm:px-6">
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 p-8"
            >
              <h1 className="text-lg font-bold text-red-800">
                {t("public.events.loadErrorTitle", "We couldn't load events")}
              </h1>
              <p className="mt-2 text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={load}
                className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-300 bg-white px-4 text-sm font-semibold text-red-800 hover:border-brand-600 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                {t("common.retry")}
              </button>
            </div>
          </section>
        ) : event ? (
          <>
            <section className="border-b border-paper-line px-4 pb-10 pt-10 sm:px-6 sm:pb-12">
              <div className="mx-auto max-w-[1240px]">
                <Link
                  to="/events"
                  className="inline-flex min-h-9 items-center gap-2 text-[13px] font-medium text-brand-800 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  {t("public.events.backToEvents", "Back to events")}
                </Link>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-amber-200 bg-accent-warm-soft px-3 py-1 font-sans text-xs font-semibold text-accent-warm">
                    {t("public.events.free", "Free")}
                  </span>
                  {recordingAvailable ? (
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-sans text-xs font-semibold text-emerald-800">
                      {t("public.events.recordingAvailable", "Recording available")}
                    </span>
                  ) : liveSoon ? (
                    <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1 font-sans text-xs font-semibold text-red-700">
                      {t("public.events.liveSoon", "Live soon")}
                    </span>
                  ) : (
                    <span className="rounded-full border border-paper-line bg-white px-3 py-1 font-sans text-xs font-semibold text-ink-500">
                      {t("public.events.upcomingBadge", "Upcoming")}
                    </span>
                  )}
                </div>
                <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <h1 className="display-lg max-w-[22ch]">{event.title}</h1>
                  <ShareEventButton event={event} label={t("public.events.share", "Share event")} />
                </div>
                <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 font-sans text-[13px] tabular-nums text-ink-600">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    <dt className="sr-only">{t("public.events.date", "Date")}</dt>
                    <dd>{eventDateLabel(event)}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    <dt className="sr-only">{t("public.events.time", "Time")}</dt>
                    <dd>{eventTimeLabel(event)}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    <dt className="sr-only">{t("public.events.format", "Format")}</dt>
                    <dd>{t("public.events.online", "Online session")}</dd>
                  </div>
                </dl>
              </div>
            </section>

            <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:py-14">
              <div className="min-w-0 space-y-8">
                <section>
                  <h2 className="text-[15px] font-semibold text-ink-950">
                    {t("public.events.aboutSession", "About this session")}
                  </h2>
                  <p className="mt-3 max-w-[68ch] whitespace-pre-line text-[15px] leading-relaxed text-ink-600">
                    {event.description}
                  </p>
                  {event.notes && (
                    <div className="mt-5 rounded-2xl border border-paper-line bg-paper-subtle p-4">
                      <h3 className="text-[13px] font-semibold text-ink-950">
                        {t("public.events.notes", "Notes")}
                      </h3>
                      <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-ink-600">
                        {event.notes}
                      </p>
                    </div>
                  )}
                </section>

                {recordingAvailable && (
                  <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-emerald-950">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          {t("public.events.recordingAvailable", "Recording available")}
                          <RecordingProviderBadge url={event.recordingUrl} t={t} />
                        </h2>
                        <p className="mt-1 text-[13px] text-emerald-900">
                          {event.recordingPublishedAt
                            ? t("public.events.recordingPublishedOn", "Published {date}", {
                                date: formatDateOnly(event.recordingPublishedAt),
                              })
                            : t(
                                "public.events.recordingWatchNote",
                                "Watch the session recording at your own pace.",
                              )}
                        </p>
                      </div>
                      <a
                        href={event.recordingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-solid px-5 text-[13px] font-semibold text-on-solid hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        {t("public.events.watchRecording", "Watch recording")}
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </section>
                )}

                {recordingComingSoon && (
                  <section
                    aria-label={t(
                      "public.events.recordingComingSoonLabel",
                      "Recording status",
                    )}
                    className="rounded-2xl border border-paper-line bg-white p-5"
                  >
                    <p role="note" className="text-[13px] leading-relaxed text-ink-500">
                      {t(
                        "public.events.recordingComingSoon",
                        "Recording coming soon — the host has not published it yet.",
                      )}
                    </p>
                  </section>
                )}

                <section className="rounded-2xl border border-paper-line bg-white p-5">
                  <h2 className="text-[15px] font-semibold text-ink-950">
                    {t("public.events.host", "Host")}
                  </h2>
                  <div className="mt-3 flex items-center gap-3">
                    {event.host?.image ? (
                      <img
                        src={event.host.image}
                        alt=""
                        className="h-11 w-11 rounded-full object-cover"
                      />
                    ) : (
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-paper-subtle text-ink-500">
                        <Video className="h-5 w-5" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-[14px] font-semibold text-ink-950">
                        {hostLink ? (
                          <Link
                            to={hostLink}
                            className="underline decoration-paper-line underline-offset-2 hover:decoration-ink-900"
                          >
                            {hostName}
                          </Link>
                        ) : (
                          hostName
                        )}
                        {event.host?.isVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-800">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            {t("public.events.verifiedHost", "Verified host")}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-[12px] text-ink-500">
                        {t(
                          "public.events.hostedByOrganizer",
                          "Organized on Germany Assist",
                        )}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-paper-line bg-white p-5">
                  <EventComments eventId={event.id} />
                </section>
              </div>

              <aside className="lg:sticky lg:top-24 lg:self-start">
                <div className="rounded-2xl border border-paper-line bg-white p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[15px] font-semibold text-ink-950">
                      {t("public.events.free", "Free")}
                    </span>
                    <span className="font-sans text-[12px] tabular-nums text-ink-500">
                      {eventDateLabel(event)}
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-ink-600">
                    {eventTimeLabel(event)}
                  </p>
                  <dl className="mt-4 space-y-2 border-t border-paper-line pt-4 text-[13px]">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="flex items-center gap-2 text-ink-500">
                        <Users className="h-4 w-4" aria-hidden="true" />
                        {t("public.events.capacity", "Capacity")}
                      </dt>
                      <dd className="font-semibold text-ink-950">
                        {closedReason === "full" || spotsLeft === 0
                          ? t("public.events.soldOut", "Sold out")
                          : t(
                              "public.events.spotsLeft",
                              "{count} spot(s) left",
                              { count: Math.max(spotsLeft, 0) },
                            )}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-500">
                        {t("public.events.registeredCount", "Registered")}
                      </dt>
                      <dd className="font-sans font-medium tabular-nums text-ink-700">
                        {registered} / {capacity}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-500">
                        {t(
                          "public.events.registrationDeadline",
                          "Registration deadline",
                        )}
                      </dt>
                      <dd className="font-semibold text-ink-950">
                        {formatDateOnly(event.registrationDeadline)}
                      </dd>
                    </div>
                  </dl>

                  {registered > 0 && (
                    <div className="mt-4 flex items-center gap-2 border-t border-paper-line pt-4">
                      <span
                        className="flex -space-x-2 rtl:space-x-reverse"
                        aria-hidden="true"
                      >
                        {Array.from({ length: Math.min(registered, 5) }).map(
                          (_, index) => (
                            <span
                              key={index}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-paper-line bg-paper-subtle text-ink-500"
                            >
                              <Users
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </span>
                          ),
                        )}
                      </span>
                      <span className="text-[12px] font-medium text-ink-600">
                        {t(
                          "public.events.registeredSocialProof",
                          "{count} registered",
                          { count: registered },
                        )}
                      </span>
                    </div>
                  )}

                  <div className="mt-5 space-y-2">
                    {recordingAvailable ? (
                      <a
                        href={event.recordingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-solid px-4 text-sm font-semibold text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        {t("public.events.watchRecording", "Watch recording")}
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    ) : confirmed ? (
                      <div className="space-y-2">
                        <p className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-800">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          {t("public.events.registeredState", "Registered")}
                        </p>
                        <JoinSessionButton
                          event={event}
                          confirmed
                          fullWidth
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRegisterOpen(true)}
                        disabled={Boolean(closedReason)}
                        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-solid px-4 text-sm font-semibold text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {closedReason
                          ? closedLabel
                          : t("public.events.registerFree", "Register free")}
                      </button>
                    )}
                    <AddToCalendarMenu event={event} className="w-full" />
                  </div>
                  {closedReason && !recordingAvailable && (
                    <p className="mt-3 text-[12px] leading-relaxed text-ink-500">
                      {closedReason === "full"
                        ? t(
                            "public.events.fullNotice",
                            "All seats are taken for this session.",
                          )
                        : t(
                            "public.events.closedNotice",
                            "Registration is closed for this event. The deadline has passed or all seats are taken.",
                          )}
                    </p>
                  )}
                  {!recordingAvailable && event.registrationOpen && (
                    <p className="mt-3 text-[12px] leading-relaxed text-ink-500">
                      {t(
                        "public.events.registrationHint",
                        "The session join link is sent by email after registration.",
                      )}
                    </p>
                  )}
                </div>
              </aside>
            </div>

            {/* Sticky mobile action bar (ADR-DESIGN-EVENTS-02 D6.2): the single
                primary action stays reachable without scrolling on phones. */}
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-paper-line bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:hidden">
              <div className="mx-auto flex max-w-[1240px] items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink-950">
                    {event.title}
                  </p>
                  <p className="truncate text-[12px] text-ink-500">
                    {eventDateLabel(event)} · {eventTimeLabel(event)}
                  </p>
                </div>
                {recordingAvailable ? (
                  <a
                    href={event.recordingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-solid px-4 text-[13px] font-semibold text-on-solid hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                  >
                    {t("public.events.watchRecording", "Watch recording")}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : confirmed ? (
                  liveSoon ? (
                    <JoinSessionButton
                      event={event}
                      confirmed
                      showNote={false}
                    />
                  ) : (
                    <span className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 text-[13px] font-semibold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {t("public.events.registeredState", "Registered")}
                    </span>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => setRegisterOpen(true)}
                    disabled={Boolean(closedReason)}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-solid px-4 text-[13px] font-semibold text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {closedReason
                      ? closedLabel
                      : t("public.events.registerFree", "Register free")}
                  </button>
                )}
              </div>
            </div>
          </>
        ) : null}
      </main>

      <EventRegistrationModal
        event={event}
        open={registerOpen && Boolean(event)}
        onClose={() => setRegisterOpen(false)}
        onRegistered={load}
      />
      <FooterSection />
    </div>
  );
}
