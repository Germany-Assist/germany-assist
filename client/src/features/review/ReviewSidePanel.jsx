import React, { useCallback, useEffect, useRef, useState } from "react";
import ReviewCard from "./ReviewCard";
import { fetchAllReviewsApi } from "../../api/profile";
import { X, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { useT } from "../../i18n/index.jsx";
import ModalPortal from "../../components/ui/ModalPortal";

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

  const close = useCallback(
    () => setIsSidePanelOpen(false),
    [setIsSidePanelOpen],
  );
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
    <ModalPortal>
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
        className="absolute inset-0 h-full w-full cursor-default bg-black/40 backdrop-blur-sm"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("service.review.panelAria")}
        className={`absolute right-0 top-0 h-full w-full max-w-md border-l border-paper-line bg-white shadow-lift transition-transform duration-500 transform motion-reduce:transition-none ${
          isSidePanelOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Panel Header */}
          <div className="flex items-center justify-between border-b border-paper-line bg-white p-6 ">
            <div>
              <h3 className="text-[18px] font-medium tracking-[-0.01em] text-ink-950">
                {t("service.review.panelTitle")}
              </h3>
              <p className="meta mt-1" aria-live="polite">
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
              className="flex h-10 w-10 items-center justify-center rounded-full border border-paper-line text-ink-500 transition-colors hover:border-ink-300 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            >
              <X size={18} className="text-current" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 space-y-4 overflow-y-auto p-6 custom-scrollbar">
            {isLoading && (
              <div
                role="status"
                className="flex items-center gap-2 text-ink-500 text-sm"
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
                className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700"
              >
                <p className="flex items-start gap-2">
                  <AlertCircle
                    size={16}
                    className="mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-widest underline underline-offset-4 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <RefreshCw size={12} aria-hidden="true" /> {t("common.retry")}
                </button>
              </div>
            )}

            {!isLoading && !error && reviews.length === 0 && (
              <p className="text-sm text-ink-500">
                {t("service.review.panelEmpty")}
              </p>
            )}

            {!error &&
              reviews.map((review, idx) => (
                <div key={review.id || idx} className="">
                  <ReviewCard review={review} />
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}

export default ReviewSidePanel;
