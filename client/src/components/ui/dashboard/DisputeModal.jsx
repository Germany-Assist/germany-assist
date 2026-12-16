import {
  X,
  Scale,
  AlertTriangle,
  MessageSquare,
  ChevronDown,
  Send,
  Loader2,
  Paperclip,
  FileText,
  ShieldCheck,
} from "lucide-react";
import React, { useRef, useState } from "react";
import { useT } from "../../../i18n/index.jsx";
import ModalPortal from "../ModalPortal";
import { useDialogA11y } from "../useDialogA11y.js";
import { errorText } from "../../../features/Dashboard/clientUi.jsx";

const MAX_DESCRIPTION = 2000;
const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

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

function formatBytes(value) {
  const bytes = Number(value) || 0;
  if (bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DisputeModal({ isOpen, onClose, onSubmit, itemName }) {
  const t = useT();
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState([]);
  const [fileError, setFileError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const dialogRef = useRef(null);
  const fileInputRef = useRef(null);
  useDialogA11y(
    isOpen,
    () => {
      if (!submitting) onClose?.();
    },
    dialogRef,
  );

  if (!isOpen) return null;

  const pickFiles = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = "";
    if (picked.length === 0) return;
    setFileError("");
    setFiles((current) => {
      const next = [...current];
      for (const file of picked) {
        if (next.length >= MAX_FILES) {
          setFileError(
            t("client.disputeModal.tooManyFiles", "You can attach at most {count} files.", {
              count: MAX_FILES,
            }),
          );
          break;
        }
        if (file.size > MAX_FILE_BYTES) {
          setFileError(
            t("client.disputeModal.fileTooLarge", "{name} is larger than 5 MB.", {
              name: file.name,
            }),
          );
          continue;
        }
        const duplicate = next.some(
          (item) =>
            item.name === file.name &&
            item.size === file.size &&
            item.lastModified === file.lastModified,
        );
        if (!duplicate) next.push(file);
      }
      return next;
    });
  };

  const removeFile = (index) => {
    setFiles((current) => current.filter((_, i) => i !== index));
    setFileError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      await onSubmit({
        reason,
        description: description.trim(),
        files,
      });
      setReason("");
      setDescription("");
      setFiles([]);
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
          <div className="mb-6 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs leading-5 text-emerald-900">
            <ShieldCheck size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{t("client.disputeModal.escrowNote")}</span>
          </div>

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
          <div className="mb-6">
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
              maxLength={MAX_DESCRIPTION}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("client.disputeModal.placeholder")}
              className="min-h-32 w-full resize-none rounded-2xl border border-ink-300 bg-ink-50 p-4 text-sm leading-relaxed text-ink-950 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
            />
            <p className="mt-1 text-right text-xs text-ink-500">
              {description.length}/{MAX_DESCRIPTION}
            </p>
          </div>

          {/* Evidence */}
          <div className="mb-7">
            <div className="text-xs font-semibold uppercase tracking-wide text-ink-500">
              {t("client.disputeModal.evidenceLabel")}
            </div>
            <p className="mt-1 text-xs text-ink-500">
              {t("client.disputeModal.evidenceHint", null, {
                count: MAX_FILES,
              })}
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
              onChange={pickFiles}
              data-testid="dispute-open-files"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={submitting}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-ink-300 bg-white px-3 py-2 text-xs font-semibold text-ink-700 hover:border-ink-500 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:opacity-50"
              >
                <Paperclip size={14} aria-hidden="true" />
                {t("client.disputeModal.attach", "Attach evidence")}
              </button>
              {files.map((file, index) => (
                <span
                  key={`${file.name}-${file.size}-${file.lastModified}`}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-ink-200 bg-ink-50 py-1 pl-2 pr-1 text-xs text-ink-600"
                >
                  <FileText size={12} className="shrink-0" aria-hidden="true" />
                  <span className="max-w-[140px] truncate">{file.name}</span>
                  <span className="shrink-0">{formatBytes(file.size)}</span>
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    aria-label={t("client.disputeModal.removeFile", "Remove {name}", {
                      name: file.name,
                    })}
                    className="inline-flex h-5 w-5 items-center justify-center rounded border-0 bg-transparent p-0 text-ink-500 hover:text-ink-900"
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
            {fileError && (
              <p role="alert" className="mt-2 text-xs text-rose-700">
                {fileError}
              </p>
            )}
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
