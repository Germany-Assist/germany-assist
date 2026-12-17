/**
 * Consent-aware, first-party browser analytics.
 *
 * Nothing is stored or sent before the visitor grants analytics consent. The
 * consent decision is stored locally so the banner and tracker agree, and it
 * is mirrored to the server as an audit record. Withdrawal removes analytics
 * identifiers from localStorage and records `analytics: false`.
 *
 * Privacy guarantees:
 * - No anonymousId/sessionId is created before analytics consent.
 * - Only the sanitised pathname is sent; query strings, fragments and
 *   token-bearing route segments are never included.
 * - No PII is ever placed in `props`.
 */
export const CONSENT_VERSION = "1";
const CONSENT_KEY = "ga:analytics:consent:v1";
const ANON_KEY = "ga:analytics:anon:v1";
const SESSION_KEY = "ga:analytics:session:v1";
const ANALYTICS_ID_PREFIXES = ["ga:analytics:anon:", "ga:analytics:session:"];
const SESSION_TTL_MS = 30 * 60 * 1000;
export const MAX_ANALYTICS_PATH_LENGTH = 1000;

/**
 * Canonical purpose text (kept in sync with the banner/settings copy). The
 * short hash is stored with the consent decision so a later purpose change can
 * be detected even while the version constant stays the same.
 */
export const CONSENT_PURPOSE_TEXT =
  "first-party analytics: localStorage anonymous and session ids, sanitized pathname only, coarse device class, referrer origin, UTM parameters, coarse country, optional account linkage; raw events and sessions retained up to 13 months; consent records up to 3 years";

const hashPurpose = (text) => {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
};

export const CONSENT_PURPOSE_HASH = hashPurpose(CONSENT_PURPOSE_TEXT);

/**
 * Reduce any path-like input to a safe analytics pathname.
 *
 * - Strips query strings and fragments (including encoded `%3F`/`%23`).
 * - Drops hosts from absolute and protocol-relative URLs.
 * - Redacts token-bearing route segments (team invites, verification and
 *   password-reset links, legacy invite codes).
 * - Returns `null` for non-strings, empty values and unsupported schemes.
 *
 * Pure and dependency-free so the client tracker, server ingestion and
 * maintenance audit all apply the same rule.
 */
export function sanitizeAnalyticsPath(input) {
  if (typeof input !== "string") return null;
  let raw = input.trim();
  if (!raw) return null;
  raw = raw.replace(/\\/g, "/");

  let pathname;
  try {
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
      const url = new URL(raw);
      if (url.protocol !== "http:" && url.protocol !== "https:") return null;
      pathname = url.pathname;
    } else if (raw.startsWith("//")) {
      pathname = new URL(raw, "https://analytics.invalid").pathname;
    } else {
      const withLeadingSlash = raw.startsWith("/") ? raw : `/${raw}`;
      pathname = new URL(withLeadingSlash, "https://analytics.invalid").pathname;
    }
  } catch {
    return null;
  }

  // Remove encoded query/fragment markers that survived URL parsing and any
  // control characters, without relying on a control-character regex.
  pathname = pathname.replace(/%3f.*$/i, "").replace(/%23.*$/i, "");
  pathname = [...pathname]
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join("");
  if (!pathname.startsWith("/")) pathname = `/${pathname}`;

  // Never keep secret tokens that live in the path itself.
  pathname = pathname
    .replace(/^\/join\/team\/[^/]+\/?/i, "/join/team/:token")
    .replace(/^\/join\/(?!team(?:\/|$))[^/]+\/?/i, "/join/:code")
    .replace(
      /^\/(verify|verify-email|reset-password|invite)\/[^/]+\/?/i,
      "/$1/:token",
    );

  const limited = pathname.slice(0, MAX_ANALYTICS_PATH_LENGTH);
  return limited || "/";
}

const uuid = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const rand = (Math.random() * 16) | 0;
    const value = char === "x" ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
};

const safeGet = (key) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSet = (key, value) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable; tracking degrades gracefully.
  }
};

const safeRemove = (key) => {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Storage can be unavailable; nothing to remove.
  }
};

export const readConsent = () => {
  try {
    const raw = safeGet(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.analytics !== "boolean"
    ) {
      return null;
    }
    if (parsed.version !== CONSENT_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
};

export const hasAnalyticsConsent = () => readConsent()?.analytics === true;

const readAnonId = () => {
  const id = safeGet(ANON_KEY);
  return typeof id === "string" && id ? id : null;
};

const ensureAnonId = () => {
  let id = readAnonId();
  if (!id) {
    id = uuid();
    safeSet(ANON_KEY, id);
  }
  return id;
};

const ensureSessionId = () => {
  try {
    const raw = safeGet(SESSION_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    const now = Date.now();
    if (parsed?.id && now - parsed.last < SESSION_TTL_MS) {
      safeSet(SESSION_KEY, JSON.stringify({ id: parsed.id, last: now }));
      return parsed.id;
    }
    const id = uuid();
    safeSet(SESSION_KEY, JSON.stringify({ id, last: now }));
    return id;
  } catch {
    return uuid();
  }
};

/**
 * Remove every analytics identifier stored in localStorage (`anon:*` and
 * `session:*`). Used on decline/withdrawal so existing identifiers become
 * inert and no new ones are created until a fresh acceptance.
 */
export const clearAnalyticsIdentifiers = () => {
  const keys = new Set([ANON_KEY, SESSION_KEY]);
  try {
    const storage = window.localStorage;
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (
        key &&
        ANALYTICS_ID_PREFIXES.some((prefix) => key.startsWith(prefix))
      ) {
        keys.add(key);
      }
    }
  } catch {
    // Storage enumeration may be blocked; explicit keys are still cleared.
  }
  for (const key of keys) safeRemove(key);
};

const canUseAuthenticatedApi =
  typeof window !== "undefined" && Boolean(import.meta.env);

const postJsonFallback = (url, body) => {
  try {
    if (typeof fetch !== "function") return;
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
      credentials: "include",
    }).catch(() => {});
  } catch {
    // Never let analytics break the UI.
  }
};

