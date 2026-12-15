import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MessageCircle, Send, Trash2 } from "lucide-react";
import {
  addEventComment,
  deleteEventComment,
  getEventComments,
} from "../../api/providerPortalApi";
import { useAuth } from "../../contexts/AuthContext";
import { useT } from "../../i18n";
import { errorText, formatDateTime } from "../updatedDashboard/ui";

const PAGE_SIZE = 20;

export default function EventComments({
  eventId,
  canModerate = false,
  onCountChange,
}) {
  const t = useT();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const [comments, setComments] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [confirmId, setConfirmId] = useState("");

  const loadPage = useCallback(
    async (targetPage, { append = false } = {}) => {
      if (!eventId) return;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");
      try {
        const response = await getEventComments(eventId, {
          page: targetPage,
          limit: PAGE_SIZE,
        });
        const rows = Array.isArray(response)
          ? response
          : response?.data || [];
        const nextMeta = response?.meta || {
          page: targetPage,
          totalPages: 1,
          total: rows.length,
        };
        setComments((current) => (append ? [...current, ...rows] : rows));
        setMeta(nextMeta);
        setPage(nextMeta.page || targetPage);
        onCountChange?.(nextMeta.total ?? rows.length);
      } catch (err) {
        setError(errorText(err, t));
        if (!append) setComments([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [eventId, onCountChange, t],
  );

  useEffect(() => {
    setComments([]);
    setMeta({ page: 1, totalPages: 1, total: 0 });
    setPage(1);
    setDraft("");
    setError("");
    setConfirmId("");
    if (eventId) loadPage(1);
  }, [eventId, loadPage]);

  const submit = async (event) => {
    event.preventDefault();
    const body = draft.trim();
    if (!eventId || !body || posting) return;
    setPosting(true);
    setError("");
    try {
      const created = await addEventComment(eventId, { commentBody: body });
      const comment = created?.data || created;
      setComments((current) => [...current, comment]);
      setDraft("");
      const nextTotal = (meta.total || comments.length) + 1;
      setMeta((current) => ({ ...current, total: nextTotal }));
      onCountChange?.(nextTotal);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setPosting(false);
    }
  };

  const removeComment = async (commentId) => {
    if (!eventId || !commentId) return;
    setDeletingId(commentId);
    setError("");
    try {
      await deleteEventComment(eventId, commentId);
      setComments((current) =>
        current.filter((comment) => comment.id !== commentId),
      );
      setConfirmId("");
      const nextTotal = Math.max((meta.total || comments.length) - 1, 0);
      setMeta((current) => ({ ...current, total: nextTotal }));
      onCountChange?.(nextTotal);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setDeletingId("");
    }
  };

  const signinHref = `/signin?next=${encodeURIComponent(
    `${location.pathname}${location.search}`,
  )}`;
  const hasMore = (meta.page || page) < (meta.totalPages || 1);

  return (
    <section aria-label={t("public.events.commentsTitle", "Comments")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-950">
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {t("public.events.commentsTitle", "Comments")}
          {meta.total > 0 && (
            <span className="font-mono text-[11px] font-normal text-ink-500">
              {meta.total}
            </span>
          )}
        </h2>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-500">
          {t("public.events.commentsOnly", "Comments only")}
        </span>
      </div>
      <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
        {t(
          "public.events.commentsHint",
          "Ask a question or share notes with other attendees. This is not a live chat.",
        )}
      </p>
      <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
        {t(
          "public.events.commentsMasking",
          "Contact details and links are hidden automatically.",
        )}
      </p>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700"
        >
          {error}
        </p>
      )}

      {loading ? (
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
        <>
          <ul
            className="mt-3 max-h-80 space-y-3 overflow-y-auto pr-1"
            aria-label={t("public.events.commentsListAria", "Event comments")}
          >
            {comments.map((comment) => {
              const mine = Boolean(
                user?.id &&
                  comment.author?.id &&
                  String(user.id) === String(comment.author.id),
              );
              const canDelete = mine || canModerate;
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
                        {formatDateTime(comment.createdAt)}
                      </p>
                    </div>
                    {canDelete &&
                      (confirmId === comment.id ? (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => removeComment(comment.id)}
                            disabled={deletingId === comment.id}
                            className="inline-flex min-h-9 items-center rounded-lg bg-red-600 px-3 text-[12px] font-semibold text-white hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:opacity-50"
                          >
                            {deletingId === comment.id
                              ? t("public.events.deletingComment", "Deleting…")
                              : t("public.events.confirmDeleteComment", "Delete")}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmId("")}
                            disabled={deletingId === comment.id}
                            className="inline-flex min-h-9 items-center rounded-lg border border-paper-line bg-white px-3 text-[12px] text-ink-700 hover:border-ink-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                          >
                            {t("common.cancel", "Cancel")}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmId(comment.id)}
                          aria-label={
                            mine
                              ? t(
                                  "public.events.deleteComment",
                                  "Delete your comment",
                                )
                              : t(
                                  "public.events.moderateDeleteComment",
                                  "Delete comment",
                                )
                          }
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-white hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ))}
                  </div>
                  <p className="mt-1 whitespace-pre-line break-words text-[13px] leading-relaxed text-ink-700">
                    {comment.body}
                  </p>
                </li>
              );
            })}
          </ul>
          {hasMore && (
            <button
              type="button"
              onClick={() => loadPage((meta.page || page) + 1, { append: true })}
              disabled={loadingMore}
              className="mt-3 inline-flex min-h-11 items-center rounded-full border border-paper-line bg-white px-4 text-[13px] font-medium text-ink-700 hover:border-ink-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:opacity-50"
            >
              {loadingMore
                ? t("public.events.commentsLoading", "Loading comments…")
                : t("public.events.loadMoreComments", "Load more comments")}
            </button>
          )}
        </>
      )}

      {isAuthenticated ? (
        <form onSubmit={submit} className="mt-4">
          <label
            htmlFor={`event-comment-input-${eventId}`}
            className="text-[12px] font-semibold text-ink-700"
          >
            {t("public.events.commentLabel", "Add a comment")}
          </label>
          <textarea
            id={`event-comment-input-${eventId}`}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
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
            <span className="font-mono text-[11px] text-ink-500">
              {draft.length}/500
            </span>
            <button
              type="submit"
              disabled={posting || draft.trim().length < 2}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-solid px-4 text-[13px] font-semibold text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {posting
                ? t("public.events.commentPosting", "Posting…")
                : t("public.events.commentPost", "Post comment")}
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-4 text-[13px] text-ink-600">
          <Link
            to={signinHref}
            className="font-semibold text-ink-950 underline decoration-ink-300 underline-offset-2 hover:decoration-ink-900"
          >
            {t("public.events.signInToComment", "Sign in")}
          </Link>{" "}
          {t("public.events.signInCommentSuffix", "to join the comments.")}
        </p>
      )}
    </section>
  );
}
