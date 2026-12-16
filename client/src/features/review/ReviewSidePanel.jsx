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

    const getFocusable = () =>
      panel
        ? Array.from(
            panel.querySelectorAll(
              'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => el.offsetParent !== null)
        : [];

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
      if (!panel?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? lastEl : firstEl).focus();
      } else if (event.shiftKey && document.activeElement === firstEl) {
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
    getFocusable()[0]?.focus();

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
  const [error, setError] = useState(false);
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
      setError(false);
      setReviews([]);
      try {
        const data = await fetchAllReviewsApi(serviceId);
        if (!cancelled) setReviews(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadReviews();
    return () => {
      cancelled = true;
    };
  }, [serviceId, isSidePanelOpen, reloadKey]);

  return (
    <ModalPortal>
      <div
        className={`fixed inset-0 z-[60] transition-opacity duration-500 motion-reduce:transition-none ${
          isSidePanelOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
        aria-hidden={!isSidePanelOpen}
        inert={!isSidePanelOpen}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={close}
          className="absolute inset-0 h-full w-full cursor-default bg-black/40"
        />

        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={t("service.review.panelAria")}
          className={`absolute end-0 top-0 h-full w-full max-w-md border-s border-paper-line bg-white shadow-lift transition-transform duration-500 motion-reduce:transition-none ${
            isSidePanelOpen
              ? "translate-x-0"
              : "translate-x-full rtl:-translate-x-full"
          }`}
        >
          <div className="flex h-full flex-col">
            {/* Panel Header */}
            <div className="flex items-center justify-between gap-4 border-b border-paper-line bg-white p-6">
              <div>
                <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-ink-950">
                  {t("service.review.panelTitle")}
                </h3>
                {!error && (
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
                )}
              </div>
              <button
                type="button"
                onClick={close}
                aria-label={t("service.review.panelCloseAria")}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-600 transition-colors hover:border-brand-600 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
              >
                <X size={18} className="text-current" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto p-6">
              {isLoading && (
                <div
                  role="status"
                  className="flex items-center gap-2 text-sm text-ink-500"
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
                    {t(
                      "service.review.loadError",
                      "We could not load the reviews. Please try again.",
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setReloadKey((key) => key + 1)}
                    className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink-300 bg-white px-4 text-[12px] font-medium text-rose-700 hover:border-brand-600 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                  >
                    <RefreshCw size={14} aria-hidden="true" />{" "}
                    {t("common.retry")}
                  </button>
                </div>
              )}

              {!isLoading && !error && reviews.length === 0 && (
                <p className="text-sm text-ink-500">
                  {t("service.review.panelEmpty")}
                </p>
              )}

              {!isLoading &&
                !error &&
                reviews.map((review, idx) => (
                  <div key={review.id || idx}>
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
