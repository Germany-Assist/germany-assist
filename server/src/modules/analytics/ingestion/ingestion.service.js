import { Op } from "sequelize";
import db from "../../../database/index.js";
import { errorLogger } from "../../../utils/loggers.js";
import {
  resolveCountry,
  resolveRegion,
  resolveDevice,
  isBot,
  normalizeReferrer,
  parseUtm,
  hashUserAgent,
} from "../analytics.geo.js";
import {
  sanitizeEvent,
  isServerEvent,
  normalizeEventName,
  toUuid,
  MAX_EVENTS_PER_BATCH,
} from "./event.registry.js";
import {
  ANALYTICS_SCHEMA_VERSION,
  CONSENT_VERSION,
  EVENTS,
} from "../analytics.constants.js";
import { sanitizeAnalyticsPath } from "../pathSanitizer.js";

/**
 * Ingestion service.
 *
 * Privacy guarantees (enforced here, not just at the edge):
 * - Client events require an explicit `{ analytics: true }` consent flag.
 * - Bot user agents are dropped before anything is written.
 * - Only coarse `country` / `region` and a parsed `device` class are stored.
 *   The raw IP and the raw user agent are never passed to the database.
 * - Referrers are reduced to their origin and props are sanitised by the
 *   registry (forbidden PII keys removed, depth/array/string/byte caps).
 * - Per-anonymous-id daily volume is capped so one client cannot flood the
 *   event table. Excess events are dropped silently, never 4xx'd.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_OCCURRED_AT_SKEW_MS = 7 * DAY_MS;

const DAILY_EVENT_CAP = (() => {
  const raw = Number(process.env.ANALYTICS_DAILY_EVENT_CAP || 5000);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 5000;
})();

const toDate = (value, fallback = new Date()) => {
  const date = value ? new Date(value) : fallback;
  return Number.isNaN(date.getTime()) ? fallback : date;
};

const asUuid = (value) => (value && toUuid(value) ? value : null);

const isWithinWindow = (date, now = Date.now()) =>
  Math.abs(date.getTime() - now) <= MAX_OCCURRED_AT_SKEW_MS;

function normalizeUtm(utm) {
  if (!utm || typeof utm !== "object" || Array.isArray(utm)) return null;
  const read = (key) =>
    typeof utm[key] === "string" ? utm[key].slice(0, 160) : null;
  const normalized = {
    source: read("source"),
    medium: read("medium"),
    campaign: read("campaign"),
  };
  return Object.values(normalized).some(Boolean) ? normalized : null;
}

function extractUtm(props, referrer) {
  return normalizeUtm(props?.utm) || parseUtm(referrer);
}

function toRow(event, context = {}) {
  const utm = normalizeUtm(context.utm) || extractUtm(event.props, event.referrer);
  return {
    name: event.name,
    occurredAt: event.occurredAt,
    receivedAt: new Date(),
    anonymousId: context.anonId || null,
    sessionId: context.sessionId || null,
    userId: context.userId || null,
    country: context.country || null,
    region: context.region || null,
    locale: context.locale || null,
    path: sanitizeAnalyticsPath(event.path),
    referrer: normalizeReferrer(event.referrer),
    utmSource: utm?.source || null,
    utmMedium: utm?.medium || null,
    utmCampaign: utm?.campaign || null,
    device: context.device || null,
    props: event.props,
    schemaVersion: ANALYTICS_SCHEMA_VERSION,
  };
}

/**
 * Upsert a browsing session from its pageview events.
 * Sessions are best-effort: a failure here must never break event capture.
 */
async function touchSession({
  sessionId,
  anonId,
  userId,
  country,
  referrer,
  device,
  entryPath,
  exitPath,
  firstAt,
  lastAt,
  pageviewCount,
}) {
  if (!sessionId || !anonId) return;

  const safeEntryPath = sanitizeAnalyticsPath(entryPath);
  const safeExitPath = sanitizeAnalyticsPath(exitPath);

  const [session, created] = await db.AnalyticsSession.findOrCreate({
    where: { id: sessionId },
    defaults: {
      id: sessionId,
      anonymousId: anonId,
      userId: userId || null,
      startedAt: firstAt,
      endedAt: lastAt,
      entryPath: safeEntryPath,
      exitPath: safeExitPath,
      country: country || null,
      referrer: normalizeReferrer(referrer),
      utm: parseUtm(referrer),
      device: device || null,
      pageviews: Math.max(1, pageviewCount),
    },
  });

  if (created) return;

  const currentEndedAt = session.endedAt ? new Date(session.endedAt) : null;
  const endedAt =
    !currentEndedAt || lastAt > currentEndedAt ? lastAt : currentEndedAt;

  await session.update({
    endedAt,
    exitPath: safeExitPath || session.exitPath,
    pageviews: Number(session.pageviews || 0) + Math.max(1, pageviewCount),
    userId: userId || session.userId,
    country: session.country || country || null,
  });
}

