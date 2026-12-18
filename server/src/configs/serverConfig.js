export const SERVER_PORT = parseInt(process.env.SERVER_PORT);
export const NODE_ENV = process.env.NODE_ENV;
export const LOG_LEVEL = NODE_ENV === "dev" ? "debug" : "http";

const requireTokenSecret = (name, testFallback) => {
  const value = process.env[name];
  if (typeof value === "string" && value.trim()) return value;
  if (NODE_ENV === "test") return testFallback;
  throw new Error(
    `${name} must be set in the environment; refusing to start with a fallback secret`,
  );
};

export const ACCESS_TOKEN_SECRET = requireTokenSecret(
  "ACCESS_TOKEN_SECRET",
  "test-access-token-secret",
);
export const REFRESH_TOKEN_SECRET = requireTokenSecret(
  "REFRESH_TOKEN_SECRET",
  "test-refresh-token-secret",
);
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
// Affiliate payouts (ADR 0014 D5): no money is sent until an affiliate's
// payable balance reaches this EUR threshold; below-threshold balances roll
// over month to month. Aligned with the provider withdrawal minimum.
export const AFFILIATE_PAYOUT_MINIMUM_EUR = Number(
  process.env.AFFILIATE_PAYOUT_MINIMUM_EUR || 50,
);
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
// TURN REST credentials are derived with HMAC from a shared secret. Prefer the
// explicit secret name; fall back to the existing deployment secret env name so
// no deploy workflow change is required. The legacy static username/credential
// pair is never sent to clients.
export const CALL_TURN_SHARED_SECRET =
  process.env.CALL_TURN_SHARED_SECRET || process.env.CALL_TURN_CREDENTIAL || "";
function positiveInteger(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0
    ? Math.floor(parsed)
    : fallback;
}
export const CALL_TURN_TTL_SECONDS = Math.max(
  60,
  positiveInteger(process.env.CALL_TURN_TTL_SECONDS, 3600),
);
export const CALL_RING_TIMEOUT_MS = Number(
  process.env.CALL_RING_TIMEOUT_MS || 45000,
);
