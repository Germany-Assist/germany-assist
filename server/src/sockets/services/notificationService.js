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

const socketNotificationServices = {
  sendSocketNotification,
  sendSocketNotificationToUsers,
  sendSocketNotificationToProvider,
  sendSocketNotificationAdmin,
};
export default socketNotificationServices;
