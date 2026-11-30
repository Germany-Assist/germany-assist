import {
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  X,
  Info,
  MessageSquare,
  Shield,
} from "lucide-react";
import React, { useEffect, useId, useRef, useState } from "react";
import { useT } from "../../i18n";

const STYLES = {
  success: {
    icon: <CheckCircle2 size={48} className="animate-bounce motion-reduce:animate-none" />,
    bgIcon: "bg-emerald-500/10 text-emerald-500",
    titleKey: "public.status.success",
    titleFallback: "Success!",
  },
  error: {
    icon: <AlertCircle size={48} className="animate-pulse motion-reduce:animate-none" />,
    bgIcon: "bg-rose-500/10 text-rose-500",
    titleKey: "public.status.error",
    titleFallback: "System Error",
  },
  warning: {
    icon: <AlertCircle size={48} />,
    bgIcon: "bg-amber-500/10 text-amber-500",
    titleKey: "public.status.warning",
    titleFallback: "Wait a moment",
  },
  info: {
    icon: <Info size={48} />,
    bgIcon: "bg-cyan-500/10 text-cyan-500",
    titleKey: "public.status.info",
    titleFallback: "Information",
  },
  operation: {
    icon: <Shield size={48} className="animate-pulse motion-reduce:animate-none" />,
    bgIcon: "bg-red-500/10 text-red-600",
    titleKey: "public.status.operation",
    titleFallback: "Confirm Operation",
  },
  input: {
    icon: <MessageSquare size={48} />,
    bgIcon: "bg-blue-500/10 text-blue-500",
    titleKey: "public.status.input",
    titleFallback: "Action Required",
  },
};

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
              'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => el.offsetParent !== null)
        : [];

    const initialFocus =
      panel?.querySelector("textarea") || getFocusable()[0];
    initialFocus?.focus();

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

/**
 * @param {boolean} isOpen Whether the modal is open.
 * @param {function} onClose Function to close the modal.
 * @param {function} onConfirm Function to call when confirming.
 * @param {string} type The type of the status modal.
 * @param {string} title Custom title for the modal (optional).
 * @param {string} message The message to display.
 * @param {string} buttonText The text of the main button.
 * @param {string} secondaryButtonText The text of the secondary button.
 * @param {number} autoCloseMs Time to auto-close.
 * @param {boolean} showInput Whether to show textarea.
 * @param {string} inputPlaceholder Placeholder for textarea.
 */
function StatusModal({
  isOpen,
  onClose,
  onConfirm,
  type = "success",
  title,
  message = "",
  buttonText,
  secondaryButtonText,
  autoCloseMs = 0,
  showInput = false,
  inputPlaceholder,
}) {
  const t = useT();
  const [inputValue, setInputValue] = useState("");
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useDialogFocus(isOpen, onClose);
  const resolvedButtonText = buttonText ?? t("public.status.continue", "Continue");
  const resolvedSecondaryButtonText =
    secondaryButtonText ?? t("public.status.cancel", "Cancel");
  const resolvedInputPlaceholder =
    inputPlaceholder ?? t("public.status.placeholder", "Enter reason...");

  useEffect(() => {
    if (isOpen) setInputValue("");

    if (isOpen && autoCloseMs > 0) {
      const timer = setTimeout(() => onClose(), autoCloseMs);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isOpen, autoCloseMs, onClose]);

  if (!isOpen) return null;

  const currentStyle = STYLES[type] || STYLES.success;
  const isConfirmation = !!onConfirm;
  const heading = title || t(currentStyle.titleKey, currentStyle.titleFallback);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-black/60 backdrop-blur-sm"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={message ? descriptionId : undefined}
        className="relative z-10 w-full max-w-md rounded-[2.5rem] bg-white dark:bg-zinc-900 shadow-2xl p-8 animate-in zoom-in-95 duration-200 border border-zinc-100 dark:border-white/5 motion-reduce:animate-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t("public.status.close", "Close dialog")}
          className="absolute top-6 right-6 h-11 w-11 inline-flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white transition rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div
            className={`w-20 h-20 rounded-3xl flex items-center justify-center mb-6 ${currentStyle.bgIcon}`}
            aria-hidden="true"
          >
            {currentStyle.icon}
          </div>

          <h3
            id={titleId}
            className="text-2xl font-black text-slate-900 dark:text-white mb-2 uppercase tracking-tighter"
          >
            {heading}
          </h3>

          {message && (
            <p
              id={descriptionId}
              className="text-slate-500 dark:text-slate-400 mb-6 text-sm leading-relaxed"
            >
              {message}
            </p>
          )}

          {showInput && (
            <div className="w-full mb-6">
              <label htmlFor="status-modal-input" className="sr-only">
                {resolvedInputPlaceholder}
              </label>
              <textarea
                id="status-modal-input"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={resolvedInputPlaceholder}
                className="w-full min-h-[120px] p-4 rounded-2xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-white/5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 ring-blue-500/20 transition-all resize-none"
              />
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 w-full font-black uppercase tracking-widest text-[10px]">
            {isConfirmation && (
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-6 py-4 rounded-2xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {resolvedSecondaryButtonText}
              </button>
            )}

            <button
              type="button"
              disabled={showInput && !inputValue.trim()}
              onClick={() => (onConfirm ? onConfirm(inputValue) : onClose())}
              className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-2xl transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent
                ${
                  type === "operation" || type === "input"
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/20"
                    : "bg-zinc-900 text-white dark:bg-white dark:text-black shadow-lg shadow-black/10"
                }`}
            >
              {resolvedButtonText} <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StatusModal;
