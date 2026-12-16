import {
  createRateLimit,
  clientIpKey,
  normalizeEmail,
} from "../../middlewares/rateLimit.js";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const MESSAGE = "Too many registration attempts. Please try again later.";

const emailPerEventKey = (req) => {
  const eventId = req.params?.id || "unknown";
  if (req.auth?.id) return `user:${req.auth.id}:${eventId}`;
  const email = normalizeEmail(req.body?.email);
  return email ? `${email}:${eventId}` : null;
};

export const eventRegistrationRateLimit = createRateLimit([
  {
    name: "event-register-ip-minute",
    key: clientIpKey,
    limit: 10,
    windowMs: MINUTE,
    message: MESSAGE,
  },
  {
    name: "event-register-ip-day",
    key: clientIpKey,
    limit: 50,
    windowMs: DAY,
    message: MESSAGE,
  },
  {
    name: "event-register-email-event-day",
    key: emailPerEventKey,
    limit: 5,
    windowMs: DAY,
    message: MESSAGE,
  },
]);

export default eventRegistrationRateLimit;
