import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Loader2,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Play,
} from "lucide-react";
import { getCallRecordings, getRecordingAudio } from "../../api/providerPortalApi";

function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function callLabel(message, outgoing, t) {
  const status = message.callStatus;
  if (status === "missed" || status === "cancelled") return t("calls.missedLog");
  if (status === "declined" && !outgoing) return t("calls.missedLog");
  if (status === "declined") return t("calls.declinedLog");
  if (status === "failed") return t("calls.failed");
  return outgoing ? t("calls.outgoingLog") : t("calls.incomingLog");
}

export default function CallMessage({ message, t, currentUserId, onCallBack }) {
  const [state, setState] = useState("idle");
  const [audioUrl, setAudioUrl] = useState("");
  const [error, setError] = useState("");
  const audioUrlRef = useRef("");
  const callId = message.callId;

  useEffect(
    () => () => {
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    },
    [],
  );

  const outgoing = Number(message.initiatedBy) === Number(currentUserId);
  const status = message.callStatus;
  const missed =
    status === "missed" ||
    status === "cancelled" ||
    (status === "declined" && !outgoing);
  const Icon = missed ? PhoneMissed : outgoing ? PhoneOutgoing : PhoneIncoming;
  const showDuration = status === "ended" && Number(message.durationSeconds) >= 0;

  const loadRecording = useCallback(async () => {
    if (!callId || state === "loading") return;
    setState("loading");
    setError("");
    try {
      const recordings = await getCallRecordings(callId);
      if (!Array.isArray(recordings) || recordings.length === 0) {
        setState("none");
        return;
      }
      const first = recordings[0];
      const blob = await getRecordingAudio(first.id);
      const url = URL.createObjectURL(blob);
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = url;
      setAudioUrl(url);
      setState("ready");
    } catch {
      setState("error");
      setError(t("calls.loadRecordingError"));
    }
  }, [callId, state, t]);

  return (
    <div className="my-3 flex flex-col items-center gap-1.5">
      <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-paper-line bg-white px-3 py-1.5 text-xs text-ink-600">
        <Icon
          size={13}
          className={`shrink-0 ${missed ? "text-red-500" : "text-ink-500"}`}
          aria-hidden="true"
        />
        <span
          className={`font-semibold ${missed ? "text-red-600" : "text-ink-800"}`}
        >
          {callLabel(message, outgoing, t)}
        </span>
        {showDuration && (
          <span className="tabular-nums">{formatDuration(message.durationSeconds)}</span>
        )}
        {status === "ended" && (
          <span className="rounded-full border border-paper-line bg-paper-subtle px-2 py-0.5 text-xs font-semibold text-ink-600">
            {t("calls.historyRecorded")}
          </span>
        )}
        {callId && state !== "ready" && state !== "none" && (
          <button
            type="button"
            onClick={loadRecording}
            disabled={state === "loading"}
            className="inline-flex items-center gap-1 rounded-full bg-solid px-2.5 py-1 text-xs font-semibold text-on-solid transition hover:bg-solid-hover disabled:opacity-60"
          >
            {state === "loading" ? (
              <Loader2 size={11} className="animate-spin" aria-hidden="true" />
            ) : (
              <Play size={11} aria-hidden="true" />
            )}
            {t("calls.playRecording")}
          </button>
        )}
        {onCallBack && (
          <button
            type="button"
            onClick={onCallBack}
            className="inline-flex items-center gap-1 rounded-full border border-ink-300 bg-white px-2.5 py-1 text-xs font-semibold text-ink-700 transition hover:border-brand-600 hover:text-ink-900"
          >
            <Phone size={11} aria-hidden="true" />
            {t("calls.callBack")}
          </button>
        )}
        {state === "none" && (
          <span className="text-xs text-ink-500">
            {t("calls.noRecording")}
          </span>
        )}
      </div>
      {state === "ready" && audioUrl && (
        <audio
          controls
          autoPlay
          src={audioUrl}
          className="h-9 w-full max-w-xs"
          aria-label={t("calls.playRecording")}
        />
      )}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
