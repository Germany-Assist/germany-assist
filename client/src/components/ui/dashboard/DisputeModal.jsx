import {
  X,
  Scale,
  AlertTriangle,
  MessageSquare,
  ChevronDown,
  Send,
  Loader2,
} from "lucide-react";
import React, { useRef, useState } from "react";
import { useT } from "../../../i18n/index.jsx";
import ModalPortal from "../ModalPortal";
import { useDialogA11y } from "../useDialogA11y.js";
import { errorText } from "../../../features/Dashboard/clientUi.jsx";
// These values match the dispute reason enum accepted by the API.
const DISPUTE_REASONS = [
  {
    value: "service_not_delivered",
    label: "client.disputeReason.serviceNotDelivered",
  },
  {
    value: "poor_quality",
    label: "client.disputeReason.poorQuality",
  },
  { value: "late_delivery", label: "client.disputeReason.lateDelivery" },
  { value: "other", label: "client.disputeReason.other" },
];

function DisputeModal({ isOpen, onClose, onSubmit, itemName }) {
  const t = useT();
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const dialogRef = useRef(null);
  useDialogA11y(
    isOpen,
    () => {
      if (!submitting) onClose?.();
    },
    dialogRef,
  );

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      await onSubmit({
        reason,
        description: description.trim(),
      });
      setReason("");
      setDescription("");
      onClose();
    } catch (err) {
      setSubmitError(
        errorText(
          err,
          t(
            "client.disputeModal.submitError",
            "We could not open the dispute. Check your connection and try again.",
          ),
          t,
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm"
        onClick={() => !submitting && onClose?.()}
        aria-hidden="true"
      />

      {/* Modal Container */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dispute-modal-title"
        aria-describedby="dispute-modal-description"
        tabIndex={-1}
        className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl bg-white shadow-2xl outline-none"
      >
        {/* Header Section */}
        <div className="bg-amber-50 p-8 pb-12">
          <button
            type="button"
            onClick={() => !submitting && onClose?.()}
            disabled={submitting}
            aria-label={t("client.disputeModal.close")}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full text-ink-500 hover:bg-amber-100 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 disabled:opacity-50"
          >
            <X size={20} aria-hidden="true" />
          </button>

          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-xl shadow-amber-500/20">
              <Scale size={32} aria-hidden="true" />
            </div>
            <h3
              id="dispute-modal-title"
              className="text-2xl font-bold text-ink-950"
            >
              {t("client.disputeModal.title")}
            </h3>
            <p
              id="dispute-modal-description"
              className="mt-3 max-w-sm text-sm leading-6 text-ink-500"
            >
              {t("client.disputeModal.intro", null, {
                item: itemName || t("client.disputeModal.itemFallback"),
              })}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="relative z-20 -mt-6 rounded-t-3xl bg-white p-8"
        >
          {/* Reason Select */}
          <div className="mb-6">
            <label
              htmlFor="dispute-reason"
              className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-500"
            >
              <AlertTriangle size={13} aria-hidden="true" />{" "}
              {t("client.disputeModal.reason")}
            </label>
            <div className="relative">
              <select
                id="dispute-reason"
                required
                autoFocus
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full appearance-none rounded-2xl border border-ink-300 bg-ink-50 p-4 pr-10 font-medium text-ink-950 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              >
                <option value="" disabled>
                  {t("client.disputeModal.selectReason")}
                </option>
                {DISPUTE_REASONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.label)}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={18}
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-500"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Detailed Description */}
          <div className="mb-8">
            <label
              htmlFor="dispute-description"
              className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-500"
            >
              <MessageSquare size={13} aria-hidden="true" />{" "}
              {t("client.disputeModal.description")}
            </label>
            <textarea
              id="dispute-description"
              required
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("client.disputeModal.placeholder")}
              className="min-h-32 w-full resize-none rounded-2xl border border-ink-300 bg-ink-50 p-4 text-sm leading-relaxed text-ink-950 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
            />
            <p className="mt-1 text-right text-xs text-ink-500">
              {description.length}/500
            </p>
          </div>

          {submitError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {submitError}
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => !submitting && onClose?.()}
              disabled={submitting}
              className="min-h-11 rounded-xl px-4 py-3 text-sm font-semibold text-ink-600 transition hover:bg-ink-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-600 disabled:opacity-50"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={submitting || !reason || !description.trim()}
              aria-busy={submitting}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-amber-500/20 transition hover:bg-amber-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  {t("client.disputeModal.submitting", "Opening dispute…")}
                </>
              ) : (
                <>
                  {t("client.disputeModal.submit")}{" "}
                  <Send size={16} aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
      </div>
    </ModalPortal>
  );
}

export default DisputeModal;