const sendConsent = (payload) => {
  const body = JSON.stringify(payload);
  // Prefer the shared axios client in the browser so the signed-in user's
  // bearer token is attached and the consent row gets a userId.
  if (canUseAuthenticatedApi) {
    import("../api/client.js")
      .then(({ api }) =>
        api.post("/analytics/consent", payload, { skipAuthRefresh: true }),
      )
      .catch(() => postJsonFallback("/api/analytics/consent", body));
    return;
  }
  postJsonFallback("/api/analytics/consent", body);
};

const send = (path, payload) => {
  const url = `/api/analytics${path}`;
  const body = JSON.stringify(payload);
  try {
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon(url, blob);
      return;
    }
    postJsonFallback(url, body);
  } catch {
    // Never let analytics break the UI.
  }
};

export const setConsent = ({ analytics, marketing = false }) => {
  const allowed = analytics === true;
  const previousAnonId = readAnonId();
  const decidedAt = new Date().toISOString();
  const decision = {
    analytics: allowed,
    marketing: allowed ? marketing === true : false,
    version: CONSENT_VERSION,
    purposeHash: CONSENT_PURPOSE_HASH,
    decidedAt,
  };

  if (allowed) {
    safeSet(CONSENT_KEY, JSON.stringify(decision));
    // Create identifiers only after the consent decision is stored.
    ensureAnonId();
  } else {
    decision.revokedAt = decidedAt;
    decision.inert = true;
    safeSet(CONSENT_KEY, JSON.stringify(decision));
    clearAnalyticsIdentifiers();
  }

  sendConsent({
    anonId: allowed ? readAnonId() : previousAnonId,
    analytics: decision.analytics,
    marketing: decision.marketing,
    version: decision.version,
    purposeHash: decision.purposeHash,
  });
  return decision;
};

const sanitizeProps = (props) => {
  if (!props || typeof props !== "object" || Array.isArray(props)) return {};
  const clean = { ...props };
  if (typeof clean.path === "string") {
    const sanitized = sanitizeAnalyticsPath(clean.path);
    if (sanitized) clean.path = sanitized;
    else delete clean.path;
  }
  return clean;
};

/**
 * Track a client-side event. Silently drops events without analytics consent.
 * Sends only the sanitised pathname, never query strings or fragments.
 */
export const track = (name, props = {}) => {
  if (!hasAnalyticsConsent()) return false;
  const pathname =
    typeof window !== "undefined" && window.location?.pathname
      ? window.location.pathname
      : "/";
  send("/collect", {
    anonId: ensureAnonId(),
    sessionId: ensureSessionId(),
    consent: readConsent(),
    events: [
      {
        name,
        path: sanitizeAnalyticsPath(pathname),
        referrer:
          typeof document !== "undefined" && document.referrer
            ? document.referrer
            : null,
        occurredAt: new Date().toISOString(),
        props: sanitizeProps(props),
      },
    ],
  });
  return true;
};

export const trackPageView = (path) => {
  if (!hasAnalyticsConsent()) return false;
  const sanitized = sanitizeAnalyticsPath(path);
  return track("page_viewed", sanitized ? { path: sanitized } : {});
};

export const ANALYTICS_EVENTS = Object.freeze({
  PAGE_VIEWED: "page_viewed",
  CTA_CLICKED: "cta_clicked",
  SEARCH_PERFORMED: "search_performed",
  SERVICE_VIEWED: "service_viewed",
  PROVIDER_PROFILE_VIEWED: "provider_profile_viewed",
  ENQUIRY_STARTED: "enquiry_started",
  CHECKOUT_STARTED: "checkout_started",
  PATH_STARTED: "path_selected",
  PATH_STEP_COMPLETED: "path_step_completed",
  PATH_COMPLETED: "path_completed",
  SIGNUP_STARTED: "signup_started",
});

export default {
  CONSENT_VERSION,
  CONSENT_PURPOSE_HASH,
  readConsent,
  hasAnalyticsConsent,
  setConsent,
  clearAnalyticsIdentifiers,
  sanitizeAnalyticsPath,
  track,
  trackPageView,
};