/** Collapse pageview rows into one session touch per session id. */
function groupPageviews(rows) {
  const sessions = new Map();

  for (const row of rows) {
    if (row.name !== EVENTS.PAGE_VIEWED) continue;
    if (!row.sessionId || !row.anonymousId) continue;

    const existing = sessions.get(row.sessionId);
    if (!existing) {
      sessions.set(row.sessionId, {
        sessionId: row.sessionId,
        anonId: row.anonymousId,
        userId: row.userId,
        country: row.country,
        referrer: row.referrer,
        device: row.device,
        entryPath: row.path,
        exitPath: row.path,
        firstAt: row.occurredAt,
        lastAt: row.occurredAt,
        pageviewCount: 1,
      });
      continue;
    }

    existing.pageviewCount += 1;
    if (row.occurredAt < existing.firstAt) {
      existing.firstAt = row.occurredAt;
      existing.entryPath = row.path;
    }
    if (row.occurredAt >= existing.lastAt) {
      existing.lastAt = row.occurredAt;
      existing.exitPath = row.path;
    }
    if (row.userId) existing.userId = row.userId;
  }

  return [...sessions.values()];
}

function startOfUtcDay(date) {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  return start;
}

/**
 * Count events already stored today for one anonymous id.
 * Fails open: the cap is anti-abuse, not correctness.
 */
async function countAnonymousEventsToday(anonId, now = new Date()) {
  try {
    const start = startOfUtcDay(now);
    const end = new Date(start.getTime() + DAY_MS);
    return await db.AnalyticsEvent.count({
      where: {
        anonymousId: anonId,
        occurredAt: { [Op.gte]: start, [Op.lt]: end },
      },
    });
  } catch (error) {
    errorLogger("analytics: daily cap count failed", error);
    return 0;
  }
}

/** Apply the per-anonymous-id daily cap across a prepared batch. */
async function applyDailyCap(rows) {
  const anonIds = [
    ...new Set(rows.map((row) => row.anonymousId).filter(Boolean)),
  ];

  if (anonIds.length === 0) return rows;

  const remaining = new Map();
  for (const anonId of anonIds) {
    const used = await countAnonymousEventsToday(anonId);
    remaining.set(anonId, Math.max(0, DAILY_EVENT_CAP - used));
  }

  const allowed = [];
  for (const row of rows) {
    if (!row.anonymousId) {
      allowed.push(row);
      continue;
    }
    const left = remaining.get(row.anonymousId) ?? 0;
    if (left <= 0) continue;
    remaining.set(row.anonymousId, left - 1);
    allowed.push(row);
  }
  return allowed;
}

/**
 * Persist a batch of browser events. Requires `analytics` consent.
 *
 * @returns {Promise<{accepted: number, dropped?: number, reason?: string}>}
 * @see ingestion.controller.js — the caller always answers `204`.
 */
