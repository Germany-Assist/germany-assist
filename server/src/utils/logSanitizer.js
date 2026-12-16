/**
 * Centralized redaction helpers for request URLs, error messages and
 * observability payloads. Keep these conservative: logging is best-effort
 * and must never become a second credential store.
 */

export const REDACTED = "[redacted]";

const SAFE_METADATA_KEYS = [
  "requestId",
  "statusCode",
  "socketId",
  "event",
  "errorName",
];

const SENSITIVE_KEY_FRAGMENTS = [
  "authorization",
  "cookie",
  "password",
  "passwd",
  "token",
  "secret",
  "credential",
  "api_key",
  "apikey",
  "session",
  "jwt",
  "otp",
  "totp",
];

const NON_SECRET_CODE_KEYS = new Set([
  "statuscode",
  "httpcode",
  "errorcode",
  "exitcode",
]);

export function isSensitiveKey(key) {
  const normalized = String(key || "")
    .toLowerCase()
    .replace(/[\s-]/g, "_");
  if (!normalized) return false;
  if (NON_SECRET_CODE_KEYS.has(normalized)) return false;
  if (normalized === "code" || normalized.endsWith("_code")) return true;
  return SENSITIVE_KEY_FRAGMENTS.some((fragment) =>
    normalized.includes(fragment),
  );
}

/**
 * Strip credentials, bearer tokens, JWTs and token query parameters from
 * free-form text before it reaches logs or Sentry.
 */
