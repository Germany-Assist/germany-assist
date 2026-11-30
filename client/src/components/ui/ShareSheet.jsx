import React, { useEffect, useId, useRef, useState } from "react";
import {
  X,
  Copy,
  Check,
  AlertCircle,
  Share2,
  MessageCircle,
  Mail,
} from "lucide-react";
import { useT } from "../../i18n";

const X_ICON_PATH = "M4 4l11.7 16H16l-11.7-16z M4 20l6.7-9.1M13.3 9l6.7-9";

function useDialogFocus(isOpen, onClose) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;
    const previouslyFocused = document.activeElement;
    const panel = panelRef.current;

    const getFocusable = () =>
      panel
        ? Array.from(
            panel.querySelectorAll(
              'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => el.offsetParent !== null)
        : [];

    getFocusable()[0]?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const firstEl = focusable[0];
      const lastEl = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === firstEl) {
        event.preventDefault();
        lastEl.focus();
      } else if (!event.shiftKey && document.activeElement === lastEl) {
        event.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  return panelRef;
}

const ShareSheet = ({ isOpen, onClose, url = "", title = "" }) => {
  const t = useT();
  const [copyState, setCopyState] = useState("idle");
  const [shareError, setShareError] = useState(null);
  const titleId = useId();
  const panelRef = useDialogFocus(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) {
      setCopyState("idle");
      setShareError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const shareText = title
    ? `${title} · Germany Assist`
    : t("public.share.discover", "Discover this service on Germany Assist");
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(shareText);
  const canShareNatively =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const targets = [
    {
      name: "WhatsApp",
      href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      className: "text-emerald-500 bg-emerald-500/10",
      icon: <MessageCircle size={22} aria-hidden="true" />,
    },
    {
      name: "Messenger",
      href: `fb-messenger://share/?link=${encodedUrl}`,
      className: "text-blue-500 bg-blue-500/10",
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
        </svg>
      ),
    },
    {
      name: "X",
      href: `https://x.com/intent/post?url=${encodedUrl}&text=${encodedText}`,
      className: "text-slate-900 dark:text-white bg-slate-900/10 dark:bg-white/10",
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={X_ICON_PATH} />
        </svg>
      ),
    },
    {
      name: "Email",
      nameKey: "public.share.emailApp",
      href: `mailto:?subject=${encodeURIComponent(
        title || t("public.share.emailSubject", "A service on Germany Assist"),
      )}&body=${encodedText}%20${encodedUrl}`,
      className: "text-amber-500 bg-amber-500/10",
      icon: <Mail size={22} aria-hidden="true" />,
    },
  ];

  const handleNativeShare = async () => {
    setShareError(null);
    try {
      await navigator.share({ title: shareText, text: shareText, url });
    } catch (err) {
      if (err?.name !== "AbortError") {
        setShareError(
          t(
            "public.share.error",
            "Sharing was cancelled or is not available on this device.",
          ),
        );
      }
    }
  };

  const handleCopy = async () => {
    setShareError(null);
    if (!url) {
      setCopyState("failed");
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 2500);
    } catch {
      setCopyState("failed");
      setShareError(
        t(
          "public.share.copyError",
          "We could not copy the link. Please copy it manually.",
        ),
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-light-950/40 backdrop-blur-md dark:bg-black/60 transition-opacity animate-in fade-in duration-300 motion-reduce:animate-none"
      />

      {/* Modal Window */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 w-full max-w-sm overflow-hidden rounded-[2.5rem] bg-white shadow-2xl ring-1 ring-black/5 animate-in zoom-in-95 duration-200 dark:bg-dark-900 dark:ring-white/10 motion-reduce:animate-none"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t("public.share.close", "Close share dialog")}
          className="absolute right-6 top-6 h-11 w-11 inline-flex items-center justify-center rounded-full hover:bg-light-100 dark:hover:bg-dark-800 transition-colors text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <X size={20} aria-hidden="true" />
        </button>

        <div className="px-8 pt-10 pb-6">
          <h2
            id={titleId}
            className="text-2xl font-bold text-slate-900 dark:text-white mb-1 pr-8"
          >
            {title
              ? t("public.share.titleWith", "Share {title}", { title })
              : t("public.share.title", "Share this service")}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t(
              "public.share.subtitle",
              "Invite others to discover this service on Germany Assist.",
            )}
          </p>
        </div>

        {canShareNatively && (
          <div className="px-8 pb-2">
            <button
              type="button"
              onClick={handleNativeShare}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-xs font-black uppercase tracking-widest text-white hover:brightness-110 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <Share2 size={16} aria-hidden="true" />
              {t("public.share.native", "Share via device")}
            </button>
          </div>
        )}

        {/* Social Icons Grid */}
        <div className="grid grid-cols-4 gap-4 px-8 py-4">
          {targets.map((app) => (
            <a
              key={app.name}
              href={app.href}
              target={app.name === "Messenger" || app.name === "Email" ? undefined : "_blank"}
              rel={app.name === "Messenger" || app.name === "Email" ? undefined : "noopener noreferrer"}
              aria-label={t("public.share.via", "Share via {app}", {
                app: app.nameKey ? t(app.nameKey) : app.name,
              })}
              className="flex flex-col items-center gap-2 group rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 dark:focus-visible:ring-offset-dark-900"
            >
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-all group-hover:scale-110 active:scale-90 motion-reduce:transition-none motion-reduce:transform-none ${app.className}`}
              >
                {app.icon}
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {app.nameKey ? t(app.nameKey) : app.name}
              </span>
            </a>
          ))}
        </div>

        {/* Copy Link Input Bar */}
        <div className="mt-4 bg-light-50 p-8 dark:bg-dark-800/40">
          <label htmlFor="share-url" className="sr-only">
            {t("public.share.linkLabel", "Shareable link")}
          </label>
          <div className="flex items-center gap-2 rounded-2xl border border-light-200 bg-white p-1.5 transition-all focus-within:ring-2 focus-within:ring-accent/20 dark:border-white/5 dark:bg-dark-900">
            <input
              id="share-url"
              type="text"
              readOnly
              value={url}
              onFocus={(event) => event.target.select()}
              className="w-full bg-transparent px-3 text-sm text-slate-600 outline-none dark:text-slate-400"
            />
            <button
              type="button"
              onClick={handleCopy}
              disabled={!url}
              className={`min-w-[88px] flex items-center justify-center gap-1 rounded-xl px-4 py-2 text-sm font-bold text-white transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                copyState === "copied"
                  ? "bg-emerald-500"
                  : "bg-slate-900 hover:bg-accent dark:bg-white dark:text-black"
              }`}
            >
              {copyState === "copied" ? (
                <>
                  <Check size={14} aria-hidden="true" />{" "}
                  {t("public.share.copied", "Copied")}
                </>
              ) : (
                <>
                  <Copy size={14} aria-hidden="true" /> {t("public.share.copy", "Copy")}
                </>
              )}
            </button>
          </div>

          <p
            role="status"
            aria-live="polite"
            className={`mt-3 text-xs font-semibold ${
              copyState === "failed"
                ? "text-rose-600 dark:text-rose-400"
                : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {copyState === "copied" &&
              t("public.share.copiedNotice", "Link copied to clipboard.")}
            {shareError && (
              <span className="flex items-start gap-1">
                <AlertCircle size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                {shareError}
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ShareSheet;
