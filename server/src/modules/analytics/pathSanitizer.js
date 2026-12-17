/**
 * Pure analytics path sanitisation shared by ingestion, the event registry and
 * the maintenance audit. Mirrors `client/src/utils/analytics.js`.
 *
 * Analytics stores pathnames only: query strings, fragments, hosts and
 * token-bearing route segments (password reset, verification, team invites)
 * must never reach the database.
 */

export const MAX_ANALYTICS_PATH_LENGTH = 1000;

const QUERY_LIKE_PATTERN =
  /(?:^|[?&#])(?:token|access_token|refresh_token|reset_token|verification_token|invite_token|password|secret|email)=/i;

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

  pathname = pathname.replace(/%3f.*$/i, "").replace(/%23.*$/i, "");
  pathname = [...pathname]
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join("");
  if (!pathname.startsWith("/")) pathname = `/${pathname}`;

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

/**
 * True when a stored path still contains a query/fragment, an encoded marker
 * or a token-bearing segment that `sanitizeAnalyticsPath` would change.
 * Pure helper used by the maintenance audit; never returns the raw value.
 */
export function pathNeedsScrub(value) {
  if (typeof value !== "string") return false;
  if (!value) return false;
  if (value !== value.trim()) return true;
  if (/[?#]/.test(value)) return true;
  if (/%3f|%23/i.test(value)) return true;
  if (QUERY_LIKE_PATTERN.test(value)) return true;
  const sanitized = sanitizeAnalyticsPath(value);
  return sanitized !== value;
}

export default { sanitizeAnalyticsPath, pathNeedsScrub };
