import React, { useEffect, useRef, useState } from "react";
import {
  Star,
  PenLine,
  X,
  Send,
  ChevronRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import ReviewCard from "../../review/ReviewCard";
import ReviewSidePanel from "../../review/ReviewSidePanel";
import {
  createNewReviewApi,
  updateExistingReviewApi,
} from "../../../api/profile";
import { useLanguage, useT } from "../../../i18n/index.jsx";
import ModalPortal from "../../../components/ui/ModalPortal";

const MAX_BODY_LENGTH = 500;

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

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  return panelRef;
}

const ReviewsSection = ({
  reviews = [],
  totalReviews = 0,
  rating = 0,
  serviceId,
  canReview = false,
  existingReview = null,
  onReviewSubmitted,
  onRetryReviews,
  isRefreshing = false,
}) => {
  const t = useT();
  const { language } = useLanguage();
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formRating, setFormRating] = useState(5);
  const [formBody, setFormBody] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [validationError, setValidationError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const titleId = React.useId();
  const descriptionId = React.useId();

  const isEditing = Boolean(existingReview);
  const busyRef = useRef(false);
  busyRef.current = isSubmitting;

  const reviewList = Array.isArray(reviews) ? reviews : [];
  const total = Number(totalReviews) || 0;
  const numericRating = Number(rating) || 0;
  const hasReviews = total > 0;
  const showRating = hasReviews && numericRating > 0;
  const hasReviewList = reviewList.length > 0;
  const showUnavailable = hasReviews && !hasReviewList;
  const showEmpty = !hasReviews && !hasReviewList;

  const displayRating = showRating
    ? new Intl.NumberFormat(language, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(numericRating)
    : "";
  const ratingAriaValue = numericRating.toFixed(1);

  const closeModal = () => {
    if (busyRef.current) return;
    setIsModalOpen(false);
    setSubmitError(null);
    setValidationError(null);
  };

  const panelRef = useDialogFocus(isModalOpen, closeModal);

  useEffect(() => {
    if (!isModalOpen) return;
    setFormRating(existingReview?.rating ?? 5);
    setFormBody(existingReview?.body ?? "");
    setSubmitError(null);
    setValidationError(null);
  }, [isModalOpen, existingReview]);

  const handleRetryReviews = () => {
    if (typeof onRetryReviews === "function") {
      onRetryReviews();
      return;
    }
    window.location.reload();
  };

  const handleSubmit = async (event) => {
    event?.preventDefault();
    const trimmedBody = formBody.trim();

    if (!trimmedBody) {
      setValidationError(t("service.review.validationEmpty"));
      return;
    }
    if (trimmedBody.length > MAX_BODY_LENGTH) {
      setValidationError(
        t(
          "service.review.validationLong",
          "Your review is too long. Please keep it under {max} characters.",
          { max: MAX_BODY_LENGTH },
        ),
      );
      return;
    }

    setValidationError(null);
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const payload = {
        id: serviceId,
        rating: formRating,
        body: trimmedBody,
      };
      if (existingReview) {
        await updateExistingReviewApi(payload);
      } else {
        await createNewReviewApi(payload);
      }

      setSuccessMessage(
        isEditing ? t("service.review.updated") : t("service.review.published"),
      );
      setIsModalOpen(false);
      await onReviewSubmitted?.();
    } catch {
      setSubmitError(
        t(
          "service.review.saveError",
          "We could not save your review. Please try again.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="border-t border-paper-line pt-10">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-[32px] leading-none tracking-[-0.01em] text-ink-950">
          {t("service.profile.reviewsTitle", "Reviews")}
        </h2>
        {isRefreshing && (
          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-2 font-sans text-[12px] font-medium text-ink-500"
          >
            <Loader2
              size={14}
              className="animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            {t("service.review.updating", "Updating reviews…")}
          </span>
        )}
      </div>

      {/* Rating summary — only when the aggregate has real reviews. */}
      {hasReviews && (
        <div className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2">
          {showRating && (
            <div
              role="img"
              aria-label={t(
                "service.review.ratingAria",
                "Average rating: {rating} out of 5",
                { rating: ratingAriaValue },
              )}
              className="flex items-center gap-2"
            >
              <Star
                size={24}
                className="fill-amber-500 text-amber-500"
                aria-hidden="true"
              />
              <p className="font-display text-4xl leading-none text-ink-950">
                {displayRating}
              </p>
            </div>
          )}
          {showRating && (
            <span className="h-8 w-px bg-paper-line" aria-hidden="true" />
          )}
          <p className="meta">
            {total === 1
              ? t("service.review.countOne", "1 Review")
              : t("service.review.countMany", "{count} Reviews", {
                  count: total,
                })}
          </p>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mb-6 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-800"
        >
          <CheckCircle2
            size={18}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <p className="flex-1 text-sm font-semibold">{successMessage}</p>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            aria-label={t("service.review.dismissAria")}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-600 transition-colors hover:border-brand-600 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      {canReview && (
        <div className="mb-8 flex flex-col items-start justify-between gap-5 rounded-xl border border-paper-line bg-paper-subtle p-6 sm:flex-row sm:items-center">
          <div className="space-y-1 text-start">
            <h3 className="text-[16px] font-medium text-ink-950">
              {isEditing
                ? t("service.review.updateFeedback")
                : t("service.review.shareThoughts")}
            </h3>
            <p className="text-[13px] leading-relaxed text-ink-600">
              {isEditing
                ? t("service.review.alreadyReviewed")
                : t("service.review.helpCommunity")}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="btn-secondary shrink-0"
          >
            <PenLine size={18} aria-hidden="true" />
            {isEditing ? t("service.review.edit") : t("service.review.leave")}
          </button>
        </div>
      )}

      {/* Content states */}
      {hasReviewList && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {reviewList.slice(0, 4).map((review, idx) => (
            <ReviewCard key={review?.id || idx} review={review} />
          ))}
        </div>
      )}

      {showUnavailable && (
        <div
          role="alert"
          className="flex flex-col gap-4 rounded-xl border border-paper-line bg-paper-subtle p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ink-700">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <span>
              {t(
                "service.review.listUnavailable",
                "Reviews couldn't be displayed right now. Try again.",
              )}
            </span>
          </p>
          <button
            type="button"
            onClick={handleRetryReviews}
            disabled={isRefreshing}
            className="btn-secondary shrink-0"
          >
            <RefreshCw
              size={16}
              aria-hidden="true"
              className={
                isRefreshing
                  ? "animate-spin motion-reduce:animate-none"
                  : undefined
              }
            />
            {t("common.retry", "Try again")}
          </button>
        </div>
      )}

      {showEmpty && (
        <p className="text-[13px] leading-relaxed text-ink-600">
          {t(
            "service.review.none",
            "No reviews yet. Be the first to share your experience.",
          )}
        </p>
      )}

      {/* Side Panel Trigger */}
      {hasReviewList && (
        <div className="mt-12">
          <button
            type="button"
            onClick={() => setIsSidePanelOpen(true)}
            aria-haspopup="dialog"
            className="group inline-flex min-h-11 items-center gap-2 rounded text-[13px] font-medium text-ink-900 underline decoration-ink-300 underline-offset-4 hover:decoration-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            {t("service.review.showAll")}
            <span
              aria-hidden="true"
              className="inline-flex transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 motion-reduce:transition-none motion-reduce:transform-none"
            >
              <ChevronRight size={18} className="rtl:rotate-180" />
            </span>
          </button>
        </div>
      )}

      <ReviewSidePanel
        isSidePanelOpen={isSidePanelOpen}
        setIsSidePanelOpen={setIsSidePanelOpen}
        serviceId={serviceId}
      />

      {isModalOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto overscroll-contain p-4">
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={closeModal}
              className="absolute inset-0 h-full w-full cursor-default bg-black/60"
            />

            <div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              aria-describedby={descriptionId}
              className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-paper-line bg-white p-6 sm:p-8"
            >
              <div className="mb-10 flex items-center justify-between gap-3">
                <h3
                  id={titleId}
                  className="font-display text-[32px] leading-none tracking-[-0.01em] text-ink-950"
                >
                  {isEditing
                    ? t("service.review.edit")
                    : t("service.review.leave")}
                </h3>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSubmitting}
                  aria-label={t("service.review.closeAria")}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-600 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-ink-900 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                >
                  <X size={28} aria-hidden="true" />
                </button>
              </div>

              <p id={descriptionId} className="sr-only">
                {t("service.review.dialogDescription")}
              </p>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <span id="review-rating-label" className="meta mb-3 block">
                    {t("service.review.ratingLabel")}
                  </span>
                  <div
                    className="flex gap-1"
                    role="group"
                    aria-labelledby="review-rating-label"
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFormRating(star)}
                        aria-label={t(
                          "service.review.rateAria",
                          "Rate {star} out of 5",
                          { star },
                        )}
                        aria-pressed={formRating === star}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-paper-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                      >
                        <Star
                          size={36}
                          aria-hidden="true"
                          className={`${
                            star <= formRating
                              ? "fill-amber-500 text-amber-500"
                              : "text-ink-400"
                          } transition-all hover:scale-110 active:scale-90 motion-reduce:transition-none motion-reduce:transform-none`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="review-body" className="meta mb-3 block">
                    {t("service.review.experienceLabel")}
                  </label>
                  <textarea
                    id="review-body"
                    value={formBody}
                    onChange={(event) => {
                      setFormBody(event.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    rows={5}
                    maxLength={MAX_BODY_LENGTH}
                    aria-invalid={Boolean(validationError)}
                    aria-describedby="review-body-help"
                    className="field h-36 resize-none py-3 leading-relaxed"
                    placeholder={t("service.review.placeholder")}
                  />
                  <div
                    id="review-body-help"
                    className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 font-sans text-[12px] leading-relaxed text-ink-500"
                  >
                    <span>{t("service.review.requiredHint")}</span>
                    <span aria-live="polite">
                      {formBody.length}/{MAX_BODY_LENGTH}
                    </span>
                  </div>
                </div>

                {validationError && (
                  <p
                    role="alert"
                    className="flex items-start gap-2 text-[13px] text-rose-700"
                  >
                    <AlertCircle
                      size={16}
                      className="mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    {validationError}
                  </p>
                )}

                {submitError && (
                  <p
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[13px] text-rose-700"
                  >
                    <AlertCircle
                      size={16}
                      className="mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || !formBody.trim()}
                  aria-busy={isSubmitting}
                  className="btn-primary w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 disabled:opacity-40"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2
                        size={20}
                        className="animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                      {t("service.review.saving")}
                    </>
                  ) : (
                    <>
                      <Send size={20} aria-hidden="true" />
                      {isEditing
                        ? t("service.review.update")
                        : t("service.review.submit")}
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
};

export default ReviewsSection;
