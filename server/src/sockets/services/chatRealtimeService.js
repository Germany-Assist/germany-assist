import { getIO } from "../index.js";

/**
 * Live portal chat events are delivered only to the authenticated user rooms
 * of the conversation's current participants. Every user joins `user:<id>` on
 * connection, so this never broadcasts a message to anyone outside the chat.
 */
function safeIO() {
  try {
    return getIO();
  } catch {
    // Socket.io is disabled in test runs and may not be ready during boot.
    return null;
  }
}

function emitToParticipants(chat, event, payload) {
  const io = safeIO();
  if (!io) return;
  const ids = [
    ...new Set(
      Object.keys(chat?.participants || {})
        .map(Number)
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  ];
  ids.forEach((id) => {
    io.to(`user:${id}`).emit(event, payload);
  });
}

export function emitChatMessage(chat, message) {
  if (!chat?.id || !message?.id) return;
  emitToParticipants(chat, "chat:message", {
    conversationId: chat.id,
    message,
  });
}

export function emitChatSeen(chat, { userId, seenAt = Date.now() } = {}) {
  if (!chat?.id) return;
  emitToParticipants(chat, "chat:seen", {
    conversationId: chat.id,
    userId: userId != null ? Number(userId) : null,
    seenAt,
  });
}

const chatRealtimeService = { emitChatMessage, emitChatSeen };
export default chatRealtimeService;
