const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 60;
const MAX_KEYS = 10_000;

function defaultKeyGenerator(req) {
  const userId = req.auth?.id;
  if (userId) return `user:${userId}`;
  const ip = req.ip || req.socket?.remoteAddress || "unknown";
  return `ip:${ip}`;
}

/**
 * Generic in-memory fixed-window limiter used for the authenticated ICE
 * endpoint. Keys are per user id and the table is swept/bounded so IP churn
 * cannot grow memory without limit.
 */
export function createFixedWindowRateLimiter({
  windowMs = DEFAULT_WINDOW_MS,
  max = DEFAULT_MAX_REQUESTS,
  resolveMax,
  keyGenerator = defaultKeyGenerator,
  message = "Too many requests",
  now = () => Date.now(),
} = {}) {
  const windows = new Map();
  let lastSweep = 0;

  const sweep = (current) => {
    for (const [key, entry] of windows) {
      if (current - entry.startedAt > windowMs) windows.delete(key);
    }
    while (windows.size > MAX_KEYS) {
      const oldest = windows.keys().next();
      if (oldest.done) break;
      windows.delete(oldest.value);
    }
    lastSweep = current;
  };

  const currentLimit = () => {
    const value =
      typeof resolveMax === "function" ? resolveMax() : Number(max);
    return Number.isFinite(value) && value > 0
      ? Math.floor(value)
      : DEFAULT_MAX_REQUESTS;
  };

  return function fixedWindowRateLimit(req, res, next) {
    const current = now();
    if (current - lastSweep > windowMs || windows.size > MAX_KEYS) {
      sweep(current);
    }

    const key = keyGenerator(req);
    const entry = windows.get(key);
    const limit = currentLimit();

    if (!entry || current - entry.startedAt > windowMs) {
      windows.set(key, { startedAt: current, count: 1 });
      return next();
    }

    entry.count += 1;
    if (entry.count > limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((windowMs - (current - entry.startedAt)) / 1000),
      );
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        message,
      });
    }
    return next();
  };
}

function resolveEnvMax() {
  const configured = Number(
    process.env.CALL_ICE_RATE_LIMIT || DEFAULT_MAX_REQUESTS,
  );
  return Number.isFinite(configured) && configured > 0
    ? Math.floor(configured)
    : DEFAULT_MAX_REQUESTS;
}

const callIceRateLimit = createFixedWindowRateLimiter({
  resolveMax: resolveEnvMax,
  message: "Too many ICE server requests",
});

export { DEFAULT_MAX_REQUESTS, DEFAULT_WINDOW_MS };
export default callIceRateLimit;
