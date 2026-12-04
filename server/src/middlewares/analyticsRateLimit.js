import crypto from "node:crypto";

/**
 * Lightweight fixed-window rate limiter for public analytics capture.
 *
 * Design notes:
 * - In-memory only: capture is best-effort and per-instance limits are enough
 *   to stop accidental floods without adding Redis latency to every beacon.
 * - The limiter key is a short SHA-256 digest of the client IP, not the IP
 *   itself. Limits work exactly the same but raw addresses are never retained
 *   in process memory beyond the request.
 * - Bodies larger than 32 KB are rejected with a JSON `413`. The size check
 *   uses `Content-Length` when present and falls back to measuring the parsed
 *   body, so chunked uploads are covered too.
 * - Expired windows are swept lazily (`WINDOW_MS`) and whenever the map grows
 *   past `MAX_KEYS`, so the in-memory table cannot leak under IP churn.
 */

const WINDOW_MS = 60_000;
const MAX_BODY_BYTES = 32 * 1024;
const MAX_KEYS = 10_000;

const WINDOWS = new Map();
let lastSweep = 0;

function fingerprint(req) {
  const ip = req.ip || req.socket?.remoteAddress || "unknown";
  return crypto
    .createHash("sha256")
    .update(String(ip))
    .digest("hex")
    .slice(0, 24);
}

function sweep(now) {
  for (const [key, entry] of WINDOWS) {
    if (now - entry.startedAt > WINDOW_MS) WINDOWS.delete(key);
  }

  // Even inside one window, bound the table under IP churn.
  while (WINDOWS.size > MAX_KEYS) {
    const oldest = WINDOWS.keys().next();
    if (oldest.done) break;
    WINDOWS.delete(oldest.value);
  }

  lastSweep = now;
}

function resolveLimit() {
  const configured = Number(process.env.ANALYTICS_RATE_LIMIT || 120);
  return Number.isFinite(configured) && configured > 0
    ? Math.floor(configured)
    : 120;
}

function bodyTooLarge(req) {
  const declared = Number(req.headers?.["content-length"]);
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return true;

  if (req.body === undefined || req.body === null) return false;
  try {
    const size = Buffer.byteLength(JSON.stringify(req.body), "utf8");
    return size > MAX_BODY_BYTES;
  } catch {
    // Unserialisable bodies are malformed; reject as oversized.
    return true;
  }
}

export function analyticsRateLimit(req, res, next) {
  const now = Date.now();

  if (now - lastSweep > WINDOW_MS || WINDOWS.size > MAX_KEYS) {
    sweep(now);
  }

  if (bodyTooLarge(req)) {
    return res.status(413).json({
      success: false,
      message: "Payload too large",
      maxBytes: MAX_BODY_BYTES,
    });
  }

  const key = fingerprint(req);
  const limit = resolveLimit();
  const entry = WINDOWS.get(key);

  if (!entry || now - entry.startedAt > WINDOW_MS) {
    WINDOWS.set(key, { startedAt: now, count: 1 });
    return next();
  }

  entry.count += 1;
  if (entry.count > limit) {
    res.setHeader("Retry-After", String(Math.ceil(WINDOW_MS / 1000)));
    return res.status(429).json({
      success: false,
      message: "Too many events",
    });
  }
  return next();
}

export { MAX_BODY_BYTES, WINDOW_MS };
export default analyticsRateLimit;
