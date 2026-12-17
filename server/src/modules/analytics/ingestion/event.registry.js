import { validate as uuidValidate } from "uuid";
import {
  CLIENT_EVENTS,
  SERVER_EVENTS,
  FORBIDDEN_PROP_KEYS,
  ANALYTICS_SCHEMA_VERSION,
} from "../analytics.constants.js";
import {
  sanitizeAnalyticsPath,
  MAX_ANALYTICS_PATH_LENGTH,
} from "../pathSanitizer.js";

/**
 * Event registry: the single allow-list for event names, plus prop sanitation.
 *
 * Privacy guarantees:
 * - Only names listed in `CLIENT_EVENTS` / `SERVER_EVENTS` survive; anything
 *   unknown is rejected rather than stored under a wildcard.
 * - Props are recursively sanitised: forbidden PII keys are dropped at every
 *   depth, nesting is capped, arrays are capped and strings are truncated.
 * - The serialised props payload is capped at `MAX_PROPS_BYTES` (4 KB). A
 *   payload that still exceeds the budget is replaced by `{ truncated: true }`
 *   so we never persist unbounded blobs.
 * - `anonymousId` / `sessionId` are only kept when they are valid UUIDs, and
 *   no IP address or raw user agent is ever part of an event.
 */

export const MAX_PROPS_BYTES = 4096;
export const MAX_STRING = 500;
export const MAX_PATH_LENGTH = MAX_ANALYTICS_PATH_LENGTH;
export const MAX_REFERRER_LENGTH = 500;
export const MAX_EVENT_NAME_LENGTH = 80;
export const MAX_PROPS_DEPTH = 3;
export const MAX_ARRAY_LENGTH = 50;
export const MAX_EVENTS_PER_BATCH = 50;

const normalizeKey = (key) =>
  String(key)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const FORBIDDEN_KEYS = new Set(FORBIDDEN_PROP_KEYS.map(normalizeKey));

/** Trim, lower-case and length-cap a raw event name. */
export function normalizeEventName(name) {
  if (typeof name !== "string") return "";
  return name.trim().toLowerCase().slice(0, MAX_EVENT_NAME_LENGTH);
}

export function isKnownEvent(name) {
  const normalized = normalizeEventName(name);
  return CLIENT_EVENTS.has(normalized) || SERVER_EVENTS.has(normalized);
}

export function isClientEvent(name) {
  return CLIENT_EVENTS.has(normalizeEventName(name));
}

export function isServerEvent(name) {
  return SERVER_EVENTS.has(normalizeEventName(name));
}

/** A valid v1/v3/v4/v5 UUID, or `null`. Never throws. */
export function toUuid(value) {
  if (typeof value !== "string") return null;
  return uuidValidate(value) ? value : null;
}

function isPlainObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function isForbiddenKey(key) {
  return FORBIDDEN_KEYS.has(normalizeKey(key));
}

const isPathPropKey = (key) => normalizeKey(key).endsWith("path");

function sanitizeValue(value, depth = 0, key = "") {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "string") {
    if (isPathPropKey(key)) {
      const sanitizedPath = sanitizeAnalyticsPath(value);
      return sanitizedPath ? sanitizedPath.slice(0, MAX_STRING) : undefined;
    }
    return value.slice(0, MAX_STRING);
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === "boolean") return value;
  if (depth >= MAX_PROPS_DEPTH) return undefined;
  if (Array.isArray(value)) {
    return value
      .slice(0, MAX_ARRAY_LENGTH)
      .map((item) => sanitizeValue(item, depth + 1, key));
  }
  if (typeof value === "object") {
    const out = {};
    for (const [itemKey, item] of Object.entries(value)) {
      if (isForbiddenKey(itemKey)) continue;
      // Keys that look like internals are not part of the public contract.
      if (String(itemKey).startsWith("_")) continue;
      const sanitized = sanitizeValue(item, depth + 1, itemKey);
      if (sanitized !== undefined) out[itemKey] = sanitized;
    }
    return out;
  }
  return undefined;
}

/**
 * Strip forbidden keys and cap depth/array/string/byte size.
 * Always returns a plain object.
 */
export function sanitizeProps(props = {}) {
  if (!isPlainObject(props)) return {};
  const clean = sanitizeValue(props) || {};
  let serialized;
  try {
    serialized = JSON.stringify(clean);
  } catch {
    return {};
  }
  if (Buffer.byteLength(serialized, "utf8") > MAX_PROPS_BYTES) {
    return { truncated: true };
  }
  return clean;
}

function toSafeDate(value, fallback = new Date()) {
  const date = value ? new Date(value) : fallback;
  return Number.isNaN(date.getTime()) ? fallback : date;
}

/**
 * Normalise one raw event into the persisted envelope.
 *
 * @param {object} event raw event from the browser or a server emitter.
 * @param {object} [options]
 * @param {boolean} [options.clientOnly=false] reject server-authoritative names.
 * @returns {object|null} `null` when the event is unknown or malformed.
 */
export function sanitizeEvent(event = {}, options = {}) {
  const { clientOnly = false } = options;
  if (!isPlainObject(event)) return null;

  const name = normalizeEventName(event.name);
  if (!isKnownEvent(name)) return null;
  if (clientOnly && !isClientEvent(name)) return null;

  return {
    name,
    path:
      typeof event.path === "string"
        ? sanitizeAnalyticsPath(event.path)?.slice(0, MAX_PATH_LENGTH) || null
        : null,
    referrer:
      typeof event.referrer === "string"
        ? event.referrer.slice(0, MAX_REFERRER_LENGTH)
        : null,
    anonId: toUuid(event.anonId || event.anonymousId),
    sessionId: toUuid(event.sessionId),
    occurredAt: toSafeDate(event.occurredAt),
    props: sanitizeProps(event.props || {}),
    schemaVersion: Number(event.schemaVersion || ANALYTICS_SCHEMA_VERSION),
  };
}

export { sanitizeAnalyticsPath };

export default {
  isKnownEvent,
  isClientEvent,
  isServerEvent,
  normalizeEventName,
  toUuid,
  sanitizeProps,
  sanitizeEvent,
  sanitizeAnalyticsPath,
  MAX_PROPS_BYTES,
  MAX_EVENTS_PER_BATCH,
};