export async function recordClientEvents(req, events = [], options = {}) {
  try {
    if (process.env.ANALYTICS_ENABLED === "false") {
      return { accepted: 0, reason: "disabled" };
    }

    if (options.consent?.analytics !== true) {
      return { accepted: 0, reason: "no_consent" };
    }

    const userAgent = req?.headers?.["user-agent"] || "";
    if (isBot(userAgent)) {
      return { accepted: 0, reason: "bot" };
    }

    const country = resolveCountry(req);
    const region = resolveRegion(req);
    const device = resolveDevice(userAgent);
    const userId = req?.auth?.id || null;
    const locale =
      String(req?.headers?.["accept-language"] || "")
        .split(",")[0]
        .split(";")[0]
        .trim()
        .slice(0, 12) || null;

    const bodyAnonId = asUuid(options.anonId || options.anonymousId);
    const bodySessionId = asUuid(options.sessionId);

    const now = Date.now();
    const prepared = [];

    for (const raw of Array.isArray(events)
      ? events.slice(0, MAX_EVENTS_PER_BATCH)
      : []) {
      const event = sanitizeEvent(raw, { clientOnly: true });
      if (!event) continue;
      if (!isWithinWindow(event.occurredAt, now)) continue;

      prepared.push(
        toRow(event, {
          anonId: event.anonId || bodyAnonId,
          sessionId: event.sessionId || bodySessionId,
          userId,
          country,
          region,
          locale,
          device,
        }),
      );
    }

    if (prepared.length === 0) {
      return { accepted: 0, reason: "no_valid_events" };
    }

    const rows = await applyDailyCap(prepared);
    if (rows.length === 0) {
      return { accepted: 0, dropped: prepared.length, reason: "daily_cap" };
    }

    await db.AnalyticsEvent.bulkCreate(rows, { validate: false });

    for (const session of groupPageviews(rows)) {
      await touchSession(session).catch((error) =>
        errorLogger("analytics: session upsert failed", error),
      );
    }

    return {
      accepted: rows.length,
      dropped: prepared.length - rows.length,
    };
  } catch (error) {
    // Capture is best-effort. Never let a storage problem reach the browser.
    errorLogger("analytics: client event ingestion failed", error);
    return { accepted: 0, reason: "error" };
  }
}

/**
 * Compose the stored consent version from the version constant and an
 * optional purpose-text hash so both fit in the existing VARCHAR(24) column.
 */
export function composeConsentVersion(version, purposeHash = null) {
  const base = String(version || CONSENT_VERSION).trim().slice(0, 12) ||
    CONSENT_VERSION;
  const hash =
    typeof purposeHash === "string" &&
    /^[a-z0-9_-]{4,40}$/i.test(purposeHash)
      ? purposeHash.slice(0, 12)
      : "";
  return (hash ? `${base}:${hash}` : base).slice(0, 24);
}

/**
 * Record a consent decision. The latest row is authoritative; history is kept.
 * Only a salted hash of the user agent is stored, never the raw string.
 * `purposeHash` (when supplied by the client) is stored in the version column
 * alongside the version constant.
 */
export async function recordConsent(req, payload = {}, options = {}) {
  const modelDb = options?.db || db;
  const userAgent = req?.headers?.["user-agent"] || "";
  const row = await modelDb.AnalyticsConsent.create({
    anonymousId: asUuid(payload.anonId || payload.anonymousId),
    userId: req?.auth?.id || null,
    necessary: true,
    analytics: payload.analytics === true,
    marketing: payload.marketing === true,
    version: composeConsentVersion(payload.version, payload.purposeHash),
    userAgentHash: hashUserAgent(userAgent),
    country: resolveCountry(req),
  });
  return { recorded: true, id: row.id };
}

function buildServerRow(name, payload = {}) {
  const event = sanitizeEvent({
    name,
    path: payload.path,
    referrer: payload.referrer,
    occurredAt: payload.occurredAt,
    props: payload.props,
  });
  if (!event) return null;

  return toRow(event, {
    anonId: toUuid(payload.anonymousId || payload.anonId),
    sessionId: toUuid(payload.sessionId),
    userId: Number.isInteger(payload.userId) ? payload.userId : null,
    country: payload.country || null,
    region: payload.region || null,
    locale: payload.locale || null,
    device: payload.device || null,
    utm: payload.utm,
  });
}

/**
 * A user-linked server event is only allowed when the latest consent record
 * for that user says `analytics: true`. Pure helper for tests and callers.
 */
export function latestConsentAllowsAnalytics(consentRow) {
  return Boolean(consentRow && consentRow.analytics === true);
}

/**
 * Look up the latest consent row for a user. Fails closed: lookup errors are
 * logged without the user's data and return `false`, so an un-consented
 * user-linked event can never be written.
 */
export async function hasActiveAnalyticsConsent(userId, options = {}) {
  if (!Number.isInteger(userId)) return false;
  const modelDb = options?.db || db;
  try {
    const latest = await modelDb.AnalyticsConsent.findOne({
      where: { userId },
      order: [["id", "DESC"]],
      attributes: ["id", "analytics"],
    });
    return latestConsentAllowsAnalytics(latest);
  } catch (error) {
    errorLogger("analytics: consent lookup failed", error);
    return false;
  }
}

