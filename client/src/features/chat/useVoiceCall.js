import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { SOCKET_ORIGIN, SOCKET_PATH } from "../../config/api";
import {
  getCallIceServers,
  uploadCallRecording,
} from "../../api/providerPortalApi";
import { api } from "../../api/client";

const ENDED_STATUSES = ["ended", "declined", "missed", "cancelled", "failed"];
const DEFAULT_ACK_TIMEOUT_MS = 12000;

function ackTimeoutMs() {
  if (typeof window === "undefined") return DEFAULT_ACK_TIMEOUT_MS;
  const override = Number(window.__GA_CALL_ACK_TIMEOUT_MS);
  return Number.isFinite(override) && override > 0
    ? override
    : DEFAULT_ACK_TIMEOUT_MS;
}

function pickMimeType() {
  if (typeof window === "undefined" || !window.MediaRecorder) return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  if (typeof window.MediaRecorder.isTypeSupported !== "function") return "";
  return candidates.find((type) => window.MediaRecorder.isTypeSupported(type)) || "";
}

function serverStatusToLocal(status) {
  if (status === "ringing") return "ringing";
  if (status === "active") return "active";
  if (status === "declined") return "declined";
  if (status === "missed" || status === "cancelled") return "missed";
  if (status === "failed") return "failed";
  return "ended";
}

function durationMsFor(call, answeredAt) {
  if (call?.durationSeconds) return Number(call.durationSeconds) * 1000;
  if (answeredAt) return Math.max(0, Date.now() - answeredAt);
  return 0;
}

function isProvisionalId(id) {
  return String(id || "").startsWith("pending-");
}

function participantConsentAllowed(call, userId) {
  const participants = call?.recordingConsent?.participants;
  if (!participants || typeof participants !== "object") return false;
  const entry = participants[userId] ?? participants[String(userId)];
  return Boolean(entry && entry.recording === true);
}

function otherParticipantsConsented(call, userId) {
  const participants = call?.recordingConsent?.participants;
  if (!participants || typeof participants !== "object") return false;
  const others = Object.keys(participants).filter(
    (key) => Number(key) !== Number(userId),
  );
  return (
    others.length > 0 &&
    others.every((key) => participants[key]?.recording === true)
  );
}

/**
 * Places and receives WebRTC voice calls for the current conversation list.
 *
 * The call screen is shown immediately when the caller taps the button; the
 * server handshake then replaces the provisional call with the real one. This
 * keeps the messenger behaviour even when signalling is slow or offline.
 *
 * Recording happens on both ends: each participant mixes their microphone and
 * the remote track with the Web Audio API and uploads the result when the call
 * finishes. This keeps the media peer-to-peer while still giving admins a
 * stored copy attached to the chat.
 */