export function sanitizeText(value) {
  if (value === null || value === undefined) return value;
  let text = String(value);

  // Authorization headers or accidental "Bearer <token>" strings.
  text = text.replace(
    /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi,
    `$1 ${REDACTED}`,
  );

  // JWTs (access tokens, refresh tokens, media tokens, reset tokens, etc.).
  text = text.replace(
    /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,
    REDACTED,
  );

  // Tokenized URLs in request paths.
  text = text
    .replace(
      /(\/api\/media\/attachment\/)[^/?#\s"']+/gi,
      `$1${REDACTED}`,
    )
    .replace(/(\/api\/team\/join\/)[^/?#\s"']+/gi, `$1${REDACTED}`)
    .replace(/(\/join\/team\/)[^/?#\s"']+/gi, `$1${REDACTED}`);

  // Sensitive query string parameters in URLs or log messages.
  text = text.replace(
    /([?&](?:token|code|access_token|refresh_token|reset_token|verification_token|invite|secret|password|credential|auth|authorization|key|api_key)=)([^&#\s"'<>]+)/gi,
    `$1${REDACTED}`,
  );

  // JSON-like sensitive fields ("password":"...").
  text = text.replace(
    /(["'])(password|newPassword|oldPassword|token|accessToken|refreshToken|secret|authorization|cookie|credential|apiKey|code)\1(\s*:\s*)(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[^,}\s]+)/gi,
    `$1$2$1$3"${REDACTED}"`,
  );

  // key=value / key: value fragments (e.g. accidental object stringification).
  text = text.replace(
    /\b(password|newPassword|oldPassword|token|accessToken|refreshToken|secret|authorization|cookie|credential|apiKey|code)\b(\s*[:=]\s*)(?!(?:Bearer|Basic)\b)("[^"]*"|'[^']*'|[^\s,;}&]+)/gi,
    `$1$2${REDACTED}`,
  );

  return text;
}

/**
 * Redact request path tokens and strip query strings/fragments for HTTP logs.
 */
export function redactRequestUrl(rawUrl) {
  const raw = String(rawUrl || "");
  const pathOnly = raw.split(/[?#]/, 1)[0] || "/";
  return pathOnly
    .replace(/^(\/api\/media\/attachment\/)[^/]+/i, `$1${REDACTED}`)
    .replace(/^(\/api\/team\/join\/)[^/]+/i, `$1${REDACTED}`)
    .replace(/^(\/join\/team\/)[^/]+/i, `$1${REDACTED}`);
}

/**
 * Error messages from legacy express-validator calls may contain a JSON
 * serialization of the raw validation result (including submitted values).
 * Strip values and scrub free-form secrets.
 */
export function sanitizeErrorMessage(message) {
  if (message === null || message === undefined) return "";
  if (typeof message === "string") {
    const trimmed = message.trim();
    if (
      (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
      (trimmed.startsWith("{") && trimmed.endsWith("}"))
    ) {
      try {
        const parsed = JSON.parse(trimmed);
        return sanitizeText(JSON.stringify(stripValidationValues(parsed)));
      } catch {
        // Not JSON; fall through to text sanitization.
      }
    }
    return sanitizeText(message);
  }
  if (message instanceof Error) return sanitizeErrorMessage(message.message);
  return sanitizeText(String(message));
}

function stripValidationValues(value) {
  if (Array.isArray(value)) return value.map(stripValidationValues);
  if (value && typeof value === "object") {
    const result = {};
    for (const [key, entry] of Object.entries(value)) {
      if (key === "value" || isSensitiveKey(key)) continue;
      result[key] = stripValidationValues(entry);
    }
    return result;
  }
  return value;
}

export function isSafeScalar(value) {
  return (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  );
}

/**
 * Pick only allowlisted scalar metadata. Arbitrary objects/arrays (request
 * bodies, headers, user records, ...) are intentionally dropped.
 */
export function pickSafeMetadata(...sources) {
  const metadata = {};
  for (const source of sources) {
    if (!source || typeof source !== "object" || source instanceof Error) {
      continue;
    }
    for (const key of SAFE_METADATA_KEYS) {
      if (metadata[key] !== undefined) continue;
      const value = source[key];
      if (!isSafeScalar(value)) continue;
      metadata[key] =
        typeof value === "string" ? sanitizeText(value) : value;
    }
  }
  return metadata;
}

/**
 * Deeply scrub sensitive keys and token-bearing strings from a plain object.
 * Used for Sentry's extra/contexts/breadcrumbs before transport.
 */
export function scrubSensitiveData(
  value,
  { maxDepth = 8, seen = new WeakSet() } = {},
) {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return sanitizeText(value);
  if (typeof value !== "object") return value;

  if (maxDepth <= 0) return "[truncated]";
  if (seen.has(value)) return "[circular]";
  seen.add(value);

  if (value instanceof Error) {
    return {
      name: value.name,
      message: sanitizeErrorMessage(value.message),
    };
  }

  if (Array.isArray(value)) {
    return value
      .slice(0, 50)
      .map((item) =>
        scrubSensitiveData(item, { maxDepth: maxDepth - 1, seen }),
      );
  }

  const result = {};
  for (const [key, entry] of Object.entries(value)) {
    if (isSensitiveKey(key)) {
      result[key] = REDACTED;
    } else {
      result[key] = scrubSensitiveData(entry, {
        maxDepth: maxDepth - 1,
        seen,
      });
    }
  }
  return result;
}

/**
 * Sentry beforeSend scrubber: drop request data / IP addresses and scrub any
 * sensitive keys or token strings from extra, contexts and breadcrumbs.
 */
export function scrubSentryEvent(event) {
  if (!event || typeof event !== "object") return event;

  delete event.request;

  if (event.user && typeof event.user === "object") {
    delete event.user.ip_address;
    for (const key of Object.keys(event.user)) {
      if (isSensitiveKey(key)) delete event.user[key];
    }
  }

  if (event.extra && typeof event.extra === "object") {
    event.extra = scrubSensitiveData(event.extra);
  }
  if (event.contexts && typeof event.contexts === "object") {
    event.contexts = scrubSensitiveData(event.contexts);
  }
  if (event.tags && typeof event.tags === "object") {
    event.tags = scrubSensitiveData(event.tags);
  }
  if (event.breadcrumbs && typeof event.breadcrumbs === "object") {
    event.breadcrumbs = scrubSensitiveData(event.breadcrumbs);
  }
  if (typeof event.message === "string") {
    event.message = sanitizeErrorMessage(event.message);
  }
  if (typeof event.transaction === "string") {
    event.transaction = sanitizeText(event.transaction);
  }
  if (typeof event.logentry?.message === "string") {
    event.logentry.message = sanitizeErrorMessage(event.logentry.message);
  }
  if (Array.isArray(event.exception?.values)) {
    for (const exception of event.exception.values) {
      if (typeof exception?.value === "string") {
        exception.value = sanitizeErrorMessage(exception.value);
      }
      for (const frame of exception?.stacktrace?.frames || []) {
        if (frame && typeof frame === "object") {
          delete frame.vars;
          delete frame.context_line;
          delete frame.pre_context;
          delete frame.post_context;
        }
      }
    }
  }

  return event;
}
