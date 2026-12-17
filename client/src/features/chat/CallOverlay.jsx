import React from "react";
import ModalPortal from "../../components/ui/ModalPortal";
import {
  AlertTriangle,
  Loader2,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Radio,
  X,
} from "lucide-react";

function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function statusKey(status) {
  switch (status) {
    case "calling":
      return "calls.calling";
    case "ringing":
      return "calls.ringing";
    case "connecting":
      return "calls.connecting";
    case "active":
      return "calls.connected";
    case "ending":
      return "calls.ending";
    case "declined":
      return "calls.declined";
    case "missed":
      return "calls.missed";
    case "failed":
      return "calls.failed";
    case "ended":
      return "calls.ended";
    default:
      return "calls.connected";
  }
}

function errorKey(error) {
  switch (error) {
    case "mic":
      return "calls.micError";
    case "media":
      return "calls.mediaError";
    case "connection":
      return "calls.connectionLost";
    case "callFailed":
      return "calls.callFailed";
    case "noResponse":
      return "calls.noResponse";
    default:
      return null;
  }
}

export default function CallOverlay({ voice, t }) {
  const {
    call,
    incoming,
    status,
    elapsed,
    muted,
    recordingState,
    recordingConsent,
    recordingAllowed,
    peerRecordingConsent,
    recordingConsentSaving,
    recordingConsentError,
    error,
    peerDisconnected,
    remoteAudioRef,
    socketConnected,
    accept,
    decline,
    end,
    cancel,
    retry,
    canRetry,
    toggleMute,
    dismiss,
    setRecordingConsent,
  } = voice;

  if (!call && !incoming) return null;

  const subject = call?.peer || incoming?.peer || null;
  const name =
    subject?.name || subject?.email || t("calls.someone");
  const isIncomingRing =
    Boolean(incoming) && (status === "idle" || status === "ringing");
  const isOutgoingRing =
    Boolean(call) &&
    call.direction === "outgoing" &&
    (status === "calling" || status === "ringing");
  const isLive =
    Boolean(call) && (status === "connecting" || status === "active");
  const isEnding = status === "ending";
  const isEnded = ["ended", "declined", "missed", "failed"].includes(status);
  const recordingActive = recordingState === "recording";
  const showRecordingChoice = !isEnded && !isEnding;
  const consentDisabled =
    recordingConsentSaving || isEnding || isEnded;
  const consentStatus = recordingConsentError
    ? t("calls.recordingConsentError")
    : recordingAllowed
      ? recordingActive
        ? ""
        : t("calls.recordingReady")
      : recordingConsent && !peerRecordingConsent
        ? t("calls.recordingWaitPeer")
        : !recordingConsent && peerRecordingConsent
          ? t("calls.recordingPeerAllowed")
          : "";
  const errorMessage = error ? errorKey(error) || error : "";

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto overscroll-contain bg-ink-950/60 p-4"
        role="dialog"
        aria-modal="true"
        aria-label={t("calls.dialogLabel")}
      >
        <div className="max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto overscroll-contain rounded-3xl border border-paper-line bg-white shadow-lift">
        <div className="relative bg-solid-strong px-6 pb-7 pt-8 text-center text-white">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-fixed-white/10 ring-1 ring-fixed-white/20">
            {subject?.image ? (
              <img
                src={subject.image}
                alt=""
                className="h-20 w-20 rounded-full object-cover"
              />
            ) : (
              <span className="text-2xl font-semibold">
                {String(name)
                  .split(" ")
                  .map((part) => part[0])
                  .filter(Boolean)
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </span>
            )}
          </div>
          <h2 className="mt-3 truncate text-lg font-semibold">{name}</h2>
          <p className="mt-1 flex items-center justify-center gap-2 text-sm text-white/70">
            {(status === "connecting" || status === "ending") && (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            )}
            {isIncomingRing
              ? t("calls.incoming")
              : t(statusKey(status))}
          </p>
          {isOutgoingRing && !socketConnected && (
            <p className="mt-1 text-xs text-white/60">
              {t("calls.connectingService")}
            </p>
          )}
          {isLive && (
            <p className="mt-1 font-mono text-xl tabular-nums text-white/90">
              {formatDuration(elapsed)}
            </p>
          )}
          {recordingActive && (
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold">
              <Radio size={12} aria-hidden="true" />
              {t("calls.recordingActive")}
            </span>
          )}
        </div>

        <div className="space-y-3 px-5 py-4">
          {showRecordingChoice && (
            <div className="rounded-xl border border-paper-line bg-paper-subtle px-3 py-2.5 text-xs leading-relaxed text-ink-700">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 text-start">
                  <p className="font-semibold text-ink-900">
                    {t("calls.recordingChoiceLabel")}
                  </p>
                  <p
                    id="call-recording-notice"
                    className="mt-0.5 text-ink-600"
                  >
                    {t("calls.recordingNotice")}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={recordingConsent}
                  aria-label={t("calls.recordingChoiceLabel")}
                  aria-describedby="call-recording-notice"
                  disabled={consentDisabled}
                  onClick={() =>
                    setRecordingConsent(!recordingConsent)
                  }
                  className="flex h-11 w-12 shrink-0 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:opacity-60"
                >
                  <span
                    className={`inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
                      recordingConsent
                        ? "justify-end bg-emerald-600"
                        : "justify-start bg-ink-300"
                    }`}
                    aria-hidden="true"
                  >
                    <span className="block h-5 w-5 rounded-full bg-white shadow" />
                  </span>
                </button>
              </div>
              {(recordingConsentSaving || consentStatus) && (
                <p
                  className={`mt-1.5 flex items-center gap-1.5 ${
                    recordingConsentError ? "text-red-600" : "text-ink-600"
                  }`}
                  role="status"
                >
                  {recordingConsentSaving && (
                    <Loader2
                      size={12}
                      className="shrink-0 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  {recordingConsentSaving
                    ? t("calls.recordingConsentSaving")
                    : consentStatus}
                </p>
              )}
            </div>
          )}

          {peerDisconnected && !isEnded && (
            <p className="flex items-center gap-2 rounded-xl border border-paper-line bg-paper-subtle px-3 py-2 text-xs text-ink-700">
              <AlertTriangle size={14} aria-hidden="true" />
              {t("calls.peerDisconnected")}
            </p>
          )}

          {recordingState === "uploading" && (
            <p className="flex items-center gap-2 text-xs text-ink-500">
              <Loader2 size={13} className="animate-spin" aria-hidden="true" />
              {t("calls.recordingUploading")}
            </p>
          )}
          {recordingState === "failed" && (
            <p className="flex items-center gap-2 text-xs text-red-600">
              <AlertTriangle size={13} aria-hidden="true" />
              {t("calls.recordingFailed")}
            </p>
          )}
          {recordingState === "unsupported" && (
            <p className="text-xs text-ink-500">
              {t("calls.recordingUnsupported")}
            </p>
          )}

          {errorMessage && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {errorMessage}
            </p>
          )}

          <div className="flex items-center justify-center gap-3 pt-1">
            {isIncomingRing && (
              <>
                <button
                  type="button"
                  onClick={decline}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-ink-300 bg-white text-sm font-semibold text-ink-800 transition hover:border-brand-600 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  <PhoneOff size={17} aria-hidden="true" />
                  {t("calls.decline")}
                </button>
                <button
                  type="button"
                  onClick={accept}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-semibold text-white transition hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                >
                  <Phone size={17} aria-hidden="true" />
                  {t("calls.accept")}
                </button>
              </>
            )}

            {isOutgoingRing && (
              <button
                type="button"
                onClick={cancel}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-semibold text-white transition hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              >
                <PhoneOff size={17} aria-hidden="true" />
                {t("calls.cancel")}
              </button>
            )}

            {isLive && (
              <>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-pressed={muted}
                  className="flex h-12 w-12 items-center justify-center rounded-xl border border-ink-300 bg-white text-ink-800 transition hover:border-brand-600 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                  title={muted ? t("calls.unmute") : t("calls.mute")}
                >
                  {muted ? (
                    <MicOff size={19} aria-hidden="true" />
                  ) : (
                    <Mic size={19} aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={end}
                  disabled={isEnding}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-semibold text-white transition hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-60"
                >
                  {isEnding ? (
                    <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <PhoneOff size={17} aria-hidden="true" />
                  )}
                  {t("calls.end")}
                </button>
              </>
            )}

            {(isEnded || isEnding) && !isLive && (
              <>
                {canRetry && (
                  <button
                    type="button"
                    onClick={retry}
                    disabled={isEnding}
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-solid text-sm font-semibold text-white transition hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:opacity-60"
                  >
                    <Phone size={17} aria-hidden="true" />
                    {t("calls.callAgain")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={dismiss}
                  disabled={isEnding}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-ink-300 bg-white text-sm font-semibold text-ink-800 transition hover:border-brand-600 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:opacity-60"
                >
                  <X size={17} aria-hidden="true" />
                  {t("calls.close")}
                </button>
              </>
            )}
          </div>

          <p className="text-center text-xs leading-relaxed text-ink-500">
            {t("calls.qualityHint")}
          </p>
        </div>

        <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
      </div>
      </div>
    </ModalPortal>
  );
}
