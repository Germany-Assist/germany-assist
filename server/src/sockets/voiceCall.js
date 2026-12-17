import * as callService from "../modules/chat/chatCall.services.js";
import { socketErrorMiddleware } from "./middlewares/socket.error.middleware.js";
import socketAuthMiddleware from "./middlewares/socketAuth.middleware.js";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import { AppError } from "../utils/error.class.js";
import { CALL_RING_TIMEOUT_MS } from "../configs/serverConfig.js";

const DROP_GRACE_MS = 20_000;
const SIGNAL_TYPES = new Set(["offer", "answer", "ice-candidate"]);

// socket.id -> call.id for calls this socket has joined.
const socketCalls = new Map();
const ringTimers = new Map();
const dropTimers = new Map();

function clearTimer(bucket, callId) {
  const timer = bucket.get(callId);
  if (timer) {
    clearTimeout(timer);
    bucket.delete(callId);
  }
}

function clearCallTimers(callId) {
  clearTimer(ringTimers, callId);
  clearTimer(dropTimers, callId);
}

function safeAck(ack, payload) {
  if (typeof ack === "function") ack(payload);
}

function fail(socket, ack, error) {
  const publicMessage =
    error instanceof AppError
      ? error.publicMessage
      : "The call could not be completed";
  if (!(error instanceof AppError)) errorLogger(error);
  socket.emit("call:error", { message: publicMessage });
  safeAck(ack, { success: false, message: publicMessage });
}

function liveUserIdsOf(call) {
  return callService.getLiveCallParticipantIds(call);
}