/**
 * Fire-and-forget emitter for authoritative business facts.
 *
 * Only names in `SERVER_EVENTS` are accepted. User-linked events are gated on
 * an active (latest row `analytics === true`) consent record for that user;
 * without consent the event is dropped with `{ accepted: 0, reason: "no_consent" }`.
 * Aggregate events without a `userId` are allowed. The function never throws
 * and never returns a rejecting promise, so domain code can call it without
 * awaiting and without a try/catch.
 *
 * `options.db` injects a model container for tests.
 *
 * @example recordServerEvent(EVENTS.ORDER_COMPLETED, { userId, props: { order_id } })
 */
export function recordServerEvent(name, payload = {}, options = {}) {
  try {
    const normalized = normalizeEventName(name);
    if (!isServerEvent(normalized)) {
      errorLogger(`analytics: rejected unknown server event "${normalized}"`);
      return Promise.resolve({ accepted: 0, reason: "unknown_event" });
    }

    const row = buildServerRow(normalized, payload);
    if (!row) return Promise.resolve({ accepted: 0, reason: "invalid_event" });

    const modelDb = options?.db || db;
    const write = async () => {
      if (Number.isInteger(row.userId)) {
        const allowed = await hasActiveAnalyticsConsent(row.userId, {
          db: modelDb,
        });
        if (!allowed) return { accepted: 0, reason: "no_consent" };
      }
      await modelDb.AnalyticsEvent.create(row, { validate: false });
      return { accepted: 1 };
    };

    return write().catch((error) => {
      errorLogger(`analytics: failed to record ${normalized}`, error);
      return { accepted: 0, reason: "error" };
    });
  } catch (error) {
    errorLogger("analytics: recordServerEvent failed", error);
    return Promise.resolve({ accepted: 0, reason: "error" });
  }
}

/**
 * Bulk variant of `recordServerEvent`. Accepts either `{ name, ...payload }`
 * objects or `[name, payload]` tuples. Invalid entries are skipped and
 * un-consented user-linked rows are dropped.
 */
export function recordServerEvents(items = [], options = {}) {
  try {
    const rows = [];

    for (const item of Array.isArray(items) ? items : []) {
      let name;
      let payload;

      if (Array.isArray(item)) {
        name = item[0];
        payload = item[1] || {};
      } else if (item && typeof item === "object") {
        const { name: itemName, ...rest } = item;
        name = itemName;
        payload = rest;
      } else {
        continue;
      }

      const normalized = normalizeEventName(name);
      if (!isServerEvent(normalized)) continue;

      const row = buildServerRow(normalized, payload);
      if (row) rows.push(row);
    }

    if (rows.length === 0) {
      return Promise.resolve({ accepted: 0, reason: "no_valid_events" });
    }

    const modelDb = options?.db || db;
    const write = async () => {
      const consentCache = new Map();
      const allowedRows = [];
      let droppedForConsent = 0;

      for (const row of rows) {
        if (Number.isInteger(row.userId)) {
          if (!consentCache.has(row.userId)) {
            consentCache.set(
              row.userId,
              await hasActiveAnalyticsConsent(row.userId, { db: modelDb }),
            );
          }
          if (!consentCache.get(row.userId)) {
            droppedForConsent += 1;
            continue;
          }
        }
        allowedRows.push(row);
      }

      if (allowedRows.length === 0) {
        return {
          accepted: 0,
          reason: droppedForConsent > 0 ? "no_consent" : "no_valid_events",
        };
      }

      await modelDb.AnalyticsEvent.bulkCreate(allowedRows, { validate: false });
      return {
        accepted: allowedRows.length,
        ...(droppedForConsent > 0
          ? { dropped: droppedForConsent, reason: "no_consent" }
          : {}),
      };
    };

    return write().catch((error) => {
      errorLogger("analytics: bulk server event insert failed", error);
      return { accepted: 0, reason: "error" };
    });
  } catch (error) {
    errorLogger("analytics: recordServerEvents failed", error);
    return Promise.resolve({ accepted: 0, reason: "error" });
  }
}

export default {
  recordClientEvents,
  recordConsent,
  recordServerEvent,
  recordServerEvents,
  hasActiveAnalyticsConsent,
  latestConsentAllowsAnalytics,
  composeConsentVersion,
};
