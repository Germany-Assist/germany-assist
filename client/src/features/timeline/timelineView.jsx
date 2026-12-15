import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ChevronRight,
  Download,
  Loader2,
  MessageSquare,
  Paperclip,
  Pin,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  createTimelineComment,
  deleteTimelineComment,
  getTimelinePostComments,
  setTimelineCommentPinned,
  setTimelinePostPinned,
} from "../../api/serviceProviderApis";
import ModalPortal from "../../components/ui/ModalPortal";
import { useDialogA11y } from "../../components/ui/useDialogA11y";
import { useT } from "../../i18n";
import {
  TIMELINE_ATTACHMENT_ACCEPT,
  addTimelineFiles,
  timelineAttachmentErrorText,
  validateTimelineFiles,
} from "./attachmentRules";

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

const mediaKind = (asset) => {
  if (asset?.mediaType === "video") return "video";
  if (asset?.mediaType === "image" && asset?.url && !asset?.thumb) return "image";
  return "file";
};

const buildFormData = (fields, files) => {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      form.append(key, value);
    }
  });
  files.forEach((file) => form.append("attachments", file));
  return form;
};

const sortNewestFirst = (items = []) =>
  [...items].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
  );

function PersonAvatar({ src, name, size = 38 }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-solid font-semibold text-white"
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

function MediaGrid({ assets = [], t, compact = false }) {
  const images = assets.filter((asset) => mediaKind(asset) === "image");
  const videos = assets.filter((asset) => mediaKind(asset) === "video");
  const files = assets.filter((asset) => mediaKind(asset) === "file");

  if (!images.length && !videos.length && !files.length) return null;

  return (
    <div className="space-y-2">
      {images.length > 0 && (
        <div
          className={`grid gap-2 ${
            compact ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2"
          }`}
        >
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
                className={`w-full object-cover ${
                  compact ? "h-28" : "h-48"
                }`}
              />
            </a>
          ))}
        </div>
      )}

      {videos.length > 0 && (
        <div className="grid grid-cols-1 gap-2">
          {videos.map((asset, index) => (
            <video
              key={asset.key || asset.url || index}
              src={asset.url}
              controls
              preload="metadata"
              className="w-full rounded-xl border border-paper-line bg-black"
            />
          ))}
        </div>
      )}

      {files.length > 0 && (
        <div
          className={`grid gap-2 ${
            compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
          }`}
        >
          {files.map((asset, index) => (
            <a
              key={asset.key || asset.url || index}
              href={asset.url || "#"}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-xl border border-paper-line bg-paper-subtle p-3 no-underline transition-colors hover:border-ink-300"
            >
              <span className="rounded-lg bg-solid p-2 text-white">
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

function PostBody({ post, t }) {
  const assets = Array.isArray(post.assets) ? post.assets : [];

  return (
    <div className="space-y-4">
      <p
        className="m-0 whitespace-pre-wrap break-words text-[15px] leading-[1.7] text-ink-800"
        dir="auto"
      >
        {post.description}
      </p>
      <MediaGrid assets={assets} t={t} />
    </div>
  );
}

function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  busy,
  onCancel,
  onConfirm,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  useDialogA11y(open, onCancel, dialogRef);

  if (!open) return null;

  return (
    <ModalPortal>
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto overscroll-contain bg-ink-950/45 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-paper-line bg-white p-5 shadow-[0_24px_60px_rgba(10,15,30,0.22)] outline-none"
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <Trash2 size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id={titleId}
              className="m-0 text-[15px] font-semibold text-ink-950"
            >
              {title}
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-600">
              {description}
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="inline-flex min-h-9 items-center rounded-xl border border-paper-line px-3.5 text-[12px] font-semibold text-ink-700 hover:bg-paper-subtle disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-[12px] font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {busy && <Loader2 size={13} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}

function AttachmentPicker({ files, onChange, t, compact = false }) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");
  const label = compact
    ? t("service.timeline.attach")
    : t("service.timeline.attachMedia");

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={TIMELINE_ATTACHMENT_ACCEPT}
          className="sr-only"
          aria-label={label}
          onChange={(event) => {
            const picked = Array.from(event.target.files || []);
            if (picked.length) {
              const { files: next, error: nextError } = addTimelineFiles(
                files,
                picked,
                "comment",
              );
              onChange(next);
              setError(
                nextError ? timelineAttachmentErrorText(t, nextError) : "",
              );
            }
            event.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-paper-line px-2.5 text-[11px] font-semibold text-ink-600 hover:bg-paper-subtle"
        >
          <Paperclip size={12} aria-hidden="true" />
          {label}
        </button>
        {files.map((file, index) => (
          <span
            key={`${file.name}-${index}`}
            className="inline-flex max-w-[220px] items-center gap-1.5 rounded-full bg-paper-subtle px-2.5 py-1 text-[10.5px] text-ink-600"
          >
            <span className="truncate">{file.name}</span>
            <button
              type="button"
              aria-label={t("service.timeline.removeAttachment")}
              onClick={() => {
                onChange(files.filter((_, i) => i !== index));
                setError("");
              }}
              className="shrink-0 text-ink-500 hover:text-ink-900"
            >
              <X size={11} />
            </button>
          </span>
        ))}
      </div>
      {error && (
        <p role="alert" className="m-0 text-[11px] text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}

function CommentThread({
  post,
  thread,
  replyTo,
  draft,
  files,
  sending,
  isProviderView,
  pinBusyId,
  onDraftChange,
  onFilesChange,
  onReply,
  onCancelReply,
  onSend,
  onDelete,
  onTogglePin,
  t,
}) {
  const comments = useMemo(() => thread?.items || [], [thread?.items]);
  const ordered = useMemo(
    () =>
      [...comments].sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
          return a.isPinned ? -1 : 1;
        }
        return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      }),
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
            {comment.isPinned && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] text-amber-700">
                <Pin size={9} aria-hidden="true" />
                {t("service.timeline.pinned")}
              </span>
            )}
          </div>
          <p
            className="m-0 mt-1 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-ink-700"
            dir="auto"
          >
            {comment.commentBody}
          </p>
          <MediaGrid assets={comment.assets || []} t={t} compact />
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onReply(post.id, comment)}
              className="border-0 bg-transparent p-0 text-[10.5px] font-semibold text-ink-500 hover:text-ink-900"
            >
              {t("service.timeline.reply")}
            </button>
            {isProviderView && (
              <button
                type="button"
                disabled={pinBusyId === comment.id}
                onClick={() => onTogglePin(post.id, comment)}
                className="inline-flex items-center gap-1 border-0 bg-transparent p-0 text-[10.5px] font-semibold text-ink-500 hover:text-ink-900 disabled:opacity-50"
              >
                {pinBusyId === comment.id ? (
                  <Loader2 size={10} className="animate-spin" />
                ) : (
                  <Pin size={10} aria-hidden="true" />
                )}
                {comment.isPinned
                  ? t("service.timeline.unpinComment")
                  : t("service.timeline.pinComment")}
              </button>
            )}
            {isProviderView && comment.user?.role === "client" && (
              <button
                type="button"
                onClick={() => onDelete(post.id, comment)}
                className="inline-flex items-center gap-1 border-0 bg-transparent p-0 text-[10.5px] font-semibold text-rose-600 hover:text-rose-700"
              >
                <Trash2 size={10} aria-hidden="true" />
                {t("service.timeline.deleteComment")}
              </button>
            )}
          </div>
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
          className="min-h-10 flex-1 resize-none rounded-xl border border-paper-line bg-white px-3 py-2.5 text-[13px] text-ink-900 outline-none transition-colors placeholder:text-ink-400 focus:border-brand-700"
        />
        <button
          type="button"
          onClick={() => onSend(post.id)}
          disabled={!draft.trim() || sending}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-solid px-3.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-solid-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? (
            <Loader2 size={13} className="animate-spin" aria-hidden="true" />
          ) : (
            <Send size={13} aria-hidden="true" />
          )}
          {t("service.timeline.send")}
        </button>
      </div>
      <div className="mt-1.5">
        <AttachmentPicker
          files={files}
          onChange={onFilesChange}
          t={t}
          compact
        />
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
  onPostPinChanged,
  loadMore,
  hasMore = false,
  isFetching = false,
}) {
  const t = useT();
  const [openPostId, setOpenPostId] = useState(null);
  const [threads, setThreads] = useState({});
  const [drafts, setDrafts] = useState({});
  const [commentFiles, setCommentFiles] = useState({});
  const [replyTo, setReplyTo] = useState(null);
  const [sendingFor, setSendingFor] = useState(null);
  const [pinBusyId, setPinBusyId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const observerTarget = useRef(null);

  const feed = useMemo(() => {
    const seen = new Set();
    const pinned = sortNewestFirst(pinnedPosts).filter((post) => {
      if (!post?.id || seen.has(post.id)) return false;
      seen.add(post.id);
      return true;
    });
    const regular = sortNewestFirst(posts).filter((post) => {
      if (!post?.id || seen.has(post.id)) return false;
      seen.add(post.id);
      return true;
    });
    return [...pinned, ...regular];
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
      const files = commentFiles[postId] || [];
      if (!text || sendingFor) return;
      const attachmentProblem = validateTimelineFiles(files, "comment");
      if (attachmentProblem) {
        setActionError(timelineAttachmentErrorText(t, attachmentProblem));
        return;
      }
      setSendingFor(postId);
      setActionError("");
      try {
        const payload = { postId, commentBody: text };
        if (replyTo?.postId === postId && replyTo.comment?.id) {
          payload.commentId = replyTo.comment.id;
        }
        const created = await createTimelineComment(
          files.length ? buildFormData(payload, files) : payload,
        );
        setThreads((current) => ({
          ...current,
          [postId]: {
            loading: false,
            items: [...(current[postId]?.items || []), created],
            error: "",
          },
        }));
        setDrafts((current) => ({ ...current, [postId]: "" }));
        setCommentFiles((current) => ({ ...current, [postId]: [] }));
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
    [commentFiles, drafts, onCommentAdded, replyTo, sendingFor, t],
  );

  const togglePostPin = useCallback(
    async (post) => {
      if (pinBusyId) return;
      setPinBusyId(post.id);
      setActionError("");
      try {
        const isPinned = !post.isPinned;
        await setTimelinePostPinned(post.id, isPinned);
        onPostPinChanged?.(post.id, isPinned);
      } catch (error) {
        setActionError(error?.response?.data?.message || error?.message || "");
      } finally {
        setPinBusyId(null);
      }
    },
    [onPostPinChanged, pinBusyId],
  );

  const toggleCommentPin = useCallback(
    async (postId, comment) => {
      if (pinBusyId) return;
      setPinBusyId(comment.id);
      setActionError("");
      try {
        const isPinned = !comment.isPinned;
        await setTimelineCommentPinned(comment.id, isPinned);
        setThreads((current) => ({
          ...current,
          [postId]: {
            ...(current[postId] || { items: [] }),
            items: (current[postId]?.items || []).map((item) =>
              item.id === comment.id ? { ...item, isPinned } : item,
            ),
          },
        }));
      } catch (error) {
        setActionError(error?.response?.data?.message || error?.message || "");
      } finally {
        setPinBusyId(null);
      }
    },
    [pinBusyId],
  );

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget || deleting) return;
    const { postId, comment } = deleteTarget;
    setDeleting(true);
    setActionError("");
    try {
      await deleteTimelineComment(comment.id);
      const currentItems = threads[postId]?.items || [];
      const removedIds = new Set([comment.id]);
      let grew = true;
      while (grew) {
        grew = false;
        currentItems.forEach((item) => {
          if (
            item.parentId &&
            removedIds.has(item.parentId) &&
            !removedIds.has(item.id)
          ) {
            removedIds.add(item.id);
            grew = true;
          }
        });
      }
      setThreads((current) => ({
        ...current,
        [postId]: {
          ...(current[postId] || { items: [] }),
          items: (current[postId]?.items || []).filter(
            (item) => !removedIds.has(item.id),
          ),
        },
      }));
      setReplyTo((current) =>
        current?.postId === postId && removedIds.has(current.comment?.id)
          ? null
          : current,
      );
      onCommentAdded?.(postId, -removedIds.size);
      setDeleteTarget(null);
    } catch (error) {
      setActionError(error?.response?.data?.message || error?.message || "");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, deleting, onCommentAdded, threads]);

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
      {actionError && (
        <p
          role="alert"
          className="m-0 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] text-rose-700"
        >
          {actionError}
        </p>
      )}

      {feed.map((post, index) => {
        const thread = threads[post.id] || {};
        const isOpen = openPostId === post.id;
        const name = provider?.name || t("service.timeline.providerBadge");
        const previous = index > 0 ? feed[index - 1] : null;
        const showPinnedLabel = index === 0 && post.isPinned;
        const showLatestLabel = previous?.isPinned && !post.isPinned;
        return (
          <React.Fragment key={post.id}>
            {showPinnedLabel && (
              <p className="m-0 px-1 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">
                {t("service.timeline.pinnedItems")}
              </p>
            )}
            {showLatestLabel && (
              <p className="m-0 px-1 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">
                {t("service.timeline.latestUpdates")}
              </p>
            )}
            <article className="overflow-hidden rounded-2xl border border-paper-line border-l-[3px] border-l-ink-900 bg-white shadow-[0_1px_2px_rgb(var(--ink-900)_/_0.04)]">
              <header className="flex flex-wrap items-start justify-between gap-2 bg-paper-subtle px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <PersonAvatar src={provider?.image} name={name} size={38} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[12.5px] font-semibold text-ink-950">
                        {isProviderView ? t("service.timeline.you") : name}
                      </span>
                      <span className="rounded-full bg-solid px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] text-white">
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
                {isProviderView && (
                  <button
                    type="button"
                    disabled={pinBusyId === post.id}
                    onClick={() => togglePostPin(post)}
                    aria-label={
                      post.isPinned
                        ? t("service.timeline.unpinPost")
                        : t("service.timeline.pinPost")
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-colors disabled:opacity-50 ${
                      post.isPinned
                        ? "bg-amber-500/15 text-amber-700 hover:bg-amber-500/25"
                        : "text-ink-500 hover:bg-ink-100 hover:text-ink-950"
                    }`}
                  >
                    {pinBusyId === post.id ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Pin size={12} aria-hidden="true" />
                    )}
                    {post.isPinned
                      ? t("service.timeline.unpinPost")
                      : t("service.timeline.pinPost")}
                  </button>
                )}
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
                    files={commentFiles[post.id] || []}
                    sending={sendingFor === post.id}
                    isProviderView={isProviderView}
                    pinBusyId={pinBusyId}
                    onDraftChange={(value) =>
                      setDrafts((current) => ({ ...current, [post.id]: value }))
                    }
                    onFilesChange={(next) =>
                      setCommentFiles((current) => ({
                        ...current,
                        [post.id]: next,
                      }))
                    }
                    onReply={(postId, comment) =>
                      setReplyTo({ postId, comment })
                    }
                    onCancelReply={() => setReplyTo(null)}
                    onSend={sendComment}
                    onDelete={(postId, comment) =>
                      setDeleteTarget({ postId, comment })
                    }
                    onTogglePin={toggleCommentPin}
                    t={t}
                  />
                </div>
              )}
            </article>
          </React.Fragment>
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t("service.timeline.deleteCommentTitle")}
        description={t("service.timeline.deleteCommentBody", {
          name: deleteTarget
            ? [deleteTarget.comment?.user?.firstName, deleteTarget.comment?.user?.lastName]
                .filter(Boolean)
                .join(" ") || t("home.roleClient")
            : "",
        })}
        confirmLabel={t("service.timeline.deleteCommentConfirm")}
        cancelLabel={t("service.timeline.deleteCommentCancel")}
        busy={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
