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
} from "lucide-react";
import ReviewCard from "../../review/ReviewCard";
import ReviewSidePanel from "../../review/ReviewSidePanel";
import {
  createNewReviewApi,
  updateExistingReviewApi,
} from "../../../api/profile";
import { useT } from "../../../i18n/index.jsx";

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

const ReviewsSection = ({
  reviews = [],
  totalReviews = 0,
  rating = 0,
  serviceId,
  canReview = false,
  existingReview = null,
  onReviewSubmitted,
  isRefreshing = false,
}) => {
  const t = useT();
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
        isEditing
          ? t("service.review.updated")
          : t("service.review.published"),
      );
      setIsModalOpen(false);
      await onReviewSubmitted?.();
    } catch (err) {
      setSubmitError(
        err?.response?.data?.message ||
          t(
            "service.review.saveError",
            "We could not save your review. Please try again.",
          ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayRating =
    rating > 0 ? Number(rating).toFixed(1) : t("service.common.new");

  return (
    <div className="border-t border-light-700 dark:border-white/5 pt-12 mt-12">
      {/* Header Info */}
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-6">
          <div
            className="flex items-center gap-2"
            aria-label={
              rating > 0
                ? t(
                    "service.review.ratingAria",
                    "Average rating: {rating} out of 5",
                    { rating: displayRating },
                  )
                : t("service.review.ratingNone")
            }
          >
            <Star size={24} className="fill-accent text-accent" aria-hidden="true" />
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">
              {displayRating}
            </h3>
          </div>
          <span
            className="text-2xl text-light-700 dark:text-white/10"
            aria-hidden="true"
          >
            |
          </span>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
            {totalReviews === 1
              ? t("service.review.countOne")
              : t("service.review.countMany", "{count} Reviews", {
                  count: totalReviews,
                })}
          </h3>
        </div>
        {isRefreshing && (
          <span
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400"
          >
            <Loader2
              size={14}
              className="animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            {t("service.review.updating")}
          </span>
        )}
      </div>

      {successMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mb-8 flex items-start gap-3 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="flex-1 text-sm font-semibold">{successMessage}</p>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            aria-label={t("service.review.dismissAria")}
            className="p-1 rounded-full hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      {canReview && (
        <div className="mb-10 p-8 rounded-[2.5rem] bg-light-900 dark:bg-zinc-900/80 border border-light-700 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="text-center sm:text-left space-y-1">
            <h4 className="font-black text-slate-900 dark:text-white text-xl tracking-tight">
              {isEditing
                ? t("service.review.updateFeedback")
                : t("service.review.shareThoughts")}
            </h4>
            <p className="text-slate-600 dark:text-slate-200 text-[15px] font-semibold leading-relaxed">
              {isEditing
                ? t("service.review.alreadyReviewed")
                : t("service.review.helpCommunity")}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-3 bg-accent hover:brightness-110 text-white px-8 py-4 rounded-[1.25rem] font-bold text-xs uppercase tracking-[0.15em] transition-all active:scale-95 shadow-xl shadow-accent/30 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <PenLine size={18} aria-hidden="true" />
            {isEditing
              ? t("service.review.edit")
              : t("service.review.leave")}
          </button>
        </div>
      )}

      {/* Main Page Grid */}
      {reviews.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
          {reviews.slice(0, 4).map((review, idx) => (
            <ReviewCard key={review.id || idx} review={review} />
          ))}
        </div>
      ) : (
        <p className="text-slate-500 dark:text-slate-400">
          {t("service.review.none")}
        </p>
      )}

      {/* Side Panel Trigger */}
      {reviews.length > 0 && (
        <div className="mt-12">
          <button
            type="button"
            onClick={() => setIsSidePanelOpen(true)}
            className="group flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-900 dark:text-white hover:text-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
          >
            {t("service.review.showAll")}
            <ChevronRight
              size={18}
              aria-hidden="true"
              className="group-hover:translate-x-1 transition-transform motion-reduce:transition-none motion-reduce:transform-none"
            />
          </button>
        </div>
      )}

      <ReviewSidePanel
        isSidePanelOpen={isSidePanelOpen}
        setIsSidePanelOpen={setIsSidePanelOpen}
        serviceId={serviceId}
      />

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={closeModal}
            className="absolute inset-0 h-full w-full cursor-default bg-black/60 dark:bg-black/80 backdrop-blur-md"
          />

          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            className="relative z-10 bg-white dark:bg-[#121212] w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[2.5rem] shadow-2xl border border-light-700 dark:border-white/10 p-10"
          >
            <div className="flex justify-between items-center mb-10">
              <h3
                id={titleId}
                className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight italic"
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
                className="text-slate-400 dark:text-slate-200 hover:text-accent transition-colors p-2 rounded-full disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X size={28} aria-hidden="true" />
              </button>
            </div>

            <p id={descriptionId} className="sr-only">
              {t("service.review.dialogDescription")}
            </p>

            <form onSubmit={handleSubmit} className="space-y-10">
              <div>
                <span
                  id="review-rating-label"
                  className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-300 mb-5 block"
                >
                  {t("service.review.ratingLabel")}
                </span>
                <div
                  className="flex gap-4"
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
                      className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
                    >
                      <Star
                        size={36}
                        aria-hidden="true"
                        className={`${
                          star <= formRating
                            ? "fill-accent text-accent"
                            : "text-slate-200 dark:text-white/20"
                        } transition-all hover:scale-110 active:scale-90 motion-reduce:transition-none motion-reduce:transform-none`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-body"
                  className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-300 mb-5 block"
                >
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
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-[1.5rem] p-5 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all text-lg font-light"
                  placeholder={t("service.review.placeholder")}
                />
                <div
                  id="review-body-help"
                  className="mt-2 flex justify-between text-[11px] text-slate-400"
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
                  className="flex items-start gap-2 text-sm font-semibold text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  {validationError}
                </p>
              )}

              {submitError && (
                <p
                  role="alert"
                  className="flex items-start gap-2 text-sm font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 p-3 rounded-xl"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !formBody.trim()}
                aria-busy={isSubmitting}
                className="w-full bg-accent text-white py-5 rounded-[1.5rem] font-black uppercase tracking-[0.2em] flex items-center justify-center gap-3 shadow-xl shadow-accent/30 hover:brightness-110 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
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
      )}
    </div>
  );
};

export default ReviewsSection;
