import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronRight,
  Download,
  Loader2,
  MessageSquare,
  Pin,
  Send,
  X,
} from "lucide-react";
import {
  createTimelineComment,
  getTimelinePostComments,
} from "../../api/serviceProviderApis";
import { useT } from "../../i18n";

const localeFor = () => {
  if (typeof document === "undefined") return "en-GB";
  const language = document.documentElement.lang;
  return language === "ar" ? "ar-DE" : language === "de" ? "de-DE" : "en-GB";
};

const formatWhen = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(localeFor(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const initials = (name = "") =>
  String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "?";

function PersonAvatar({ src, name, size = 38 }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink-900 font-semibold text-white"
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.32) }}
      aria-hidden="true"
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}

function PostBody({ post, t }) {
  const assets = Array.isArray(post.assets) ? post.assets : [];
  const images = assets.filter(
    (asset) => asset.mediaType === "image" && asset.url && !asset.thumb,
  );
  const files = assets.filter(
    (asset) => !(asset.mediaType === "image" && asset.url && !asset.thumb),
  );

  return (
    <div className="space-y-4">
      <p
        className="m-0 whitespace-pre-wrap break-words text-[15px] leading-[1.7] text-ink-800"
        dir="auto"
      >
        {post.description}
      </p>

      {images.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {images.map((asset, index) => (
            <a
              key={asset.key || asset.url || index}
              href={asset.url}
              target="_blank"
              rel="noreferrer"
              className="overflow-hidden rounded-xl border border-paper-line"
            >
              <img
                src={asset.url}
                alt={asset.name || t("service.timeline.attachment")}
                className="h-48 w-full object-cover"
              />
            </a>
          ))}
        </div>
      )}

      {files.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {files.map((asset, index) => (
            <a
              key={asset.key || asset.url || index}
              href={asset.url || "#"}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-xl border border-paper-line bg-paper-subtle p-3 no-underline transition-colors hover:border-ink-300"
            >
              <span className="rounded-lg bg-ink-900 p-2 text-white">
                <Download size={15} aria-hidden="true" />
              </span>
              <span className="truncate text-[12px] font-semibold text-ink-800">
                {asset.name || t("service.timeline.attachment")}
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function CommentThread({
  post,
  thread,
  replyTo,
  draft,
  sending,
  onDraftChange,
  onReply,
  onCancelReply,
  onSend,
  t,
}) {
  const comments = useMemo(() => thread?.items || [], [thread?.items]);
  const ordered = useMemo(
    () =>
      [...comments].sort(
        (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0),
      ),
    [comments],
  );
  const repliesByParent = useMemo(() => {
    const map = new Map();
    ordered.forEach((comment) => {
      if (!comment.parentId) return;
      if (!map.has(comment.parentId)) map.set(comment.parentId, []);
      map.get(comment.parentId).push(comment);
    });
    return map;
  }, [ordered]);
  const commentIds = useMemo(
    () => new Set(ordered.map((comment) => comment.id)),
    [ordered],
  );
  const roots = ordered.filter(
    (comment) => !comment.parentId || !commentIds.has(comment.parentId),
  );

  const nameFor = (comment) =>
    [comment.user?.firstName, comment.user?.lastName]
      .filter(Boolean)
      .join(" ") || t("home.roleClient");

  const renderComment = (comment, depth = 0) => (
    <div
      key={comment.id}
      style={{ marginLeft: depth ? "22px" : 0 }}
      className={depth ? "border-l border-paper-line pl-3" : ""}
    >
      <div className="flex items-start gap-2.5 py-2.5">
        <PersonAvatar name={nameFor(comment)} size={depth ? 26 : 30} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-semibold text-ink-950">
              {nameFor(comment)}
            </span>
            <span className="text-[10.5px] text-ink-500">
              {formatWhen(comment.createdAt)}
            </span>
          </div>
          <p
            className="m-0 mt-1 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-ink-700"
            dir="auto"
          >
            {comment.commentBody}
          </p>
          {depth === 0 && (
            <button
              type="button"
              onClick={() => onReply(post.id, comment)}
              className="mt-1 border-0 bg-transparent p-0 text-[10.5px] font-semibold text-ink-500 hover:text-ink-900"
            >
              {t("service.timeline.reply")}
            </button>
          )}
        </div>
      </div>
      {(repliesByParent.get(comment.id) || []).map((reply) =>
        renderComment(reply, depth + 1),
      )}
    </div>
  );

  if (thread?.loading) {
    return (
      <div className="flex items-center gap-2 py-4 text-[11.5px] text-ink-500">
        <Loader2 size={13} className="animate-spin" aria-hidden="true" />
        {t("service.timeline.loadingComments")}
      </div>
    );
  }

  if (thread?.error) {
    return (
      <p role="alert" className="m-0 py-3 text-[11.5px] text-rose-600">
        {thread.error}
      </p>
    );
  }

  return (
    <div className="border-t border-paper-line pt-1">
      {ordered.length === 0 ? (
        <p className="m-0 py-3 text-[12px] text-ink-500">
          {t("service.timeline.noComments")}
        </p>
      ) : (
        <div>{roots.map((comment) => renderComment(comment))}</div>
      )}

      {replyTo?.postId === post.id && (
        <div className="mb-1 flex items-center gap-1.5 text-[11px] text-ink-500">
          <ChevronRight size={12} aria-hidden="true" />
          {t("service.timeline.replyingTo", {
            name:
              [replyTo.comment?.user?.firstName, replyTo.comment?.user?.lastName]
                .filter(Boolean)
                .join(" ") || t("home.roleClient"),
          })}
          <button
            type="button"
            onClick={onCancelReply}
            aria-label={t("service.timeline.cancelReply")}
            className="border-0 bg-transparent p-0 text-ink-500 hover:text-ink-900"
          >
            <X size={12} />
          </button>
        </div>
      )}

      <div className="mt-2 flex items-end gap-2">
        <textarea
          rows={1}
          maxLength={500}
          value={draft}
          placeholder={
            replyTo?.postId === post.id
              ? t("service.timeline.replyPlaceholder")
              : t("service.timeline.commentPlaceholder")
          }
          aria-label={t("service.timeline.commentPlaceholder")}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onSend(post.id);
            }
          }}
          className="min-h-10 flex-1 resize-none rounded-xl border border-paper-line bg-white px-3 py-2.5 text-[13px] text-ink-900 outline-none transition-colors placeholder:text-ink-400 focus:border-ink-900"
        />
        <button
          type="button"
          onClick={() => onSend(post.id)}
          disabled={!draft.trim() || sending}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-ink-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? (
            <Loader2 size={13} className="animate-spin" aria-hidden="true" />
          ) : (
            <Send size={13} aria-hidden="true" />
          )}
          {t("service.timeline.send")}
        </button>
      </div>
    </div>
  );
}

export default function TimelineView({
  posts = [],
  pinnedPosts = [],
  provider = null,
  isProviderView = false,
  onCommentAdded,
  loadMore,
  hasMore = false,
  isFetching = false,
}) {
  const t = useT();
  const [openPostId, setOpenPostId] = useState(null);
  const [threads, setThreads] = useState({});
  const [drafts, setDrafts] = useState({});
  const [replyTo, setReplyTo] = useState(null);
  const [sendingFor, setSendingFor] = useState(null);
  const observerTarget = useRef(null);

  const feed = useMemo(() => {
    const seen = new Set();
    return [...pinnedPosts, ...posts]
      .filter((post) => {
        if (!post?.id || seen.has(post.id)) return false;
        seen.add(post.id);
        return true;
      })
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [posts, pinnedPosts]);

  useEffect(() => {
    if (!observerTarget.current || !hasMore || !loadMore || isFetching) {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore();
      },
      { threshold: 0.1 },
    );
    observer.observe(observerTarget.current);
    return () => observer.disconnect();
  }, [hasMore, isFetching, loadMore]);

  const toggleThread = useCallback(
    async (post) => {
      if (openPostId === post.id) {
        setOpenPostId(null);
        return;
      }
      setOpenPostId(post.id);
      setReplyTo(null);
      if (threads[post.id]?.items) return;
      setThreads((current) => ({
        ...current,
        [post.id]: { loading: true, items: [], error: "" },
      }));
      try {
        const data = await getTimelinePostComments(post.id);
        setThreads((current) => ({
          ...current,
          [post.id]: { loading: false, items: Array.isArray(data) ? data : [] },
        }));
      } catch (error) {
        setThreads((current) => ({
          ...current,
          [post.id]: {
            loading: false,
            items: [],
            error: error?.response?.data?.message || error?.message || "",
          },
        }));
      }
    },
    [openPostId, threads],
  );

  const sendComment = useCallback(
    async (postId) => {
      const text = (drafts[postId] || "").trim();
      if (!text || sendingFor) return;
      setSendingFor(postId);
      try {
        const payload = { postId, commentBody: text };
        if (replyTo?.postId === postId && replyTo.comment?.id) {
          payload.commentId = replyTo.comment.id;
        }
        const created = await createTimelineComment(payload);
        setThreads((current) => ({
          ...current,
          [postId]: {
            loading: false,
            items: [...(current[postId]?.items || []), created],
            error: "",
          },
        }));
        setDrafts((current) => ({ ...current, [postId]: "" }));
        setReplyTo(null);
        onCommentAdded?.(postId, 1);
      } catch (error) {
        setThreads((current) => ({
          ...current,
          [postId]: {
            ...(current[postId] || { items: [] }),
            error: error?.response?.data?.message || error?.message || "",
          },
        }));
      } finally {
        setSendingFor(null);
      }
    },
    [drafts, onCommentAdded, replyTo, sendingFor],
  );

  if (feed.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-paper-line bg-white px-6 py-14 text-center">
        <MessageSquare
          size={26}
          className="mx-auto mb-3 text-ink-400"
          aria-hidden="true"
        />
        <p className="m-0 text-[13px] font-semibold text-ink-800">
          {t("service.timeline.emptyFeed")}
        </p>
        <p className="mx-auto mt-1 max-w-sm text-[11.5px] text-ink-500">
          {t("service.timeline.emptyFeedHint")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feed.map((post) => {
        const thread = threads[post.id] || {};
        const isOpen = openPostId === post.id;
        const name = provider?.name || t("service.timeline.providerBadge");
        return (
          <article
            key={post.id}
            className="overflow-hidden rounded-2xl border border-paper-line border-l-[3px] border-l-ink-900 bg-white shadow-[0_1px_2px_rgba(10,10,10,0.04)]"
          >
            <header className="flex flex-wrap items-start justify-between gap-2 bg-paper-subtle px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <PersonAvatar src={provider?.image} name={name} size={38} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[12.5px] font-semibold text-ink-950">
                      {isProviderView ? t("service.timeline.you") : name}
                    </span>
                    <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] text-white">
                      {t("service.timeline.providerBadge")}
                    </span>
                    {post.isPinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] text-amber-700">
                        <Pin size={9} aria-hidden="true" />
                        {t("service.timeline.pinned")}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-ink-500">
                    {formatWhen(post.createdAt)}
                  </div>
                </div>
              </div>
            </header>

            <div className="px-4 pb-3 pt-4 sm:px-5">
              <PostBody post={post} t={t} />
            </div>

            <footer className="flex flex-wrap items-center gap-2 border-t border-paper-line px-4 py-2.5 sm:px-5">
              <button
                type="button"
                onClick={() => toggleThread(post)}
                aria-expanded={isOpen}
                className="inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-[11.5px] font-semibold text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-950"
              >
                <MessageSquare size={13} aria-hidden="true" />
                {Number(post.commentsCount) === 1
                  ? t("service.timeline.commentOne", { count: 1 })
                  : t("service.timeline.commentMany", {
                      count: Number(post.commentsCount) || 0,
                    })}
              </button>
            </footer>

            {isOpen && (
              <div className="px-4 pb-3 sm:px-5">
                <CommentThread
                  post={post}
                  thread={thread}
                  replyTo={replyTo}
                  draft={drafts[post.id] || ""}
                  sending={sendingFor === post.id}
                  onDraftChange={(value) =>
                    setDrafts((current) => ({ ...current, [post.id]: value }))
                  }
                  onReply={(postId, comment) =>
                    setReplyTo({ postId, comment })
                  }
                  onCancelReply={() => setReplyTo(null)}
                  onSend={sendComment}
                  t={t}
                />
              </div>
            )}
          </article>
        );
      })}

      <div ref={observerTarget} className="flex justify-center py-4">
        {isFetching && (
          <Loader2
            size={18}
            className="animate-spin text-ink-500"
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );
}
