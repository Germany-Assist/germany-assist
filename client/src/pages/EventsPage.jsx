import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  Clock,
  RefreshCw,
  Users,
  Video,
  MessageCircle,
  Send,
  Trash2,
} from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import EventRegistrationModal from "../features/events/EventRegistrationModal";
import {
  addEventComment,
  deleteEventComment,
  getEventComments,
  getPublicEvents,
} from "../api/providerPortalApi";
import { Modal, formatDate, errorText } from "../features/updatedDashboard/ui";
import { useAuth } from "../contexts/AuthContext";
import { useT } from "../i18n";

const BRAND_FALLBACK = "Germany Assist";

function eventHostName(event) {
  const name = event?.hostName;
  if (!name || name === "Germany Assist") return BRAND_FALLBACK;
  return name;
}

export default function EventsPage() {
  const t = useT();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [registerEvent, setRegisterEvent] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState("");
  const [commentDraft, setCommentDraft] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState("");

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

  const detailId = detail?.id || null;

  useEffect(() => {
    if (!detailId) {
      setComments([]);
      setCommentsError("");
      setCommentDraft("");
      return undefined;
    }
    let active = true;
    setCommentsLoading(true);
    setCommentsError("");
    getEventComments(detailId)
      .then((data) => {
        if (!active) return;
        setComments(Array.isArray(data) ? data : data?.data || []);
      })
      .catch((err) => {
        if (!active) return;
        setComments([]);
        setCommentsError(errorText(err));
      })
      .finally(() => {
        if (active) setCommentsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [detailId]);

  const submitComment = async (event) => {
    event.preventDefault();
    const body = commentDraft.trim();
    if (!detail || !body || postingComment) return;
    setPostingComment(true);
    setCommentsError("");
    try {
      const created = await addEventComment(detail.id, { commentBody: body });
      const comment = created?.data || created;
      setComments((current) => [...current, comment]);
      setCommentDraft("");
    } catch (err) {
      setCommentsError(errorText(err));
    } finally {
      setPostingComment(false);
    }
  };

  const removeComment = async (commentId) => {
    if (!detail || !commentId) return;
    setDeletingCommentId(commentId);
    setCommentsError("");
    try {
      await deleteEventComment(detail.id, commentId);
      setComments((current) =>
        current.filter((comment) => comment.id !== commentId),
      );
    } catch (err) {
      setCommentsError(errorText(err));
    } finally {
      setDeletingCommentId("");
    }
  };

  const signinHref = `/signin?next=${encodeURIComponent(
    `${location.pathname}${location.search}`,
  )}`;

  return (
    <div className="min-h-screen bg-paper text-left selection:bg-solid-strong selection:text-white">
      <NavigationBar />

      <main id="main-content" className="scroll-mt-16 lg:scroll-mt-20">
        <section className="border-b border-paper-line px-4 pb-12 pt-12 sm:px-6 sm:pb-16 sm:pt-16">
          <div className="mx-auto max-w-[1240px]">
            <p className="eyebrow">
              {t("nav.events")}
              <span className="text-ink-300" aria-hidden="true">
                /
              </span>
              <span className="text-ink-500">
                {t("public.events.eyebrowMeta", "Live sessions")}
              </span>
            </p>
            <h1 className="display-lg mt-5 max-w-[16ch]">
              {t("public.events.title", "Free live sessions")}
            </h1>
            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-500">
              {t(
                "public.events.subtitle",
                "Webinars and live Q&A sessions from Germany Assist and verified providers. Registration is free; recordings are added to your library when a session is recorded.",
              )}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/services" className="btn-primary min-h-12 px-6">
                {t("home.browseServices")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/signup" className="btn-secondary min-h-12 px-6">
                {t("public.events.createAccount", "Create a free account")}
              </Link>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="upcoming-events-title"
          className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 sm:py-16"
        >
          <div className="flex items-end justify-between gap-4 border-b border-paper-line pb-5">
            <h2
              id="upcoming-events-title"
              className="font-display text-3xl leading-none tracking-[-0.01em] text-ink-950"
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
                      className="h-[320px] animate-pulse overflow-hidden rounded-2xl border border-ink-200 bg-white "
                    >
                      <div className="h-32 bg-ink-200 " />
                      <div className="space-y-3 p-5">
                        <div className="h-5 w-3/4 rounded bg-ink-200 " />
                        <div className="h-3 w-full rounded bg-ink-200 " />
                        <div className="h-3 w-5/6 rounded bg-ink-200 " />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : error ? (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-8"
              >
                <h2 className="text-lg font-bold text-red-800 ">
                  {t("public.events.loadErrorTitle", "We couldn't load events")}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-red-700 ">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={load}
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-red-800 shadow-sm ring-1 ring-red-200 transition-colors hover:bg-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 "
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  {t("common.retry")}
                </button>
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-paper-line bg-paper-subtle p-10 text-center">
                <span
                  className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white text-ink-500 "
                  aria-hidden="true"
                >
                  <Calendar className="h-6 w-6" />
                </span>
                <h2 className="mt-4 text-lg font-medium text-ink-950">
                  {t("public.events.emptyTitle", "No upcoming events")}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-600 ">
                  {t(
                    "public.events.emptyBody",
                    "New free sessions are published regularly. Check back soon or browse the service catalogue in the meantime.",
                  )}
                </p>
                <Link
                  to="/services"
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-solid px-4 text-sm font-semibold text-white transition-colors hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  {t("home.browseServices")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <ul className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <li key={event.id}>
                    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-paper-line bg-white transition-colors hover:border-ink-300">
                      <div className="relative h-36 w-full overflow-hidden border-b border-paper-line bg-ink-50">
                        {event.thumbnail ? (
                          <img
                            src={event.thumbnail}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ink-100 to-white text-ink-900 ">
                            <Video className="h-8 w-8" aria-hidden="true" />
                          </div>
                        )}
                        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                          <span className="rounded-full border border-paper-line bg-white/95 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-700 backdrop-blur">
                            {t("public.events.free", "Free")}
                          </span>
                          {event.isRecorded && (
                            <span className="rounded-full border border-paper-line bg-white/95 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-500 backdrop-blur">
                              {t("public.events.recorded", "Recorded")}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="text-[16px] font-medium leading-snug tracking-[-0.01em] text-ink-950">
                          {event.title}
                        </h3>
                        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-500">
                          {event.description}
                        </p>

                        <dl className="mt-4 space-y-1.5 font-mono text-[11px] text-ink-500">
                          <div className="flex items-center gap-2">
                            <Calendar
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <dt className="sr-only">
                              {t("public.events.date", "Date")}
                            </dt>
                            <dd>{formatDate(event.eventDate)}</dd>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <dt className="sr-only">
                              {t("public.events.time", "Time")}
                            </dt>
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
                            <dt className="sr-only">
                              {t("public.events.capacity", "Capacity")}
                            </dt>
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

                        <p className="mt-3 text-[11.5px] text-ink-500">
                          {t("public.events.hostedBy", "Hosted by {host}", {
                            host: eventHostName(event),
                          })}
                        </p>

                        <div className="mt-auto flex gap-2 pt-4">
                          <button
                            type="button"
                            onClick={() => setDetail(event)}
                            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border border-paper-line bg-white px-3 text-[13px] font-medium text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                          >
                            {t("public.events.details", "Details")}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRegisterEvent(event)}
                            disabled={event.registrationOpen === false}
                            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-solid px-3 text-[13px] font-medium text-white transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {event.registrationOpen === false
                              ? t(
                                  "public.events.registrationClosed",
                                  "Registration closed",
                                )
                              : t(
                                  "public.events.registerFree",
                                  "Register free",
                                )}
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
              <span className="rounded-full border border-paper-line px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-600">
                {t("public.events.free", "Free")}
              </span>
              {detail.isRecorded && (
                <span className="rounded-full border border-paper-line px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-500">
                  {t("public.events.recorded", "Recorded")}
                </span>
              )}
            </div>

            <p className="mt-3 text-sm leading-relaxed text-ink-600 ">
              {detail.description}
            </p>

            <dl className="mt-4 grid gap-2 text-sm">
              <Row
                label={t("public.events.host", "Host")}
                value={eventHostName(detail)}
              />
              <Row
                label={t(
                  "public.events.registrationDeadline",
                  "Registration deadline",
                )}
                value={formatDate(detail.registrationDeadline)}
              />
              <Row
                label={t("public.events.capacity", "Capacity")}
                value={`${detail.registeredCount} / ${detail.capacity}`}
              />
              {detail.notes && (
                <Row
                  label={t("public.events.notes", "Notes")}
                  value={detail.notes}
                />
              )}
            </dl>

            <div className="mt-6 border-t border-paper-line pt-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-ink-950">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {t("public.events.commentsTitle", "Comments")}
                  {comments.length > 0 && (
                    <span className="font-mono text-[11px] font-normal text-ink-500">
                      {comments.length}
                    </span>
                  )}
                </h3>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-500">
                  {t("public.events.commentsOnly", "Comments only")}
                </span>
              </div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink-500">
                {t(
                  "public.events.commentsHint",
                  "Ask a question or share notes with other attendees. This is not a live chat.",
                )}
              </p>

              {commentsError && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700"
                >
                  {commentsError}
                </p>
              )}

              {commentsLoading ? (
                <p role="status" className="mt-3 text-[12px] text-ink-500">
                  {t("public.events.commentsLoading", "Loading comments…")}
                </p>
              ) : comments.length === 0 ? (
                <p className="mt-3 rounded-lg border border-dashed border-paper-line px-3 py-3 text-[12px] text-ink-500">
                  {t(
                    "public.events.noComments",
                    "No comments yet. Be the first to ask a question.",
                  )}
                </p>
              ) : (
                <ul
                  className="mt-3 max-h-64 space-y-3 overflow-y-auto pr-1"
                  aria-label={t(
                    "public.events.commentsListAria",
                    "Event comments",
                  )}
                >
                  {comments.map((comment) => {
                    const mine = Boolean(
                      user?.id &&
                        comment.author?.id &&
                        String(user.id) === String(comment.author.id),
                    );
                    return (
                      <li
                        key={comment.id}
                        className="rounded-xl border border-paper-line bg-paper-subtle px-3 py-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[12px] font-semibold text-ink-950">
                              {comment.author?.name ||
                                t("public.events.anonymous", "Attendee")}
                            </p>
                            <p className="font-mono text-[10px] text-ink-500">
                              {formatDate(comment.createdAt)}
                            </p>
                          </div>
                          {mine && (
                            <button
                              type="button"
                              onClick={() => removeComment(comment.id)}
                              disabled={deletingCommentId === comment.id}
                              aria-label={t(
                                "public.events.deleteComment",
                                "Delete your comment",
                              )}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-white hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:opacity-50"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          )}
                        </div>
                        <p className="mt-1 whitespace-pre-line break-words text-[12.5px] leading-relaxed text-ink-700">
                          {comment.body}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}

              {isAuthenticated ? (
                <form onSubmit={submitComment} className="mt-4">
                  <label
                    htmlFor="event-comment-input"
                    className="text-[11px] font-semibold text-ink-700"
                  >
                    {t("public.events.commentLabel", "Add a comment")}
                  </label>
                  <textarea
                    id="event-comment-input"
                    value={commentDraft}
                    onChange={(event) => setCommentDraft(event.target.value)}
                    maxLength={500}
                    rows={3}
                    required
                    placeholder={t(
                      "public.events.commentPlaceholder",
                      "Write a question or comment…",
                    )}
                    className="mt-1 w-full rounded-xl border border-paper-line bg-white px-3 py-2 text-[13px] text-ink-950 placeholder:text-ink-500 focus:border-ink-400 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                  />
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="font-mono text-[10.5px] text-ink-500">
                      {commentDraft.length}/500
                    </span>
                    <button
                      type="submit"
                      disabled={
                        postingComment || commentDraft.trim().length < 2
                      }
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-solid px-4 text-[13px] font-semibold text-white transition-colors hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      {postingComment
                        ? t("public.events.commentPosting", "Posting…")
                        : t("public.events.commentPost", "Post comment")}
                    </button>
                  </div>
                </form>
              ) : (
                <p className="mt-4 text-[12.5px] text-ink-600">
                  <Link
                    to={signinHref}
                    className="font-semibold text-ink-950 underline decoration-ink-300 underline-offset-2 hover:decoration-ink-900"
                  >
                    {t("public.events.signInToComment", "Sign in")}
                  </Link>{" "}
                  {t(
                    "public.events.signInCommentSuffix",
                    "to join the comments.",
                  )}
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setRegisterEvent(detail);
                  setDetail(null);
                }}
                disabled={detail.registrationOpen === false}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-solid px-4 text-sm font-semibold text-white transition-colors hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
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
      <dt className="text-ink-500 ">{label}</dt>
      <dd className="text-right font-semibold text-ink-950 ">{value || "—"}</dd>
    </div>
  );
}
