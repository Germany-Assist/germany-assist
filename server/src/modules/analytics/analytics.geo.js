import crypto from "node:crypto";

/**
 * Coarse, privacy-safe request geography.
 *
 * We never store the raw IP. The edge/CDN already resolves the country for us
 * (Cloudflare `CF-IPCountry`, Vercel `x-vercel-ip-country`, or a generic
 * `x-country-code` proxy header). If no header exists we return `null` rather
 * than guessing from a local database that may be stale.
 */

const COUNTRY_HEADERS = [
  "cf-ipcountry",
  "x-vercel-ip-country",
  "x-country-code",
  "x-geo-country",
];

const REGION_HEADERS = [
  "cf-region-code",
  "x-vercel-ip-country-region",
  "x-geo-region",
];

const normalizeCountry = (value) => {
  if (!value) return null;
  const code = String(value).trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  // Cloudflare uses XX / T1 for unknown and Tor.
  if (code === "XX" || code === "T1") return null;
  return code;
};

export function resolveCountry(req) {
  for (const header of COUNTRY_HEADERS) {
    const country = normalizeCountry(req?.headers?.[header]);
    if (country) return country;
  }
  return null;
}

export function resolveRegion(req) {
  for (const header of REGION_HEADERS) {
    const value = req?.headers?.[header];
    if (value) return String(value).slice(0, 80);
  }
  return null;
}

/** Parse a user agent into a coarse device class (no fingerprinting). */
export function resolveDevice(userAgent = "") {
  const ua = String(userAgent).toLowerCase();
  if (!ua) return "unknown";
  if (/bot|crawler|spider|slurp|bingpreview|headless/.test(ua)) return "bot";
  if (/ipad|tablet|kindle|playbook/.test(ua)) return "tablet";
  if (/mobile|iphone|ipod|android.*mobile|windows phone/.test(ua)) return "mobile";
  return "desktop";
}

export function isBot(userAgent = "") {
  return resolveDevice(userAgent) === "bot";
}

/** Stable, salted hash used for consent audit rows (not for tracking). */
export function hashUserAgent(userAgent = "") {
  const salt = process.env.ANALYTICS_HASH_SALT || "germany-assist-analytics";
  return crypto
    .createHash("sha256")
    .update(`${salt}:${userAgent}`)
    .digest("hex");
}

/** Extract UTM parameters from a URL or a plain object. */
export function parseUtm(source) {
  const empty = {
    source: null,
    medium: null,
    campaign: null,
    term: null,
    content: null,
  };
  if (!source) return empty;
  try {
    const url = typeof source === "string" ? new URL(source) : null;
    const params = url ? url.searchParams : source;
    const read = (key) => {
      const value = params?.get ? params.get(key) : params?.[key];
      return value ? String(value).slice(0, 160) : null;
    };
    return {
      source: read("utm_source"),
      medium: read("utm_medium"),
      campaign: read("utm_campaign"),
      term: read("utm_term"),
      content: read("utm_content"),
    };
  } catch {
    return empty;
  }
}

/** Trim a referrer to its origin so full URLs with query tokens are not stored. */
export function normalizeReferrer(referrer) {
  if (!referrer) return null;
  try {
    const url = new URL(referrer);
    if (!/^https?:$/.test(url.protocol)) return null;
    return `${url.protocol}//${url.host}`.slice(0, 500);
  } catch {
    return null;
  }
}
