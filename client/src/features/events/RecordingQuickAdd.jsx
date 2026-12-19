import { useState } from "react";
import { Copy, Check, Link2 } from "lucide-react";
import {
  detectRecordingProvider,
  isHttpsRecordingUrl,
  recordingProviderLabel,
  copyText,
} from "../events/eventUtils";

/**
 * Small badge showing the detected recording provider (ADR-ENG-EVENTS-RECORDING-01 D3).
 * Renders a labelled chip next to recording links so users know where the
 * recording is hosted (Zoom, Google Drive, YouTube, etc.).
 */
export function RecordingProviderBadge({ url, className = "", t }) {
  if (!url) return null;
  const provider = detectRecordingProvider(url);
  // Brand names stay as-is; the generic fallback is localized.
  const label =
    provider === "other"
      ? t
        ? t("common.recordingExternalLink", "External link")
        : "External link"
      : recordingProviderLabel(url);

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-ink-200 px-2 py-0.5 text-[11px] font-medium text-ink-500 ${className}`}
    >
      <Link2 size={11} aria-hidden="true" />
      {label}
    </span>
  );
}

/**
 * Inline recording URL input with provider detection, copy, and save actions.
 * Used in provider/admin event detail for quick recording management
 * (ADR-ENG-EVENTS-RECORDING-01 D4).
 */
export function RecordingQuickAdd({
  initialUrl = "",
  onSave,
  onCancel,
  t,
  disabled = false,
}) {
  const [url, setUrl] = useState(initialUrl);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const provider = url ? detectRecordingProvider(url) : null;
  const providerLabel = url ? recordingProviderLabel(url) : "";

  const handleSave = async () => {
    const trimmed = url.trim();
    if (trimmed && !isHttpsRecordingUrl(trimmed)) {
      setError(
        t(
          "provider.events.recordingUrlInvalid",
          "Enter a valid HTTPS URL starting with https://",
        ),
      );
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSave(trimmed || null);
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!url) return;
    const ok = await copyText(url);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="rounded-lg border border-paper-line bg-white p-3">
      <label
        htmlFor="recording-quick-add-url"
        className="mb-1.5 block text-[13px] font-medium text-ink-700"
      >
        {t("provider.events.recordingUrlLabel", "Recording URL")}
      </label>
      <div className="flex items-center gap-2">
        <input
          id="recording-quick-add-url"
          type="url"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setError("");
          }}
          placeholder={t(
            "provider.events.recordingUrlPlaceholder",
            "https://zoom.us/rec/... or https://drive.google.com/...",
          )}
          disabled={disabled || saving}
          className="field flex-1 text-[13px]"
        />
        {url && (
          <button
            type="button"
            onClick={handleCopy}
            disabled={disabled || saving}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-ink-300 text-ink-500 transition-colors hover:bg-paper-muted disabled:opacity-50"
            aria-label={t("provider.events.copyRecordingLink", "Copy recording link")}
            title={t("provider.events.copyRecordingLink", "Copy recording link")}
          >
            {copied ? (
              <Check size={16} className="text-emerald-600" aria-hidden="true" />
            ) : (
              <Copy size={16} aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {provider && (
        <div className="mt-2 flex items-center gap-2">
          <RecordingProviderBadge url={url} t={t} />
          <span className="text-[12px] text-ink-400">
            {t(
              "provider.events.recordingProviderDetected",
              "Detected: {provider}",
              { provider: providerLabel },
            )}
          </span>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-1.5 text-[12px] text-red-600">
          {error}
        </p>
      )}

      <p className="mt-2 text-[12px] leading-relaxed text-ink-400">
        {t(
          "provider.events.recordingSharingHint",
          "Make sure the link's sharing permissions allow anyone with the link to view it.",
        )}
      </p>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={disabled || saving}
          className="btn-primary min-h-11 px-4 text-[13px]"
        >
          {saving
            ? t("provider.events.savingRecording", "Saving…")
            : t("provider.events.saveRecording", "Publish recording")}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={disabled || saving}
            className="btn-secondary min-h-11 px-4 text-[13px]"
          >
            {t("provider.events.cancelRecording", "Cancel")}
          </button>
        )}
      </div>
    </div>
  );
}

export default RecordingQuickAdd;
