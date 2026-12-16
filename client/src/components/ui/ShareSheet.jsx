import React, { useEffect, useId, useRef, useState } from "react";
import {
  X,
  Copy,
  Check,
  AlertCircle,
  Share2,
  MessageCircle,
  Mail,
  Facebook,
  Linkedin,
} from "lucide-react";
import { useT } from "../../i18n";
import ModalPortal from "./ModalPortal";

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

const ShareSheet = ({
  isOpen,
  onClose,
  url = "",
  title = "",
  description = "",
  image = "",
}) => {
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

  const summary = String(description || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
  const shortSentence = summary
    ? `${summary}${summary.length >= 140 ? "…" : ""}`
    : t(
        "public.share.shortSentence",
        "Verified support for visas, housing and everyday life in Germany.",
      );
  const shareText = title
    ? `${title} — ${shortSentence} #GermanyAssist`
    : t("public.share.discover", "Discover this service on Germany Assist");
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(shareText);
  const encodedImage = encodeURIComponent(image || "");
  const canShareNatively =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const targets = [
    {
      name: "WhatsApp",
      href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      className: "text-emerald-600 bg-emerald-500/10",
      icon: <MessageCircle size={22} aria-hidden="true" />,
    },
    {
      name: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
      className: "text-ink-900 bg-ink-500/10",
      icon: <Facebook size={22} aria-hidden="true" />,
    },
    {
      name: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      className: "text-ink-900 bg-ink-500/10",
      icon: <Linkedin size={22} aria-hidden="true" />,
    },
    {
      name: "Telegram",
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      className: "text-ink-500 bg-ink-500/10",
      icon: <Share2 size={22} aria-hidden="true" />,
    },
    {
      name: "Pinterest",
      href: `https://pinterest.com/pin/create/button/?url=${encodedUrl}&media=${encodedImage}&description=${encodedText}`,
      className: "text-rose-600 bg-rose-500/10",
      icon: <Share2 size={22} aria-hidden="true" />,
    },
    {
      name: "X",
      href: `https://x.com/intent/post?url=${encodedUrl}&text=${encodedText}`,
      className: "text-ink-950 bg-ink-950/10 ",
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
      name: "Reddit",
      href: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedText}`,
      className: "text-orange-600 bg-orange-500/10",
      icon: <MessageCircle size={22} aria-hidden="true" />,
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
      if (image && typeof navigator.canShare === "function") {
        try {
          const response = await fetch(image);
          if (response.ok) {
            const blob = await response.blob();
            const extension = (blob.type.split("/")[1] || "jpg").split("+")[0];
            const file = new File([blob], `germany-assist.${extension}`, {
              type: blob.type || "image/jpeg",
            });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({
                title: shareText,
                text: shareText,
                url,
                files: [file],
              });
              return;
            }
          }
        } catch {
          // Cross-origin thumbnails can block the download; fall back to a
          // normal text/link share below.
        }
      }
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
    <ModalPortal>
      <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto overscroll-contain p-4">
      {/* Backdrop */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-white/40 backdrop-blur-md transition-opacity animate-in fade-in duration-300 motion-reduce:animate-none"
      />

      {/* Modal Window */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto overscroll-contain rounded-2xl bg-white shadow-2xl ring-1 ring-black/5 animate-in zoom-in-95 duration-200 motion-reduce:animate-none"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t("public.share.close", "Close share dialog")}
          className="absolute right-6 top-6 h-11 w-11 inline-flex items-center justify-center rounded-full hover:bg-light-100 transition-colors text-ink-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
        >
          <X size={20} aria-hidden="true" />
        </button>

        <div className="px-8 pt-10 pb-6">
          <h2
            id={titleId}
            className="text-2xl font-bold text-ink-950 mb-1 pr-8"
          >
            {title
              ? t("public.share.titleWith", "Share {title}", { title })
              : t("public.share.title", "Share this service")}
          </h2>
          <p className="text-sm text-ink-500 ">
            {t(
              "public.share.subtitle",
              "Invite others to discover this service on Germany Assist.",
            )}
          </p>
        </div>

        <div className="mx-8 mb-4 overflow-hidden rounded-2xl border border-paper-line bg-light-50 ">
          <div className="flex gap-3 p-3">
            <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-ink-200 ">
              {image ? (
                <img
                  src={image}
                  alt={
                    title || t("public.share.previewAlt", "Service thumbnail")
                  }
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-ink-500">
                  <Share2 size={20} aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="line-clamp-2 text-sm font-bold text-ink-950 ">
                {title ||
                  t("public.share.previewTitle", "A service on Germany Assist")}
              </p>
              <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-ink-500 ">
                {shortSentence}
              </p>
              <p className="mt-1 text-[12px] font-semibold uppercase tracking-wider text-ink-900">
                Germany Assist
              </p>
            </div>
          </div>
        </div>

        {canShareNatively && (
          <div className="px-8 pb-2">
            <button
              type="button"
              onClick={handleNativeShare}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-solid px-4 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:brightness-110 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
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
              target={
                app.name === "Messenger" || app.name === "Email"
                  ? undefined
                  : "_blank"
              }
              rel={
                app.name === "Messenger" || app.name === "Email"
                  ? undefined
                  : "noopener noreferrer"
              }
              aria-label={t("public.share.via", "Share via {app}", {
                app: app.nameKey ? t(app.nameKey) : app.name,
              })}
              className="flex flex-col items-center gap-2 group rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 "
            >
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-all group-hover:scale-110 active:scale-90 motion-reduce:transition-none motion-reduce:transform-none ${app.className}`}
              >
                {app.icon}
              </div>
              <span className="text-[12px] font-semibold uppercase tracking-wider text-ink-500 ">
                {app.nameKey ? t(app.nameKey) : app.name}
              </span>
            </a>
          ))}
        </div>

        {/* Copy Link Input Bar */}
        <div className="mt-4 bg-light-50 p-8 ">
          <label htmlFor="share-url" className="sr-only">
            {t("public.share.linkLabel", "Shareable link")}
          </label>
          <div className="flex items-center gap-2 rounded-2xl border border-paper-line bg-white p-1.5 transition-all focus-within:ring-2 focus-within:ring-brand-700/20 ">
            <input
              id="share-url"
              type="text"
              readOnly
              value={url}
              onFocus={(event) => event.target.select()}
              className="w-full bg-transparent px-3 text-sm text-ink-600 outline-none "
            />
            <button
              type="button"
              onClick={handleCopy}
              disabled={!url}
              className={`min-h-11 min-w-[88px] flex items-center justify-center gap-1 rounded-xl px-4 py-2 text-sm font-bold text-white transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 ${
                copyState === "copied"
                  ? "bg-emerald-500"
                  : "bg-solid-strong hover:bg-solid "
              }`}
            >
              {copyState === "copied" ? (
                <>
                  <Check size={14} aria-hidden="true" />{" "}
                  {t("public.share.copied", "Copied")}
                </>
              ) : (
                <>
                  <Copy size={14} aria-hidden="true" />{" "}
                  {t("public.share.copy", "Copy")}
                </>
              )}
            </button>
          </div>

          <p
            role="status"
            aria-live="polite"
            className={`mt-3 text-xs font-semibold ${
              copyState === "failed" ? "text-rose-600 " : "text-emerald-600 "
            }`}
          >
            {copyState === "copied" &&
              t("public.share.copiedNotice", "Link copied to clipboard.")}
            {shareError && (
              <span className="flex items-start gap-1">
                <AlertCircle
                  size={12}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                {shareError}
              </span>
            )}
          </p>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
};

export default ShareSheet;
