import React, { useCallback, useEffect, useRef, useState } from "react";
import ReviewCard from "./ReviewCard";
import { fetchAllReviewsApi } from "../../api/profile";
import { X, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { useT } from "../../i18n/index.jsx";

function usePanelFocus(isOpen, onClose) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;
    const previouslyFocused = document.activeElement;
    const panel = panelRef.current;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeRef.current?.();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel?.querySelector("button")?.focus();

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  return panelRef;
}

function ReviewSidePanel({ isSidePanelOpen, setIsSidePanelOpen, serviceId }) {
  const t = useT();
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const close = useCallback(() => setIsSidePanelOpen(false), [setIsSidePanelOpen]);
  const panelRef = usePanelFocus(isSidePanelOpen, close);

  useEffect(() => {
    if (!isSidePanelOpen) return undefined;

    let cancelled = false;
    const loadReviews = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchAllReviewsApi(serviceId);
        if (!cancelled) setReviews(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              t(
                "service.review.loadError",
                "We could not load the reviews. Please try again.",
              ),
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadReviews();
    return () => {
      cancelled = true;
    };
  }, [serviceId, isSidePanelOpen, reloadKey, t]);

  return (
    <div
      className={`fixed inset-0 z-[60] transition-opacity duration-500 motion-reduce:transition-none ${
        isSidePanelOpen ? "opacity-100 visible" : "opacity-0 invisible"
      }`}
      aria-hidden={!isSidePanelOpen}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={close}
        className="absolute inset-0 h-full w-full cursor-default bg-light-950/60 dark:bg-dark-950/80 backdrop-blur-sm"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("service.review.panelAria")}
        className={`absolute top-0 right-0 h-full w-full max-w-md bg-light-950 dark:bg-dark-950 border-l border-light-700 dark:border-white/10 shadow-2xl transition-transform duration-500 transform motion-reduce:transition-none ${
          isSidePanelOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Panel Header */}
          <div className="p-8 border-b border-light-700 dark:border-white/5 flex items-center justify-between bg-light-900/50 dark:bg-black/20">
            <div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
                {t("service.review.panelTitle")}
              </h3>
              <p
                className="text-xs text-slate-500 uppercase tracking-widest mt-1"
                aria-live="polite"
              >
                {isLoading
                  ? t("service.review.loading")
                  : reviews.length === 1
                    ? t("service.review.panelCountOne")
                    : t(
                        "service.review.panelCountMany",
                        "{count} verified experiences",
                        { count: reviews.length },
                      )}
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label={t("service.review.panelCloseAria")}
              className="p-2 hover:bg-light-700 dark:hover:bg-white/10 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X size={24} className="text-slate-500" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar">
            {isLoading && (
              <div
                role="status"
                className="flex items-center gap-2 text-slate-500 text-sm"
              >
                <Loader2
                  size={18}
                  className="animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
                {t("service.review.loading")}
              </div>
            )}

            {error && !isLoading && (
              <div
                role="alert"
                className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-300 text-sm"
              >
                <p className="flex items-start gap-2">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-black uppercase tracking-widest underline underline-offset-4 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <RefreshCw size={12} aria-hidden="true" /> {t("common.retry")}
                </button>
              </div>
            )}

            {!isLoading && !error && reviews.length === 0 && (
              <p className="text-sm text-slate-500">
                {t("service.review.panelEmpty")}
              </p>
            )}

            {!error &&
              reviews.map((review, idx) => (
                <div
                  key={review.id || idx}
                  className="border-b border-light-700 dark:border-white/5 pb-8 last:border-0"
                >
                  <ReviewCard review={review} />
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReviewSidePanel;
