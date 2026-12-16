import crypto from "node:crypto";
import redis from "../configs/redis.js";
import { errorLogger } from "../utils/loggers.js";

/**
 * Shared fixed-window rate-limit core for authentication and upload routes.
 *
 * - Production/staging use the shared Redis instance (fixed window via an
 *   atomic INCR + PEXPIRE Lua script) so limits survive app restarts and are
 *   shared across replicas.
 * - Test/development (fake Redis) and any Redis outage/timeout fall back to a
 *   bounded in-memory table. The fallback fails open: a rate limiter must never
 *   lock users out of login just because Redis is briefly unavailable.
 * - Keys are SHA-256 digests of the client IP / normalized account identifier /
 *   opaque token. Raw emails, IPs and tokens are never written to Redis or kept
 *   in the fallback map.
 * - Every limiter can be tuned or disabled through environment variables; see
 *   `authRateLimit.js` and `uploadRateLimit.js` for the variable names.
 */

const MAX_MEMORY_KEYS = 10_000;
const MEMORY_SWEEP_INTERVAL_MS = 60_000;
const DEFAULT_REDIS_TIMEOUT_MS = 500;

const memoryWindows = new Map();
let lastMemorySweep = 0;
let lastRedisErrorLog = 0;

const FIXED_WINDOW_SCRIPT = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
local ttl = redis.call('PTTL', KEYS[1])
if ttl < 0 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return {current, ttl}
`;

function positiveInt(raw, fallback) {
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

export function envInt(name, fallback) {
  return positiveInt(process.env[name], fallback);
}

export function envSeconds(name, fallbackSeconds) {
  return positiveInt(process.env[name], fallbackSeconds);
}

export function envBool(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === null || raw === "") return fallback;
  return !["0", "false", "off", "no"].includes(String(raw).trim().toLowerCase());
}

export function normalizeAccountIdentifier(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function hashRateLimitValue(value) {
  return crypto
    .createHash("sha256")
    .update(String(value))
    .digest("hex")
    .slice(0, 32);
}

export function buildRateLimitKey(action, scope, rawValue) {
  return `rl:${action}:${scope}:${hashRateLimitValue(rawValue)}`;
}

export function resolveClientIp(req) {
  return req.ip || req.socket?.remoteAddress || "unknown";
}

function sweepMemory(now, force = false) {
  if (
    !force &&
    now - lastMemorySweep < MEMORY_SWEEP_INTERVAL_MS &&
    memoryWindows.size <= MAX_MEMORY_KEYS
  ) {
    return;
  }
  for (const [key, entry] of memoryWindows) {
    if (entry.resetAt <= now) memoryWindows.delete(key);
  }
  // Bound the table under IP/account churn even within one window.
  while (memoryWindows.size > MAX_MEMORY_KEYS) {
    const oldest = memoryWindows.keys().next();
    if (oldest.done) break;
    memoryWindows.delete(oldest.value);
  }
  lastMemorySweep = now;
}

function consumeMemoryCounter(key, windowMs, now) {
  sweepMemory(now, memoryWindows.size > MAX_MEMORY_KEYS);
  let entry = memoryWindows.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowMs };
    // Re-insert so insertion order reflects the newest window.
    if (memoryWindows.has(key)) memoryWindows.delete(key);
    memoryWindows.set(key, entry);
  }
  entry.count += 1;
  return { count: entry.count, ttlMs: Math.max(0, entry.resetAt - now) };
}

function redisTimeoutMs() {
  return positiveInt(
    process.env.RATE_LIMIT_REDIS_TIMEOUT_MS,
    DEFAULT_REDIS_TIMEOUT_MS,
  );
}

function withTimeout(promise, timeoutMs) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("rate limiter redis timeout")),
      timeoutMs,
    );
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function logRedisFallback(error) {
  const now = Date.now();
  if (now - lastRedisErrorLog < 60_000) return;
  lastRedisErrorLog = now;
  errorLogger(
    "Auth/upload rate limiter falling back to in-memory counters:",
    error?.message || error,
  );
}

async function consumeRedisCounter(client, key, windowMs) {
  if (
    !client ||
    client.fake === true ||
    client.status !== "ready" ||
    typeof client.eval !== "function"
  ) {
    return null;
  }
  try {
    const result = await withTimeout(
      client.eval(FIXED_WINDOW_SCRIPT, 1, key, String(windowMs)),
      redisTimeoutMs(),
    );
    if (!Array.isArray(result) || result.length < 2) return null;
    const count = Number(result[0]);
    const ttlMs = Number(result[1]);
    if (!Number.isFinite(count)) return null;
    return {
      count,
      ttlMs: Number.isFinite(ttlMs) && ttlMs > 0 ? ttlMs : windowMs,
    };
  } catch (error) {
    logRedisFallback(error);
    return null;
  }
}

async function consumeCounter(
  key,
  windowMs,
  { redisClient, now, forceMemory = false },
) {
  if (!forceMemory) {
    const redisResult = await consumeRedisCounter(
      redisClient,
      key,
      windowMs,
    );
    if (redisResult) return redisResult;
  }
  return consumeMemoryCounter(key, windowMs, now);
}

function resolveRuleValue(value) {
  return typeof value === "function" ? value() : value;
}

/**
 * Build an Express rate-limit middleware.
 *
 * @param {object} options
 * @param {string} options.action - Namespace included in hashed Redis keys.
 * @param {Array<{scope: "ip"|"account", limit: number|Function, windowMs: number|Function}>} options.rules
 * @param {(req: import("express").Request) => string|number|null|undefined} [options.resolveAccount]
 * @param {string} [options.message]
 * @param {() => boolean} [options.enabled]
 * @param {object} [options.redisClient] - ioredis-compatible client (defaults to shared config client).
 * @param {boolean} [options.forceMemory] - Skip Redis (used by tests).
 */
export function createRateLimitMiddleware({
  action,
  rules,
  resolveAccount,
  message = "Too many requests. Please try again later.",
  enabled,
  redisClient = redis,
  forceMemory = false,
}) {
  if (!action) throw new Error("rate limit action is required");
  if (!Array.isArray(rules) || rules.length === 0) {
    throw new Error("rate limit rules are required");
  }

  return async function rateLimit(req, res, next) {
    try {
      if (enabled && !enabled(req)) return next();

      const now = Date.now();
      const checks = [];

      for (const rule of rules) {
        const rawValue =
          rule.scope === "account"
            ? resolveAccount?.(req)
            : resolveClientIp(req);
        if (
          rawValue === undefined ||
          rawValue === null ||
          String(rawValue).trim() === ""
        ) {
          continue;
        }
        const limit = Number(resolveRuleValue(rule.limit));
        const windowMs = Number(resolveRuleValue(rule.windowMs));
        if (
          !Number.isFinite(limit) ||
          limit <= 0 ||
          !Number.isFinite(windowMs) ||
          windowMs <= 0
        ) {
          continue;
        }
        checks.push({
          key: buildRateLimitKey(
            action,
            rule.scope,
            String(rawValue).trim(),
          ),
          limit: Math.floor(limit),
          windowMs: Math.floor(windowMs),
        });
      }

      if (checks.length === 0) return next();

      const results = await Promise.all(
        checks.map((check) =>
          consumeCounter(check.key, check.windowMs, {
            redisClient,
            now,
            forceMemory,
          }),
        ),
      );

      let retryAfterSeconds = 0;
      for (let index = 0; index < checks.length; index += 1) {
        if (results[index].count > checks[index].limit) {
          const seconds = Math.max(1, Math.ceil(results[index].ttlMs / 1000));
          if (seconds > retryAfterSeconds) retryAfterSeconds = seconds;
        }
      }

      if (retryAfterSeconds > 0) {
        res.setHeader("Retry-After", String(retryAfterSeconds));
        return res.status(429).json({ success: false, message });
      }

      return next();
    } catch (error) {
      // Fail open: a limiter bug/outage must not make auth unavailable.
      logRedisFallback(error);
      return next();
    }
  };
}

/**
 * Test helper: clear the in-memory fallback counters between test cases.
 */
export function resetRateLimitMemoryStore() {
  memoryWindows.clear();
  lastMemorySweep = 0;
  lastRedisErrorLog = 0;
}

export const RATE_LIMIT_FIXED_WINDOW_SCRIPT = FIXED_WINDOW_SCRIPT;

/**
 * Counter helpers used by auth token/2FA attempt caps and event-email
 * throttling. They share the same Redis/memory store as the route limiters so
 * resetRateLimitMemoryStore()/resetRateLimitState() clear everything in tests.
 */
export const hashRateLimitPart = hashRateLimitValue;
export const normalizeEmail = normalizeAccountIdentifier;
export const clientIpKey = resolveClientIp;

export async function consumeFixedWindow({ key, limit, windowMs }) {
  const windowLength = Math.max(1, Math.floor(Number(windowMs) || 1));
  const max = Number(limit);
  const entry = await consumeCounter(key, windowLength, {
    redisClient: redis,
    now: Date.now(),
  });
  return {
    allowed: entry.count <= max,
    count: entry.count,
    remaining: Math.max(max - entry.count, 0),
    retryAfterSeconds: Math.max(1, Math.ceil(entry.ttlMs / 1000)),
  };
}

export async function incrementCounter(key, windowMs) {
  return consumeFixedWindow({
    key,
    limit: Number.MAX_SAFE_INTEGER,
    windowMs,
  });
}

export async function getCounter(key) {
  if (
    redis &&
    redis.fake !== true &&
    redis.status === "ready" &&
    typeof redis.get === "function"
  ) {
    try {
      const value = await withTimeout(redis.get(key), redisTimeoutMs());
      const count = Number(value || 0);
      if (Number.isFinite(count)) return count;
    } catch {
      // Fall back to the in-memory table.
    }
  }
  const entry = memoryWindows.get(key);
  if (!entry || entry.resetAt <= Date.now()) return 0;
  return entry.count;
}

export async function clearCounter(key) {
  memoryWindows.delete(key);
  if (
    redis &&
    redis.fake !== true &&
    redis.status === "ready" &&
    typeof redis.del === "function"
  ) {
    try {
      await withTimeout(redis.del(key), redisTimeoutMs());
    } catch {
      // Best effort; TTL expiry still removes the key.
    }
  }
}

export function resetRateLimitState() {
  resetRateLimitMemoryStore();
}

/**
 * Generic multi-rule limiter used by public event registration and other
 * non-auth endpoints that need per-email/per-event budgets in addition to IP.
 * Each rule: { key(req), limit, windowMs, message?, name?, skip? }.
 */
export function createRateLimit(rules, options = {}) {
  const list = Array.isArray(rules) ? rules : [rules];
  return async function rateLimitMiddleware(req, res, next) {
    try {
      for (const rule of list) {
        if (rule.skip?.(req)) continue;
        const identifier = rule.key?.(req);
        if (!identifier) continue;
        const name = rule.name || "limit";
        const limit =
          typeof rule.limit === "function" ? rule.limit() : rule.limit;
        const windowMs =
          typeof rule.windowMs === "function" ? rule.windowMs() : rule.windowMs;
        const result = await consumeFixedWindow({
          key: `${name}:${limit}:${windowMs}:${hashRateLimitPart(identifier)}`,
          limit,
          windowMs,
        });
        if (!result.allowed) {
          res.setHeader("Retry-After", String(result.retryAfterSeconds));
          return res.status(rule.statusCode || 429).json({
            success: false,
            message:
              rule.message ||
              options.message ||
              "Too many requests. Please try again later.",
          });
        }
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
