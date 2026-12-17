import { Op } from "sequelize";

export const DAY_MS = 24 * 60 * 60 * 1000;

export function daysAgo(now, days) {
  const base = now instanceof Date ? now : new Date(now);
  const numericDays = Number(days);
  const offset = Number.isFinite(numericDays) ? numericDays : 0;
  return new Date(base.getTime() - offset * DAY_MS);
}

export function toDate(value) {
  if (value === undefined || value === null || value === "") return null;
  if (value instanceof Date) {
    return Number.isFinite(value.getTime()) ? value : null;
  }
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

export function isBefore(value, cutoff) {
  const date = toDate(value);
  const limit = toDate(cutoff);
  if (!date || !limit) return false;
  return date.getTime() < limit.getTime();
}

export function toDateOnly(value) {
  const date = toDate(value);
  if (date) return date.toISOString().slice(0, 10);
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  return null;
}

function isTrueFlag(value) {
  return (
    value === true ||
    value === 1 ||
    String(value || "").trim().toLowerCase() === "true"
  );
}

/**
 * Retention/legal-hold fields are intentionally read defensively so a future
 * dedicated column or a legal-hold flag inside metadata both prevent deletion.
 */
export function isLegalHold(row) {
  if (!row || typeof row !== "object") return false;
  if (
    isTrueFlag(row.legalHold) ||
    isTrueFlag(row.legal_hold) ||
    isTrueFlag(row.hold) ||
    isTrueFlag(row.legalHoldAt) ||
    isTrueFlag(row.legal_hold_at)
  ) {
    return true;
  }
  const metadata =
    row.metadata && typeof row.metadata === "object" ? row.metadata : null;
  if (!metadata) return false;
  return (
    isTrueFlag(metadata.legalHold) ||
    isTrueFlag(metadata.legal_hold) ||
    isTrueFlag(metadata.disputeHold) ||
    isTrueFlag(metadata.retentionHold)
  );
}

export function normalizeDestroyCount(result, fallback = 0) {
  if (typeof result === "number" && Number.isFinite(result)) return result;
  if (Array.isArray(result) && Number.isFinite(Number(result[0]))) {
    return Number(result[0]);
  }
  if (result && typeof result === "object" && Number.isFinite(Number(result.count))) {
    return Number(result.count);
  }
  return fallback;
}

export async function destroyRows(model, rows, { dryRun = false, force = true } = {}) {
  if (dryRun || !rows.length) return 0;
  const ids = rows
    .map((row) => row?.id)
    .filter((id) => id !== undefined && id !== null);
  if (!ids.length) return 0;
  const result = await model.destroy({
    where: { id: { [Op.in]: ids } },
    force,
  });
  return normalizeDestroyCount(result, ids.length);
}

export function zeroCounts() {
  return { found: 0, deleted: 0, anonymized: 0, skipped: 0 };
}
