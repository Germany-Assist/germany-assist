export const SERVER_PORT = parseInt(process.env.SERVER_PORT);
export const NODE_ENV = process.env.NODE_ENV;
export const LOG_LEVEL = NODE_ENV === "dev" ? "debug" : "http";
export const ACCESS_TOKEN_SECRET =
  process.env.ACCESS_TOKEN_SECRET || "fallback";
export const REFRESH_TOKEN_SECRET =
  process.env.REFRESH_TOKEN_SECRET || "fallback";
export const ACCESS_TOKEN_EXPIRE_DURATION =
  process.env.ACCESS_TOKEN_EXPIRE_DURATION;
export const REFRESH_TOKEN_EXPIRE_DURATION =
  process.env.REFRESH_TOKEN_EXPIRE_DURATION;
export const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
export const ENV_IS_LOADED = Boolean(process.env.ENV_IS_LOADED) || false;
export const REFRESH_COOKIE_AGE = Number(process.env.REFRESH_COOKIE_AGE);
export const HASH_ID_SALT = process.env.HASH_ID_SALT;
export const STRIPE_SK = process.env.STRIPE_SK;
export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
export const STRIPE_PUBLISHABLE_KEY = process.env.STRIPE_PUBLISHABLE_KEY;
export const STRIPE_CONNECT_ENABLED =
  process.env.STRIPE_CONNECT_ENABLED === "true";
export const STRIPE_MODE =
  process.env.STRIPE_MODE ||
  (String(process.env.STRIPE_SK || "").startsWith("sk_live_") ? "live" : "test");
export const PLATFORM_FEE_RATE = Number(process.env.PLATFORM_FEE_RATE || 0.2);
export const ESCROW_HOLD_DAYS = Number(process.env.ESCROW_HOLD_DAYS || 14);
export const ACCEPTANCE_WINDOW_DAYS = Number(
  process.env.ACCEPTANCE_WINDOW_DAYS || 3,
);
export const ORDER_DEADLINE_REMINDER_HOURS = Number(
  process.env.ORDER_DEADLINE_REMINDER_HOURS || 24,
);
export const DISPUTE_RESPONSE_DAYS = Number(
  process.env.DISPUTE_RESPONSE_DAYS || 3,
);
export const APP_DOMAIN = process.env.APP_DOMAIN;
export const SUB_DOMAIN = process.env.SUB_DOMAIN || "www";

// Voice calls use WebRTC. STUN alone covers most networks; a TURN server is
// required for strict NATs. Both are configured through the environment so
// credentials never end up in the client bundle.
export const CALL_STUN_URLS = (
  process.env.CALL_STUN_URLS ||
  "stun:stun.l.google.com:19302,stun:stun.cloudflare.com:3478"
)
  .split(",")
  .map((url) => url.trim())
  .filter(Boolean);
export const CALL_TURN_URLS = (process.env.CALL_TURN_URLS || "")
  .split(",")
  .map((url) => url.trim())
  .filter(Boolean);
export const CALL_TURN_USERNAME = process.env.CALL_TURN_USERNAME || "";
export const CALL_TURN_CREDENTIAL = process.env.CALL_TURN_CREDENTIAL || "";
export const CALL_RING_TIMEOUT_MS = Number(
  process.env.CALL_RING_TIMEOUT_MS || 45000,
);
