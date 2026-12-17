/**
 * Builds deep links to `/dashboard/report` with validated, same-origin context.
 *
 * Only internal paths are accepted for `from`, so a report link can never send
 * the reporter to the form with an external or self-referential origin.
 */

export const REPORT_CATEGORY_VALUES = [
  "account",
  "payment",
  "order",
  "technical",
  "abuse",
  "other",
];

export const REPORT_DRAFT_PREFIX = "ga_report_draft_";

const MAX_PATH_LENGTH = 300;
const MAX_ID_LENGTH = 64;

function hasControlChars(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/** True when `value` is a safe internal path that is not the report form itself. */
export function isValidReportOrigin(value) {
  if (typeof value !== "string") return false;
  const candidate = value.trim();
  if (!candidate || candidate.length > MAX_PATH_LENGTH) return false;
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return false;
  if (candidate.includes("\\") || hasControlChars(candidate)) return false;
  const pathname = candidate.split(/[?#]/)[0].replace(/\/+$/, "");
  if (pathname === "/dashboard/report") return false;
  return true;
}

/** Returns the trimmed origin path, or "" when it is not a valid origin. */
export function normalizeReportOrigin(value) {
  return isValidReportOrigin(value) ? value.trim() : "";
}

/** True when `value` looks like a safe short entity ID (order/service). */
export function isValidReportEntityId(value) {
  if (typeof value !== "string") return false;
  const candidate = value.trim();
  if (!candidate || candidate.length > MAX_ID_LENGTH) return false;
  if (hasControlChars(candidate)) return false;
  return true;
}

export function isValidReportCategory(value) {
  return REPORT_CATEGORY_VALUES.includes(value);
}

/**
 * Build `/dashboard/report` with validated query parameters.
 *
 * @param {{ from?: string, category?: string, orderId?: string, serviceId?: string }} options
 * @returns {string}
 */
export function reportProblemLink({ from, category, orderId, serviceId } = {}) {
  const params = new URLSearchParams();
  const origin = normalizeReportOrigin(from);
  if (origin) params.set("from", origin);
  if (isValidReportCategory(category)) params.set("category", category);
  if (isValidReportEntityId(orderId)) params.set("orderId", orderId.trim());
  if (isValidReportEntityId(serviceId)) {
    params.set("serviceId", serviceId.trim());
  }
  const query = params.toString();
  return query ? `/dashboard/report?${query}` : "/dashboard/report";
}

export default reportProblemLink;
