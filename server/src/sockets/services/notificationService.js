import { getIO } from "../index.js";

// Realtime delivery is best-effort: notification rows and emails are the
// durable record, so a missing socket server (for example in a background
// worker or a test runner) must never fail the handler that produced it.
function emitSafely(callback) {
  try {
    const io = getIO();
    callback(io);
  } catch {
    // Socket.io is not initialized in this process.
  }
}

export function sendSocketNotification(userId, payload) {
  emitSafely((io) => {
    io.to(`user:${userId}`).emit("notification", JSON.stringify(payload));
  });
}
export function sendSocketNotificationToProvider(providerId, payload) {
  emitSafely((io) => {
    io.to(`provider:${providerId}`).emit(
      "notification",
      JSON.stringify(payload),
    );
  });
}
export function sendSocketNotificationAdmin(payload) {
  emitSafely((io) => {
    io.to(`admin`).emit("notification", JSON.stringify(payload));
  });
}
export function sendSocketNotificationToUsers(usersIds, payload) {
  emitSafely((io) => {
    usersIds.forEach((id) => {
      io.to(`user:${id}`).emit("notification", JSON.stringify(payload));
    });
  });
}

export const NOTIFICATIONS_CHANGED_EVENT = "notifications:changed";

/**
 * Resolve the socket room that receives notification read-state changes for a
 * recipient role. Provider teams share one room; admins share the admin room.
 */
export function notificationRoomFor(recipientId, userType) {
  if (userType === "client") return `user:${recipientId}`;
  if (
    userType === "service_provider_root" ||
    userType === "service_provider_rep"
  ) {
    return `provider:${recipientId}`;
  }
  if (userType === "admin" || userType === "super_admin") return "admin";
  return null;
}

/**
 * Best-effort notify open tabs of the same recipient scope that read state
 * changed (for example another tab or team member marked items read).
 */
export function sendNotificationsChanged(recipientId, userType, payload = {}) {
  const room = notificationRoomFor(recipientId, userType);
  if (!room) return;
  emitSafely((io) => {
    io.to(room).emit(NOTIFICATIONS_CHANGED_EVENT, JSON.stringify(payload));
  });
}

const socketNotificationServices = {
  sendSocketNotification,
  sendSocketNotificationToUsers,
  sendSocketNotificationToProvider,
  sendSocketNotificationAdmin,
  sendNotificationsChanged,
  notificationRoomFor,
};
export default socketNotificationServices;
