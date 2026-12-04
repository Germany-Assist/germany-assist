/**
 * Consent-aware, first-party browser analytics.
 *
 * Nothing is sent before the visitor grants analytics consent. The consent
 * decision itself is stored locally so the banner and the tracker agree, and
 * it is mirrored to the server as an audit record.
 *
 * No PII is ever placed in `props`.
 */
const CONSENT_KEY = "ga:analytics:consent:v1";
const ANON_KEY = "ga:analytics:anon:v1";
const SESSION_KEY = "ga:analytics:session:v1";
const SESSION_TTL_MS = 30 * 60 * 1000;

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

export const readConsent = () => {
  try {
    const raw = safeGet(CONSENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const hasAnalyticsConsent = () => readConsent()?.analytics === true;

const ensureAnonId = () => {
  let id = safeGet(ANON_KEY);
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

const send = (path, payload) => {
  const url = `/api/analytics${path}`;
  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon(url, blob);
      return;
    }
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

export const setConsent = ({ analytics, marketing = false }) => {
  const decision = {
    analytics: analytics === true,
    marketing: marketing === true,
    version: "1",
    decidedAt: new Date().toISOString(),
  };
  safeSet(CONSENT_KEY, JSON.stringify(decision));
  send("/consent", {
    anonId: ensureAnonId(),
    analytics: decision.analytics,
    marketing: decision.marketing,
    version: decision.version,
  });
  return decision;
};

/**
 * Track a client-side event. Silently drops events without analytics consent.
 */
export const track = (name, props = {}) => {
  if (!hasAnalyticsConsent()) return false;
  send("/collect", {
    anonId: ensureAnonId(),
    sessionId: ensureSessionId(),
    consent: readConsent(),
    events: [
      {
        name,
        path: window.location.pathname + window.location.search,
        referrer: document.referrer || null,
        occurredAt: new Date().toISOString(),
        props,
      },
    ],
  });
  return true;
};

export const trackPageView = (path) => {
  if (!hasAnalyticsConsent()) return false;
  return track("page_viewed", { path });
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
  readConsent,
  hasAnalyticsConsent,
  setConsent,
  track,
  trackPageView,
};
