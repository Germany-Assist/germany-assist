function hasControlChars(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) return true;
  }
  return false;
}

const BLOCKED_RETURN_PREFIXES = [
  "/signin",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/logout",
];

function defaultOrigin() {
  if (
    typeof window !== "undefined" &&
    window.location &&
    typeof window.location.origin === "string"
  ) {
    return window.location.origin;
  }
  return "";
}

function parseOrigin(origin) {
  const value = origin ?? defaultOrigin();
  if (typeof value !== "string" || !value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function hasUnsafeEscapes(value) {
  let current = value;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    if (
      current.includes("\\") ||
      current.includes("\u2216") ||
      current.includes("\uFF3C") ||
      hasControlChars(current)
    ) {
      return true;
    }
    if (!current.includes("%")) return false;
    let decoded;
    try {
      decoded = decodeURIComponent(current);
    } catch {
      // Malformed percent-encoding is not decoded by browsers; leave it to
      // the URL parser below instead of rejecting valid paths outright.
      return false;
    }
    if (decoded === current) return false;
    current = decoded;
  }
  return (
    current.includes("\\") ||
    current.includes("\u2216") ||
    current.includes("\uFF3C") ||
    hasControlChars(current)
  );
}

function pathMatchesPrefix(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Validate an in-app path against the current origin and return the normalized
 * pathname + search + hash. Rejects protocol-relative URLs, absolute schemes,
 * backslashes (raw or encoded), and control characters.
 */
export function safeInternalPath(value, options = {}) {
  if (typeof value !== "string") return null;
  if (hasControlChars(value)) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (hasUnsafeEscapes(trimmed)) return null;

  const base = parseOrigin(options.origin);
  if (!base) return null;

  let url;
  try {
    url = new URL(trimmed, base);
  } catch {
    return null;
  }
  if (url.origin !== base.origin) return null;
  if (url.protocol !== base.protocol) return null;
  if (!url.pathname.startsWith("/") || url.pathname.startsWith("//")) {
    return null;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Validate a post-login `next` value. Only same-origin application paths are
 * allowed, and auth pages are rejected to avoid redirect loops.
 */
export function safeReturnTo(value, options = {}) {
  const path = safeInternalPath(value, options);
  if (!path) return null;
  const pathname = path.split(/[?#]/, 1)[0];
  if (BLOCKED_RETURN_PREFIXES.some((prefix) => pathMatchesPrefix(pathname, prefix))) {
    return null;
  }
  return path;
}

/**
 * Validate an absolute external HTTP(S) URL for links that are opened in a new
 * tab with `noopener,noreferrer`. Relative paths are intentionally rejected.
 */
export function safeExternalHttpUrl(value) {
  if (typeof value !== "string") return null;
  if (hasControlChars(value)) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (hasUnsafeEscapes(trimmed)) return null;
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (!url.hostname) return null;
  if (url.username || url.password) return null;
  return url.href;
}

/**
 * Notification links may point to an in-app path or a trusted absolute HTTP(S)
 * URL. Anything else (including protocol-relative and non-HTTP schemes) is
 * rejected.
 */
export function safeNotificationUrl(value, options = {}) {
  return safeInternalPath(value, options) || safeExternalHttpUrl(value);
}

export function isExternalHttpUrl(value) {
  return Boolean(safeExternalHttpUrl(value));
}

export default {
  safeInternalPath,
  safeReturnTo,
  safeExternalHttpUrl,
  safeNotificationUrl,
  isExternalHttpUrl,
};
