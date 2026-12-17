import { validate as uuidValidate } from "uuid";
import {
  isClientEvent,
  normalizeEventName,
  MAX_EVENTS_PER_BATCH,
  MAX_PATH_LENGTH,
  MAX_PROPS_BYTES,
} from "./event.registry.js";

/**
 * Request validators for the public analytics capture endpoints.
 *
 * Contract:
 * - Both functions are pure and never throw; they return `{ ok, errors }`.
 * - `errors` contains short, PII-free developer strings such as
 *   `"events[2].name"` so a bad caller can be debugged without echoing the
 *   offending value back into logs.
 * - `collect` is intentionally strict: invalid batches are dropped by the
 *   controller with a `204`, never a 4xx, because browsers send beacons.
 * - `consent` is a real user action and may return a 400 for bad input.
 */

const MAX_OCCURRED_AT_SKEW_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_CONSENT_VERSION_LENGTH = 24;
const MAX_PURPOSE_HASH_LENGTH = 64;
const MAX_ERRORS = 25;

const isPlainObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isUuid = (value) => typeof value === "string" && uuidValidate(value);

const byteLength = (value) => {
  try {
    return Buffer.byteLength(JSON.stringify(value), "utf8");
  } catch {
    return Number.POSITIVE_INFINITY;
  }
};

function pushError(errors, message) {
  if (errors.length < MAX_ERRORS) errors.push(message);
  else if (errors.length === MAX_ERRORS) errors.push("too_many_errors");
}

function validateIdentifiers(source, prefix, errors) {
  const anonId = source?.anonId ?? source?.anonymousId;
  if (anonId !== undefined && anonId !== null && !isUuid(anonId)) {
    pushError(errors, `${prefix}anonId`);
  }
  if (
    source?.sessionId !== undefined &&
    source?.sessionId !== null &&
    !isUuid(source.sessionId)
  ) {
    pushError(errors, `${prefix}sessionId`);
  }
}

function validateEvent(event, index, now, errors) {
  const prefix = `events[${index}]`;
  if (!isPlainObject(event)) {
    pushError(errors, prefix);
    return;
  }

  const name = normalizeEventName(event.name);
  if (!name || !isClientEvent(name)) {
    pushError(errors, `${prefix}.name`);
  }

  if (event.path !== undefined && event.path !== null) {
    if (typeof event.path !== "string") {
      pushError(errors, `${prefix}.path`);
    } else if (event.path.length > MAX_PATH_LENGTH) {
      pushError(errors, `${prefix}.path_length`);
    }
  }

  if (event.props !== undefined && event.props !== null) {
    if (!isPlainObject(event.props)) {
      pushError(errors, `${prefix}.props`);
    } else if (byteLength(event.props) > MAX_PROPS_BYTES) {
      pushError(errors, `${prefix}.props_size`);
    }
  }

  if (event.occurredAt !== undefined && event.occurredAt !== null) {
    const occurredAt = new Date(event.occurredAt);
    if (Number.isNaN(occurredAt.getTime())) {
      pushError(errors, `${prefix}.occurredAt`);
    } else if (Math.abs(occurredAt.getTime() - now) > MAX_OCCURRED_AT_SKEW_MS) {
      pushError(errors, `${prefix}.occurredAt_window`);
    }
  }

  validateIdentifiers(event, `${prefix}.`, errors);
}

/**
 * Validate a `POST /api/analytics/collect` body.
 *
 * @param {unknown} body raw parsed request body.
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateCollectBody(body) {
  const errors = [];

  if (!isPlainObject(body)) {
    return { ok: false, errors: ["body"] };
  }

  if (!Array.isArray(body.events)) {
    return { ok: false, errors: ["events"] };
  }

  if (
    body.events.length < 1 ||
    body.events.length > MAX_EVENTS_PER_BATCH
  ) {
    pushError(errors, "events_length");
  }

  const now = Date.now();
  body.events.slice(0, MAX_EVENTS_PER_BATCH).forEach((event, index) => {
    validateEvent(event, index, now, errors);
  });

  if (body.consent !== undefined && body.consent !== null) {
    if (!isPlainObject(body.consent)) {
      pushError(errors, "consent");
    } else if (
      body.consent.analytics !== undefined &&
      typeof body.consent.analytics !== "boolean"
    ) {
      pushError(errors, "consent.analytics");
    }
  }

  validateIdentifiers(body, "", errors);

  return { ok: errors.length === 0, errors };
}

/**
 * Validate a `POST /api/analytics/consent` body.
 *
 * @param {unknown} body raw parsed request body.
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateConsentBody(body) {
  const errors = [];

  if (!isPlainObject(body)) {
    return { ok: false, errors: ["body"] };
  }

  if (typeof body.analytics !== "boolean") {
    pushError(errors, "analytics");
  }
  if (body.marketing !== undefined && typeof body.marketing !== "boolean") {
    pushError(errors, "marketing");
  }

  if (body.anonId !== undefined && body.anonId !== null) {
    if (!isUuid(body.anonId)) pushError(errors, "anonId");
  }

  if (body.version !== undefined && body.version !== null) {
    if (typeof body.version !== "string") {
      pushError(errors, "version");
    } else if (body.version.length > MAX_CONSENT_VERSION_LENGTH) {
      pushError(errors, "version_length");
    }
  }

  if (body.purposeHash !== undefined && body.purposeHash !== null) {
    if (typeof body.purposeHash !== "string") {
      pushError(errors, "purposeHash");
    } else if (body.purposeHash.length > MAX_PURPOSE_HASH_LENGTH) {
      pushError(errors, "purposeHash_length");
    } else if (!/^[a-z0-9_-]+$/i.test(body.purposeHash)) {
      pushError(errors, "purposeHash_format");
    }
  }

  return { ok: errors.length === 0, errors };
}

export const VALIDATION_LIMITS = Object.freeze({
  maxEventsPerBatch: MAX_EVENTS_PER_BATCH,
  maxPathLength: MAX_PATH_LENGTH,
  maxPropsBytes: MAX_PROPS_BYTES,
  maxOccurredAtSkewMs: MAX_OCCURRED_AT_SKEW_MS,
  maxConsentVersionLength: MAX_CONSENT_VERSION_LENGTH,
  maxPurposeHashLength: MAX_PURPOSE_HASH_LENGTH,
});

export default { validateCollectBody, validateConsentBody };