export default function voiceCallNamespace(io) {
  const calls = io.of("/calls");
  calls.use(socketErrorMiddleware);
  calls.use(socketAuthMiddleware);

  calls.on("connection", (socket) => {
    socket.user = socket.auth;
    const userId = Number(socket.auth.id);
    socket.join(`user:${userId}`);
    infoLogger(`[calls] ${userId} connected (${socket.id})`);

    const emitToParticipants = async (call, event, extra = {}) => {
      const data = await callService.serializeCall(call);
      for (const id of await liveUserIdsOf(call)) {
        calls.to(`user:${id}`).emit(event, { ...extra, call: data });
      }
      return data;
    };

    const scheduleRingTimeout = (call) => {
      clearTimer(ringTimers, call.id);
      const timer = setTimeout(async () => {
        try {
          const { call: current, changed } = await callService.markMissed(
            call.id,
            call.initiatedBy,
          );
          if (changed) {
            await emitToParticipants(current, "call:ended", {
              reason: "timeout",
            });
          }
        } catch (error) {
          errorLogger(error);
        } finally {
          clearCallTimers(call.id);
        }
      }, CALL_RING_TIMEOUT_MS);
      ringTimers.set(call.id, timer);
    };

    socket.on("call:start", async (payload, ack) => {
      try {
        const chatId = payload?.conversationId;
        if (!chatId) {
          throw new AppError(
            422,
            "A conversation is required",
            true,
            "A conversation is required",
          );
        }
        const { call, inviteeIds } = await callService.createCall(
          userId,
          chatId,
          {
            userAgent: String(
              socket.handshake.headers?.["user-agent"] || "",
            ).slice(0, 200),
          },
          { recordingConsent: payload?.recordingConsent },
        );
        socket.join(`call:${call.id}`);
        socketCalls.set(socket.id, call.id);
        const data = await callService.serializeCall(call);

        safeAck(ack, { success: true, call: data });
        calls.to(`user:${userId}`).emit("call:ringing", { call: data });
        for (const inviteeId of inviteeIds) {
          calls
            .to(`user:${inviteeId}`)
            .emit("call:incoming", { call: data });
        }
        scheduleRingTimeout(call);
      } catch (error) {
        fail(socket, ack, error);
      }
    });

    socket.on("call:accept", async (payload, ack) => {
      try {
        const callId = payload?.callId;
        if (!callId) {
          throw new AppError(422, "Call id required", true, "Call id required");
        }
        const call = await callService.acceptCall(callId, userId, {
          recordingConsent: payload?.recordingConsent,
        });
        clearTimer(ringTimers, callId);
        socket.join(`call:${call.id}`);
        socketCalls.set(socket.id, call.id);

        const data = await callService.serializeCall(call);
        safeAck(ack, { success: true, call: data });
        const liveIds = await liveUserIdsOf(call);
        for (const id of liveIds) {
          calls.to(`user:${id}`).emit("call:accepted", { call: data });
        }
        const waiting = liveIds.filter(
          (id) =>
            id !== Number(call.initiatedBy) && id !== Number(call.answeredBy),
        );
        for (const id of waiting) {
          calls
            .to(`user:${id}`)
            .emit("call:unavailable", { callId: call.id, reason: "answered" });
        }
      } catch (error) {
        fail(socket, ack, error);
      }
    });

    socket.on("call:decline", async (payload, ack) => {
      try {
        const callId = payload?.callId;
        if (!callId) {
          throw new AppError(422, "Call id required", true, "Call id required");
        }
        const { call, changed } = await callService.declineCall(callId, userId);
        clearCallTimers(callId);
        if (changed) {
          await emitToParticipants(call, "call:declined", {
            reason: "declined",
          });
        }
        safeAck(ack, { success: true });
      } catch (error) {
        fail(socket, ack, error);
      }
    });

    socket.on("call:cancel", async (payload, ack) => {
      try {
        const callId = payload?.callId;
        if (!callId) {
          throw new AppError(422, "Call id required", true, "Call id required");
        }
        const { call, changed } = await callService.cancelCall(callId, userId);
        clearCallTimers(callId);
        if (changed) {
          await emitToParticipants(call, "call:ended", { reason: "cancelled" });
        }
        safeAck(ack, { success: true });
      } catch (error) {
        fail(socket, ack, error);
      }
    });

    socket.on("call:end", async (payload, ack) => {
      try {
        const callId = payload?.callId;
        if (!callId) {
          throw new AppError(422, "Call id required", true, "Call id required");
        }
        const { call } = await callService.endCall(
          callId,
          userId,
          payload?.reason || "hangup",
        );
        clearCallTimers(callId);
        const data = await emitToParticipants(call, "call:ended", {
          reason: call.endReason || "hangup",
        });
        safeAck(ack, { success: true, call: data });
      } catch (error) {
        fail(socket, ack, error);
      }
    });

    socket.on("call:signal", async (payload, ack) => {
      try {
        const callId = payload?.callId;
        const target = Number(payload?.to);
        const data = payload?.data;
        if (!callId || !target || !data?.type) {
          throw new AppError(
            422,
            "Invalid call signal",
            true,
            "Invalid call signal",
          );
        }
        if (!SIGNAL_TYPES.has(data.type)) {
          throw new AppError(
            422,
            "Unsupported call signal",
            true,
            "Unsupported call signal",
          );
        }
        const call = await callService.getCall(callId, userId);
        if (
          call.status !== "active" &&
          !(call.status === "ringing" && data.type === "offer")
        ) {
          throw new AppError(
            409,
            "The call is not active",
            true,
            "The call is not active",
          );
        }
        const liveIds = await liveUserIdsOf(call);
        if (!liveIds.includes(target) || target === userId) {
          throw new AppError(403, "Forbidden", true, "Forbidden");
        }
        calls.to(`user:${target}`).emit("call:signal", {
          callId,
          from: userId,
          data,
        });
        safeAck(ack, { success: true });
      } catch (error) {
        fail(socket, ack, error);
      }
    });

    socket.on("disconnect", async () => {
      const callId = socketCalls.get(socket.id);
      socketCalls.delete(socket.id);
      if (!callId) return;
      try {
        const room = calls.adapter.rooms.get(`user:${userId}`);
        if (room && room.size > 0) return;
        const call = await callService.getCall(callId, userId);
        if (!["ringing", "active"].includes(call.status)) return;

        for (const id of await liveUserIdsOf(call)) {
          if (id === userId) continue;
          calls
            .to(`user:${id}`)
            .emit("call:peer-disconnected", { callId, userId });
        }

        clearTimer(dropTimers, callId);
        const timer = setTimeout(async () => {
          try {
            const { call: current } = await callService.endCall(
              callId,
              userId,
              "disconnected",
            );
            await emitToParticipants(current, "call:ended", {
              reason: "disconnected",
            });
          } catch (error) {
            errorLogger(error);
          } finally {
            clearCallTimers(callId);
          }
        }, DROP_GRACE_MS);
        dropTimers.set(callId, timer);
      } catch (error) {
        errorLogger(error);
      }
    });
  });

  return calls;
}