export default function useVoiceCall({ token, currentUserId, onCallEnded }) {
  const [call, setCall] = useState(null);
  const [incoming, setIncoming] = useState(null);
  const [status, setStatus] = useState("idle");
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [recordingState, setRecordingState] = useState("idle");
  const [recordingConsent, setRecordingConsentState] = useState(false);
  const [recordingConsentSaving, setRecordingConsentSaving] = useState(false);
  const [recordingConsentError, setRecordingConsentError] = useState("");
  const [error, setError] = useState("");
  const [remoteStreamReady, setRemoteStreamReady] = useState(false);
  const [peerDisconnected, setPeerDisconnected] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  const socketRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const audioContextRef = useRef(null);
  const queuedIceRef = useRef([]);
  const beginPromiseRef = useRef(null);
  const callRef = useRef(null);
  const incomingRef = useRef(null);
  const answeredAtRef = useRef(null);
  const uploadedForRef = useRef(null);
  const noticeTimerRef = useRef(null);
  const startAcksRef = useRef(new Map());
  const lastConversationRef = useRef(null);
  const cleanupRef = useRef(null);
  const tokenRef = useRef(token);
  const currentUserRef = useRef(currentUserId);
  const onEndedRef = useRef(onCallEnded);
  const mountedRef = useRef(true);
  const consentRequestRef = useRef(0);
  const consentSavingRef = useRef(false);
  const desiredConsentRef = useRef(false);
  const pendingConsentRef = useRef(null);
  const recordingControlRef = useRef({ sync: null });

  tokenRef.current = token;
  currentUserRef.current = currentUserId;
  onEndedRef.current = onCallEnded;

  const peerOf = useCallback((data) => {
    const participants = data?.participants || [];
    return (
      participants.find(
        (participant) =>
          Number(participant.id) !== Number(currentUserRef.current),
      ) || participants[0] || null
    );
  }, []);

  const syncCall = useCallback((next) => {
    callRef.current = next;
    setCall(next);
  }, []);

  const syncIncoming = useCallback((next) => {
    incomingRef.current = next;
    setIncoming(next);
  }, []);

  const resetRecordingConsentUi = useCallback(() => {
    consentRequestRef.current += 1;
    consentSavingRef.current = false;
    desiredConsentRef.current = false;
    pendingConsentRef.current = null;
    if (mountedRef.current) {
      setRecordingConsentState(false);
      setRecordingConsentSaving(false);
      setRecordingConsentError("");
    }
  }, []);

  const mergeCallData = useCallback(
    (next) => {
      if (!next?.id) return;
      const current = callRef.current;
      if (current && String(current.id) === String(next.id)) {
        syncCall({
          ...current,
          ...next,
          direction: current.direction,
          peer: current.peer,
        });
      }
      const pending = incomingRef.current;
      if (pending && String(pending.id) === String(next.id)) {
        syncIncoming({
          ...pending,
          ...next,
          direction: pending.direction,
          peer: pending.peer,
        });
      }
      if (!consentSavingRef.current) {
        const nextConsent = participantConsentAllowed(
          next,
          currentUserRef.current,
        );
        desiredConsentRef.current = nextConsent;
        if (mountedRef.current) setRecordingConsentState(nextConsent);
      }
      recordingControlRef.current.sync?.();
    },
    [syncCall, syncIncoming],
  );

  const sendRecordingConsent = useCallback(
    async (callId, allow) => {
      const requestId = consentRequestRef.current + 1;
      consentRequestRef.current = requestId;
      consentSavingRef.current = true;
      if (mountedRef.current) {
        setRecordingConsentSaving(true);
        setRecordingConsentError("");
      }
      try {
        const response = await api.post(
          `/chat/calls/${callId}/recording-consent`,
          { recording: Boolean(allow) },
        );
        if (!mountedRef.current || requestId !== consentRequestRef.current) {
          return;
        }
        const data = response?.data;
        mergeCallData(data);
        const serverConsent = participantConsentAllowed(
          data,
          currentUserRef.current,
        );
        desiredConsentRef.current = serverConsent;
        setRecordingConsentState(serverConsent);
      } catch {
        if (!mountedRef.current || requestId !== consentRequestRef.current) {
          return;
        }
        const source = callRef.current || incomingRef.current;
        const serverConsent = participantConsentAllowed(
          source,
          currentUserRef.current,
        );
        desiredConsentRef.current = serverConsent;
        setRecordingConsentState(serverConsent);
        setRecordingConsentError("consentFailed");
      } finally {
        if (requestId === consentRequestRef.current) {
          consentSavingRef.current = false;
          if (mountedRef.current) setRecordingConsentSaving(false);
          recordingControlRef.current.sync?.();
        }
      }
    },
    [mergeCallData],
  );

  const setRecordingConsent = useCallback(
    (allow) => {
      const next = Boolean(allow);
      desiredConsentRef.current = next;
      if (mountedRef.current) {
        setRecordingConsentState(next);
        setRecordingConsentError("");
      }
      const active = callRef.current;
      const targetId =
        active && !isProvisionalId(active.id)
          ? active.id
          : incomingRef.current?.id || null;
      if (!targetId) {
        pendingConsentRef.current = next;
        return;
      }
      pendingConsentRef.current = null;
      sendRecordingConsent(targetId, next);
    },
    [sendRecordingConsent],
  );

  const attachRemoteAudio = useCallback((stream) => {
    const element = remoteAudioRef.current;
    if (!element || !stream) return;
    if (element.srcObject !== stream) element.srcObject = stream;
    const played = element.play?.();
    if (played?.catch) played.catch(() => {});
  }, []);

  useEffect(() => {
    const audio = remoteAudioRef.current;
    if (!audio || !remoteStreamRef.current) return;
    if (audio.srcObject !== remoteStreamRef.current) {
      audio.srcObject = remoteStreamRef.current;
    }
    const played = audio.play?.();
    if (played?.catch) played.catch(() => {});
  }, [remoteStreamReady, status]);

  useEffect(() => {
    if (status !== "active" && status !== "connecting") return undefined;
    const tick = () => {
      if (!answeredAtRef.current) return;
      setElapsed(
        Math.max(0, Math.floor((Date.now() - answeredAtRef.current) / 1000)),
      );
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    if (!token) return;
    if (socketRef.current) {
      // Token refreshes must not tear down an active call. Update the auth on
      // the existing socket and only reconnect when the transport is down.
      socketRef.current.auth = { token };
      if (!socketRef.current.connected) socketRef.current.connect();
      return;
    }

    let disposed = false;
    const origin = SOCKET_ORIGIN || "";
    const socket = io(`${origin}/calls`, {
      path: SOCKET_PATH,
      auth: { token },
      transports: ["websocket", "polling"],
      reconnection: true,
      // A dedicated manager avoids the socket.io-client cache returning a
      // socket that was created before the access token existed.
      forceNew: true,
    });
    socketRef.current = socket;

    const emitSignal = (data) => {
      const current = callRef.current;
      if (!current || isProvisionalId(current.id)) return;
      const target =
        current.direction === "outgoing"
          ? Number(current.answeredBy)
          : Number(current.initiatedBy);
      if (!target) return;
      socket.emit("call:signal", {
        callId: current.id,
        to: target,
        data,
      });
    };

    const drainIce = async () => {
      const pc = pcRef.current;
      if (!pc?.remoteDescription) return;
      const queued = queuedIceRef.current;
      queuedIceRef.current = [];
      for (const candidate of queued) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // A candidate that arrives too late is safe to ignore.
        }
      }
    };

    const startRecorderFor = (stream, mimeType) => {
      const options = { audioBitsPerSecond: 64000 };
      if (mimeType) options.mimeType = mimeType;
      const recorder = new window.MediaRecorder(stream, options);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };
      recorder.start(1000);
      recorderRef.current = recorder;
      setRecordingState("recording");
    };

    const maybeStartRecording = () => {
      if (recorderRef.current) return;
      const activeCall = callRef.current;
      if (!activeCall || activeCall.recordingAllowed !== true) return;
      if (ENDED_STATUSES.includes(activeCall.status)) return;
      const localStream = localStreamRef.current;
      const remoteStream = remoteStreamRef.current;
      if (!localStream) return;
      const pc = pcRef.current;
      if (!remoteStream && pc?.connectionState !== "connected") return;
      if (typeof window.MediaRecorder === "undefined") {
        setRecordingState("unsupported");
        return;
      }
      const mimeType = pickMimeType();
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;
      if (!remoteStream || !AudioContextClass) {
        try {
          startRecorderFor(localStream, mimeType);
        } catch {
          setRecordingState("unsupported");
        }
        return;
      }
      try {
        const context = new AudioContextClass();
        const destination = context.createMediaStreamDestination();
        context.createMediaStreamSource(localStream).connect(destination);
        context.createMediaStreamSource(remoteStream).connect(destination);
        if (context.state === "suspended") context.resume?.();
        audioContextRef.current = context;
        startRecorderFor(destination.stream, mimeType);
      } catch {
        try {
          startRecorderFor(localStream, mimeType);
        } catch {
          setRecordingState("unsupported");
        }
      }
    };

    const discardRecording = async () => {
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder) {
        await new Promise((resolve) => {
          recorder.onstop = resolve;
          try {
            if (recorder.state !== "inactive") recorder.stop();
            else resolve();
          } catch {
            resolve();
          }
        });
      }
      chunksRef.current = [];
      if (audioContextRef.current) {
        audioContextRef.current.close?.().catch(() => {});
        audioContextRef.current = null;
      }
      if (mountedRef.current) setRecordingState("idle");
    };

    const stopRecording = async (callId, durationMs) => {
      if (callRef.current?.recordingAllowed !== true) {
        await discardRecording();
        return;
      }
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder) {
        await new Promise((resolve) => {
          recorder.onstop = resolve;
          try {
            if (recorder.state !== "inactive") recorder.stop();
            else resolve();
          } catch {
            resolve();
          }
        });
      }
      const chunks = chunksRef.current;
      chunksRef.current = [];
      if (audioContextRef.current) {
        audioContextRef.current.close?.().catch(() => {});
        audioContextRef.current = null;
      }
      if (!recorder || chunks.length === 0) {
        if (recorder && callRef.current?.id === callId) {
          setRecordingState("unsupported");
        }
        return;
      }
      if (uploadedForRef.current === callId) return;
      uploadedForRef.current = callId;
      const blob = new Blob(chunks, {
        type: recorder.mimeType || "audio/webm",
      });
      if (!blob.size) return;
      if (callRef.current?.id === callId) setRecordingState("uploading");
      try {
        await uploadCallRecording(callId, blob, durationMs);
        if (mountedRef.current && callRef.current?.id === callId) {
          setRecordingState("saved");
        }
        return;
      } catch {
        // One retry covers short network blips while the page is still open.
      }
      try {
        await uploadCallRecording(callId, blob, durationMs);
        if (mountedRef.current && callRef.current?.id === callId) {
          setRecordingState("saved");
        }
      } catch {
        if (mountedRef.current && callRef.current?.id === callId) {
          setRecordingState("failed");
        }
      }
    };

    recordingControlRef.current = {
      sync: () => {
        const activeCall = callRef.current;
        if (
          activeCall?.recordingAllowed === true &&
          !ENDED_STATUSES.includes(activeCall.status)
        ) {
          maybeStartRecording();
        } else if (recorderRef.current) {
          discardRecording().catch(() => {});
        }
      },
    };

    const teardownPeer = () => {
      if (pcRef.current) {
        try {
          pcRef.current.onicecandidate = null;
          pcRef.current.ontrack = null;
          pcRef.current.onconnectionstatechange = null;
          pcRef.current.close();
        } catch {
          // already closed
        }
        pcRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
      }
      remoteStreamRef.current = null;
      beginPromiseRef.current = null;
      queuedIceRef.current = [];
      if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
      setRemoteStreamReady(false);
      setMuted(false);
    };

    const finishCall = async (serverCall, fallbackReason) => {
      const current = callRef.current;
      if (!current) return;
      const callId = serverCall?.id || current.id;
      const durationMs = durationMsFor(serverCall, answeredAtRef.current);
      const merged = {
        ...current,
        ...(serverCall || {}),
        direction: current.direction,
        peer: current.peer,
      };
      syncCall(merged);
      setStatus(
        serverCall?.status
          ? serverStatusToLocal(serverCall.status)
          : fallbackReason === "declined"
            ? "declined"
            : "ended",
      );
      setElapsed(Math.round(durationMs / 1000));
      answeredAtRef.current = null;
      await stopRecording(callId, durationMs);
      teardownPeer();
      if (mountedRef.current) onEndedRef.current?.(serverCall);
      clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = setTimeout(() => {
        if (mountedRef.current && callRef.current?.id === callId) {
          syncCall(null);
        }
      }, 8000);
    };

    const beginPeer = (initiator) => {
      if (beginPromiseRef.current) return beginPromiseRef.current;
      const promise = (async () => {
        let iceServers = [];
        try {
          const config = await getCallIceServers();
          iceServers = config?.iceServers || [];
        } catch {
          iceServers = [{ urls: ["stun:stun.l.google.com:19302"] }];
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        if (disposed) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        localStreamRef.current = stream;
        setMuted(false);
        const pc = new RTCPeerConnection({ iceServers });
        pcRef.current = pc;
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            emitSignal({ type: "ice-candidate", candidate: event.candidate });
          }
        };
        pc.ontrack = (event) => {
          const remote =
            event.streams?.[0] || new MediaStream([event.track]);
          remoteStreamRef.current = remote;
          attachRemoteAudio(remote);
          setRemoteStreamReady(true);
          maybeStartRecording();
        };
        pc.onconnectionstatechange = () => {
          if (!pcRef.current) return;
          if (pc.connectionState === "connected") {
            setStatus("active");
            maybeStartRecording();
          } else if (pc.connectionState === "failed") {
            socket.emit(
              "call:end",
              { callId: callRef.current?.id, reason: "connection_lost" },
              (response) => {
                if (response?.success) finishCall(response.call);
              },
            );
          }
        };

        if (initiator) {
          const offer = await pc.createOffer({ offerToReceiveAudio: true });
          await pc.setLocalDescription(offer);
          emitSignal({ type: "offer", sdp: pc.localDescription });
        }
      })().catch((err) => {
        if (!mountedRef.current) return;
        setError(err?.name === "NotAllowedError" ? "mic" : "media");
        socket.emit(
          "call:end",
          { callId: callRef.current?.id, reason: "media_error" },
          (response) => {
            if (response?.success) finishCall(response.call);
          },
        );
      });
      beginPromiseRef.current = promise;
      return promise;
    };

    const handleSignal = async ({ callId, data } = {}) => {
      if (!callRef.current || callRef.current.id !== callId || !data) return;
      if (data.type === "offer") {
        if (!beginPromiseRef.current) beginPeer(false);
        await beginPromiseRef.current;
        const pc = pcRef.current;
        if (!pc) return;
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          await drainIce();
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          emitSignal({ type: "answer", sdp: pc.localDescription });
        } catch {
          setError("connection");
        }
        return;
      }
      if (data.type === "answer") {
        const pc = pcRef.current;
        if (!pc) return;
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          await drainIce();
        } catch {
          setError("connection");
        }
        return;
      }
      if (data.type === "ice-candidate") {
        const pc = pcRef.current;
        if (!pc) {
          queuedIceRef.current.push(data.candidate);
          return;
        }
        if (pc.remoteDescription) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
          } catch {
            // ignore late candidates
          }
        } else {
          queuedIceRef.current.push(data.candidate);
        }
      }
    };

    socket.on("connect", () => {
      if (mountedRef.current) setSocketConnected(true);
    });
    socket.on("disconnect", () => {
      if (mountedRef.current) setSocketConnected(false);
    });

    socket.on("call:incoming", ({ call: incomingCall }) => {
      if (callRef.current) return;
      setError("");
      setRecordingState("idle");
      resetRecordingConsentUi();
      const serverConsent = participantConsentAllowed(
        incomingCall,
        currentUserRef.current,
      );
      desiredConsentRef.current = serverConsent;
      if (mountedRef.current) setRecordingConsentState(serverConsent);
      syncIncoming({
        ...incomingCall,
        direction: "incoming",
        peer: peerOf(incomingCall),
      });
    });

    socket.on("call:ringing", () => {
      setStatus((current) => (current === "calling" ? "calling" : current));
    });

    socket.on("call:accepted", ({ call: acceptedCall }) => {
      const current = callRef.current;
      if (!current) {
        if (incomingRef.current?.id === acceptedCall.id) syncIncoming(null);
        return;
      }
      if (current.id !== acceptedCall.id) return;
      answeredAtRef.current = acceptedCall.answeredAt
        ? new Date(acceptedCall.answeredAt).getTime()
        : Date.now();
      syncCall({
        ...current,
        ...acceptedCall,
        direction: current.direction,
        peer: current.peer,
      });
      if (!consentSavingRef.current) {
        const serverConsent = participantConsentAllowed(
          acceptedCall,
          currentUserRef.current,
        );
        desiredConsentRef.current = serverConsent;
        if (mountedRef.current) setRecordingConsentState(serverConsent);
      }
      setStatus("connecting");
      if (current.direction === "outgoing") {
        beginPeer(true);
      }
    });

    socket.on("call:recording-consent", ({ call: updatedCall } = {}) => {
      mergeCallData(updatedCall);
    });

    const clearIncomingIfMatches = (endedCall) => {
      const pending = incomingRef.current;
      if (pending && endedCall?.id === pending.id) {
        syncIncoming(null);
        setStatus("idle");
      }
    };

    socket.on("call:declined", ({ call: endedCall }) => {
      clearIncomingIfMatches(endedCall);
      if (!callRef.current || callRef.current.id !== endedCall?.id) return;
      finishCall(endedCall, "declined");
    });

    socket.on("call:unavailable", ({ callId }) => {
      const pending = incomingRef.current;
      if (pending && pending.id === callId) syncIncoming(null);
    });

    socket.on("call:ended", ({ call: endedCall }) => {
      clearIncomingIfMatches(endedCall);
      if (!endedCall || !callRef.current || callRef.current.id !== endedCall.id) {
        return;
      }
      finishCall(endedCall);
    });

    socket.on("call:peer-disconnected", ({ callId }) => {
      if (!callRef.current || callRef.current.id !== callId) return;
      setPeerDisconnected(true);
    });

    socket.on("call:signal", handleSignal);

    socket.on("call:error", ({ message }) => {
      if (!callRef.current) setError(message || "connection");
    });

    socket.on("connect_error", () => {
      if (mountedRef.current) setSocketConnected(false);
      if (callRef.current) setError("connection");
    });

    cleanupRef.current = () => {
      disposed = true;
      clearTimeout(noticeTimerRef.current);
      for (const pending of startAcksRef.current.values()) {
        clearTimeout(pending.timer);
      }
      startAcksRef.current.clear();
      const active = callRef.current;
      if (active && !isProvisionalId(active.id)) {
        stopRecording(
          active.id,
          durationMsFor(null, answeredAtRef.current),
        ).catch(() => {});
      }
      teardownPeer();
      recordingControlRef.current = { sync: null };
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      if (mountedRef.current) setSocketConnected(false);
    };
  }, [
    token,
    attachRemoteAudio,
    peerOf,
    syncCall,
    syncIncoming,
    mergeCallData,
    sendRecordingConsent,
    resetRecordingConsentUi,
  ]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const startCall = useCallback(
    (conversation) => {
      if (!conversation?.id || callRef.current || incoming) return;
      const socket = socketRef.current;
      lastConversationRef.current = conversation;
      clearTimeout(noticeTimerRef.current);
      setError("");
      setRecordingState("idle");
      resetRecordingConsentUi();
      setPeerDisconnected(false);
      setElapsed(0);
      answeredAtRef.current = null;
      uploadedForRef.current = null;
      setStatus("calling");

      const provisionalId = `pending-${Date.now()}`;
      syncCall({
        id: provisionalId,
        chatId: conversation.id,
        orderId: conversation.orderId || null,
        initiatedBy: currentUserRef.current,
        participants: conversation.participants || [],
        answeredBy: null,
        status: "calling",
        direction: "outgoing",
        peer: peerOf(conversation),
        startedAt: new Date().toISOString(),
      });
      const pendingStart = { cancelled: false, timedOut: false, timer: null };
      pendingStart.timer = setTimeout(() => {
        pendingStart.timedOut = true;
        if (callRef.current?.id !== provisionalId) return;
        setStatus("failed");
        setError("noResponse");
      }, ackTimeoutMs());
      startAcksRef.current.set(provisionalId, pendingStart);

      socket?.emit(
        "call:start",
        { conversationId: conversation.id },
        (response) => {
          if (!mountedRef.current) return;
          const pending = startAcksRef.current.get(provisionalId);
          if (!pending) return;
          clearTimeout(pending.timer);
          startAcksRef.current.delete(provisionalId);
          if (pending.cancelled || pending.timedOut) {
            if (response?.success && response.call?.id) {
              socketRef.current?.emit("call:cancel", {
                callId: response.call.id,
              });
            }
            return;
          }
          if (callRef.current?.id !== provisionalId) return;
          if (!response?.success) {
            setStatus("failed");
            setError(response?.message || "callFailed");
            return;
          }
          const started = response.call;
          syncCall({
            ...started,
            direction: "outgoing",
            peer: peerOf(started),
          });
          const pendingConsent = pendingConsentRef.current;
          pendingConsentRef.current = null;
          if (pendingConsent === true) {
            sendRecordingConsent(started.id, true);
          } else if (pendingConsent === false) {
            // Default false is already recorded by createCall; no extra call.
            desiredConsentRef.current = false;
            if (mountedRef.current) setRecordingConsentState(false);
          } else {
            const serverConsent = participantConsentAllowed(
              started,
              currentUserRef.current,
            );
            desiredConsentRef.current = serverConsent;
            if (mountedRef.current) setRecordingConsentState(serverConsent);
          }
          setStatus("calling");
        },
      );
    },
    [incoming, peerOf, resetRecordingConsentUi, sendRecordingConsent, syncCall],
  );

  const accept = useCallback(() => {
    const socket = socketRef.current;
    const pending = incoming;
    if (!socket || !pending) return;
    clearTimeout(noticeTimerRef.current);
    setError("");
    setRecordingConsentError("");
    socket.emit("call:accept", { callId: pending.id }, (response) => {
      if (!mountedRef.current) return;
      if (!response?.success) {
        syncIncoming(null);
        resetRecordingConsentUi();
        setError(response?.message || "callFailed");
        return;
      }
      answeredAtRef.current = response.call.answeredAt
        ? new Date(response.call.answeredAt).getTime()
        : Date.now();
      lastConversationRef.current = {
        id: response.call.chatId,
        participants: response.call.participants,
        orderId: response.call.orderId,
      };
      syncCall({
        ...response.call,
        direction: "incoming",
        peer: peerOf(response.call),
      });
      if (!consentSavingRef.current) {
        const serverConsent = participantConsentAllowed(
          response.call,
          currentUserRef.current,
        );
        desiredConsentRef.current = serverConsent;
        setRecordingConsentState(serverConsent);
      }
      syncIncoming(null);
      setStatus("connecting");
    });
  }, [
    incoming,
    peerOf,
    resetRecordingConsentUi,
    syncCall,
    syncIncoming,
  ]);

  const decline = useCallback(() => {
    const socket = socketRef.current;
    const pending = incoming;
    if (!socket || !pending) return;
    socket.emit("call:decline", { callId: pending.id });
    syncIncoming(null);
    resetRecordingConsentUi();
    setStatus("idle");
    setError("");
  }, [incoming, resetRecordingConsentUi, syncIncoming]);

  const end = useCallback(() => {
    const socket = socketRef.current;
    const current = callRef.current;
    if (!socket || !current || isProvisionalId(current.id)) return;
    setStatus("ending");
    socket.emit(
      "call:end",
      { callId: current.id, reason: "hangup" },
      (response) => {
        if (response?.success && response.call && mountedRef.current) {
          setStatus(serverStatusToLocal(response.call.status));
        }
      },
    );
  }, []);

  const cancel = useCallback(() => {
    const current = callRef.current;
    if (!current) return;
    if (isProvisionalId(current.id)) {
      const pending = startAcksRef.current.get(current.id);
      if (pending) {
        pending.cancelled = true;
        clearTimeout(pending.timer);
      }
    } else {
      socketRef.current?.emit("call:cancel", { callId: current.id });
    }
    callRef.current = null;
    setCall(null);
    setStatus("idle");
    setError("");
    setRecordingState("idle");
    resetRecordingConsentUi();
  }, [resetRecordingConsentUi]);

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !muted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });
    setMuted(next);
  }, [muted]);

  const dismiss = useCallback(() => {
    clearTimeout(noticeTimerRef.current);
    setCall(null);
    callRef.current = null;
    syncIncoming(null);
    setStatus("idle");
    setError("");
    setElapsed(0);
    setRecordingState("idle");
    setPeerDisconnected(false);
    uploadedForRef.current = null;
    resetRecordingConsentUi();
  }, [resetRecordingConsentUi, syncIncoming]);

  const retry = useCallback(() => {
    const conversation = lastConversationRef.current;
    if (!conversation) return;
    callRef.current = null;
    setCall(null);
    setStatus("idle");
    setError("");
    setElapsed(0);
    setRecordingState("idle");
    setPeerDisconnected(false);
    uploadedForRef.current = null;
    resetRecordingConsentUi();
    startCall(conversation);
  }, [resetRecordingConsentUi, startCall]);

  const hasEnded =
    call && (ENDED_STATUSES.includes(status) || status === "ending");
  const consentSource = call || incoming;
  const recordingAllowed = Boolean(consentSource?.recordingAllowed);
  const peerRecordingConsent = otherParticipantsConsented(
    consentSource,
    currentUserId,
  );

  return {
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
    remoteStreamReady,
    remoteAudioRef,
    socketConnected,
    hasEnded,
    canRetry: Boolean(lastConversationRef.current),
    startCall,
    accept,
    decline,
    end,
    cancel,
    retry,
    toggleMute,
    dismiss,
    setRecordingConsent,
    active: Boolean(call || incoming),
  };
}
