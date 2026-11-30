import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  Clock,
  RefreshCw,
  Users,
  Video,
} from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import EventRegistrationModal from "../features/events/EventRegistrationModal";
import { getPublicEvents } from "../api/providerPortalApi";
import { Modal, formatDate, errorText } from "../features/updatedDashboard/ui";
import { useT } from "../i18n";

const BRAND_FALLBACK = "Germany Assist";

function eventHostName(event) {
  const name = event?.hostName;
  if (!name || name === "Germany Assist") return BRAND_FALLBACK;
  return name;
}

export default function EventsPage() {
  const t = useT();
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
      setEvents(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      setEvents([]);
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-screen bg-white text-left transition-colors selection:bg-sky-200/60 dark:bg-slate-950 dark:selection:bg-sky-500/30">
      <NavigationBar />

      <main id="main-content" className="scroll-mt-16 lg:scroll-mt-20">
        <section className="bg-gradient-to-b from-sky-50 via-white to-white px-4 py-12 sm:px-6 sm:py-16 dark:from-slate-900 dark:via-slate-950 dark:to-slate-950">
          <div className="mx-auto max-w-7xl">
            <p className="inline-flex items-center rounded-full border border-sky-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-widest text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
              {t("nav.events")}
            </p>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              {t("public.events.title", "Free live sessions")}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
              {t(
                "public.events.subtitle",
                "Webinars and live Q&A sessions from Germany Assist and verified providers. Registration is free; recordings are added to your library when a session is recorded.",
              )}
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/services"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
              >
                {t("home.browseServices")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/signup"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                {t("public.events.createAccount", "Create a free account")}
              </Link>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="upcoming-events-title"
          className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12"
        >
          <div className="flex items-end justify-between gap-4">
            <h2
              id="upcoming-events-title"
              className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
            >
              {t("public.events.upcoming", "Upcoming events")}
            </h2>
          </div>

          <div className="mt-6">
            {loading ? (
              <>
                <p className="sr-only" role="status" aria-live="polite">
                  {t("public.events.loading", "Loading events…")}
                </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-[320px] animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="h-32 bg-slate-200 dark:bg-slate-800" />
                      <div className="space-y-3 p-5">
                        <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                        <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
                        <div className="h-3 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : error ? (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-8 dark:border-red-500/30 dark:bg-red-500/10"
              >
                <h2 className="text-lg font-bold text-red-800 dark:text-red-300">
                  {t("public.events.loadErrorTitle", "We couldn't load events")}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-red-700 dark:text-red-300/80">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={load}
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-red-800 shadow-sm ring-1 ring-red-200 transition-colors hover:bg-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:bg-red-500/10 dark:text-red-200 dark:ring-red-500/30 dark:hover:bg-red-500/20"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  {t("common.retry")}
                </button>
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                <span
                  className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  aria-hidden="true"
                >
                  <Calendar className="h-6 w-6" />
                </span>
                <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                  {t("public.events.emptyTitle", "No upcoming events")}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {t(
                    "public.events.emptyBody",
                    "New free sessions are published regularly. Check back soon or browse the service catalogue in the meantime.",
                  )}
                </p>
                <Link
                  to="/services"
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                >
                  {t("home.browseServices")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <li key={event.id}>
                    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                      <div className="relative h-32 w-full overflow-hidden bg-sky-50 dark:bg-slate-800">
                        {event.thumbnail ? (
                          <img
                            src={event.thumbnail}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-sky-100 to-white text-sky-700 dark:from-slate-800 dark:to-slate-900 dark:text-sky-300">
                            <Video className="h-8 w-8" aria-hidden="true" />
                          </div>
                        )}
                        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                          <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                            {t("public.events.free", "Free")}
                          </span>
                          {event.isRecorded && (
                            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-700 backdrop-blur dark:bg-slate-950/80 dark:text-slate-200">
                              {t("public.events.recorded", "Recorded")}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="text-base font-bold leading-snug text-slate-900 dark:text-white">
                          {event.title}
                        </h3>
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                          {event.description}
                        </p>

                        <dl className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                          <div className="flex items-center gap-2">
                            <Calendar
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <dt className="sr-only">{t("public.events.date", "Date")}</dt>
                            <dd>{formatDate(event.eventDate)}</dd>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <dt className="sr-only">{t("public.events.time", "Time")}</dt>
                            <dd>
                              {event.startTime}
                              {event.timezone ? ` ${event.timezone}` : ""}
                            </dd>
                          </div>
                          <div className="flex items-center gap-2">
                            <Users
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <dt className="sr-only">{t("public.events.capacity", "Capacity")}</dt>
                            <dd>
                              {t(
                                "public.events.registered",
                                "{registered} / {capacity} registered",
                                {
                                  registered: event.registeredCount,
                                  capacity: event.capacity,
                                },
                              )}
                            </dd>
                          </div>
                        </dl>

                        <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-500">
                          {t("public.events.hostedBy", "Hosted by {host}", {
                            host: eventHostName(event),
                          })}
                        </p>

                        <div className="mt-auto flex gap-2 pt-4">
                          <button
                            type="button"
                            onClick={() => setDetail(event)}
                            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            {t("public.events.details", "Details")}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRegisterEvent(event)}
                            disabled={event.registrationOpen === false}
                            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-sky-700 px-3 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {event.registrationOpen === false
                              ? t("public.events.registrationClosed", "Registration closed")
                              : t("public.events.registerFree", "Register free")}
                          </button>
                        </div>
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.title}
        subtitle={`${formatDate(detail?.eventDate)} · ${detail?.startTime || ""} ${
          detail?.timezone || ""
        }`}
        width={560}
      >
        {detail && (
          <div className="text-left">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                {t("public.events.free", "Free")}
              </span>
              {detail.isRecorded && (
                <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-sky-800 dark:bg-sky-500/10 dark:text-sky-300">
                  {t("public.events.recorded", "Recorded")}
                </span>
              )}
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {detail.description}
            </p>

            <dl className="mt-4 grid gap-2 text-sm">
              <Row label={t("public.events.host", "Host")} value={eventHostName(detail)} />
              <Row
                label={t("public.events.registrationDeadline", "Registration deadline")}
                value={formatDate(detail.registrationDeadline)}
              />
              <Row
                label={t("public.events.capacity", "Capacity")}
                value={`${detail.registeredCount} / ${detail.capacity}`}
              />
              {detail.notes && (
                <Row label={t("public.events.notes", "Notes")} value={detail.notes} />
              )}
            </dl>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setRegisterEvent(detail);
                  setDetail(null);
                }}
                disabled={detail.registrationOpen === false}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Video className="h-4 w-4" aria-hidden="true" />
                {detail.registrationOpen === false
                  ? t("public.events.registrationClosed", "Registration closed")
                  : t("public.events.registerFree", "Register free")}
              </button>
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

      <FooterSection />
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="text-right font-semibold text-slate-900 dark:text-white">
        {value || "—"}
      </dd>
    </div>
  );
}
