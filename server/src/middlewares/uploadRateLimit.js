import {
  createRateLimitMiddleware,
  envBool,
  envInt,
  envSeconds,
} from "./rateLimit.js";

/**
 * Rate limits for multipart/memory-storage upload routes. These run after
 * authentication so the per-account budget is available; upload routes must
 * mount them before multer so rejected requests never buffer the body.
 *
 * Defaults (env-overridable, windows in seconds):
 *   general uploads     account 120 / hour, IP 240 / hour
 *   call recordings     account 20 / hour, IP 40 / hour
 *   UPLOAD_RATE_LIMIT_ENABLED=false disables both (operations kill switch)
 */
const uploadEnabled = () => envBool("UPLOAD_RATE_LIMIT_ENABLED", true);

const accountOf = (req) =>
  req.auth?.id !== undefined && req.auth?.id !== null
    ? `user:${req.auth.id}`
    : null;

const rule = (scope, limitVar, defaultLimit, windowVar, defaultWindowSeconds) => ({
  scope,
  limit: () => envInt(limitVar, defaultLimit),
  windowMs: () => envSeconds(windowVar, defaultWindowSeconds) * 1000,
});

export const uploadRateLimit = createRateLimitMiddleware({
  action: "upload",
  message: "Too many uploads. Please try again later.",
  enabled: uploadEnabled,
  rules: [
    rule("ip", "UPLOAD_RL_IP_LIMIT", 240, "UPLOAD_RL_IP_WINDOW_SECONDS", 3600),
    rule(
      "account",
      "UPLOAD_RL_ACCOUNT_LIMIT",
      120,
      "UPLOAD_RL_ACCOUNT_WINDOW_SECONDS",
      3600,
    ),
  ],
  resolveAccount: accountOf,
});

export const recordingUploadRateLimit = createRateLimitMiddleware({
  action: "upload_recording",
  message: "Too many recording uploads. Please try again later.",
  enabled: uploadEnabled,
  rules: [
    rule(
      "ip",
      "UPLOAD_RL_RECORDING_IP_LIMIT",
      40,
      "UPLOAD_RL_RECORDING_IP_WINDOW_SECONDS",
      3600,
    ),
    rule(
      "account",
      "UPLOAD_RL_RECORDING_ACCOUNT_LIMIT",
      20,
      "UPLOAD_RL_RECORDING_ACCOUNT_WINDOW_SECONDS",
      3600,
    ),
  ],
  resolveAccount: accountOf,
});

const uploadRateLimits = { uploadRateLimit, recordingUploadRateLimit };
export default uploadRateLimits;
