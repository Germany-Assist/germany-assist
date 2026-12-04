import { Op, QueryTypes } from "sequelize";
import db from "../../../database/index.js";
import { sequelize } from "../../../configs/database.js";
import {
  DIMENSIONS,
  EVENTS,
  ORDER_PAID_STATUSES,
} from "../analytics.constants.js";

/**
 * Daily metric rollups.
 *
 * Every metric is recomputed for one UTC day and upserted into
 * `analytics_daily_metrics` (keyed by day + metric + dimension pair), so the
 * job is idempotent and safe to re-run for backfills.
 *
 * Totals always use `dimension_key = 'all'` / `dimension_value = 'all'`.
 * Cheap breakdowns are added on top: visitors by country, registrations by
 * country and by role.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const UPSERT_CHUNK = 25;

const PAID_STATUS_LIST = ORDER_PAID_STATUSES.map((status) => `'${status}'`).join(
  ", ",
);

const PATH_START_EVENTS = ["path_started", EVENTS.PATH_SELECTED];
const PATH_COMPLETION_EVENTS = [EVENTS.PATH_COMPLETED];

/** Normalise a Date | ISO string | YYYY-MM-DD into a UTC day string. */
export function toDayString(day = new Date()) {
  if (typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)) {
    return day;
  }
  const date = day instanceof Date ? day : new Date(day);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

/** Inclusive UTC bounds for a day. */
export function dayBounds(day = new Date()) {
  const dayString = toDayString(day);
  const start = new Date(`${dayString}T00:00:00.000Z`);
  return { day: dayString, start, end: new Date(start.getTime() + DAY_MS) };
}

function toNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.round(number * 10000) / 10000;
}

async function scalar(sql, replacements) {
  const rows = await sequelize.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
  });
  return toNumber(rows?.[0]?.value);
}

async function rows(sql, replacements) {
  return sequelize.query(sql, { replacements, type: QueryTypes.SELECT });
}

/**
 * Recompute every metric for one UTC day.
 *
 * @param {Date|string} day
 * @returns {Promise<{ day: string, written: number }>}
 */
export async function computeDailyMetrics(day = new Date()) {
  const { day: dayString, start, end } = dayBounds(day);
  const range = { start, end };

  const [
    visitors,
    sessions,
    pageviews,
    registrations,
    verifiedRegistrations,
    activatedUsers,
    paidOrders,
    gmvEur,
    netRevenueEur,
    disputesOpened,
    refundsEur,
    verificationPending,
    pathStarts,
    pathCompletions,
    visitorsByCountry,
    registrationsByCountry,
    registrationsByRole,
  ] = await Promise.all([
    scalar(
      `SELECT COUNT(DISTINCT anonymous_id)::int AS value
         FROM analytics_sessions
        WHERE started_at >= :start AND started_at < :end`,
      range,
    ),
    scalar(
      `SELECT COUNT(*)::int AS value
         FROM analytics_sessions
        WHERE started_at >= :start AND started_at < :end`,
      range,
    ),
    scalar(
      `SELECT COUNT(*)::int AS value
         FROM analytics_events
        WHERE name = '${EVENTS.PAGE_VIEWED}'
          AND occurred_at >= :start AND occurred_at < :end`,
      range,
    ),
    scalar(
      `SELECT COUNT(*)::int AS value
         FROM users
        WHERE deleted_at IS NULL
          AND created_at >= :start AND created_at < :end`,
      range,
    ),
    scalar(
      `SELECT COUNT(*)::int AS value
         FROM users
        WHERE deleted_at IS NULL
          AND is_verified = TRUE
          AND created_at >= :start AND created_at < :end`,
      range,
    ),
    scalar(
      `SELECT COUNT(DISTINCT user_id)::int AS value
         FROM (
           SELECT user_id
             FROM analytics_events
            WHERE user_id IS NOT NULL
              AND name IN ('path_started', '${EVENTS.PATH_SELECTED}', '${EVENTS.ENQUIRY_SENT}')
              AND occurred_at >= :start AND occurred_at < :end
           UNION
           SELECT user_id
             FROM orders
            WHERE user_id IS NOT NULL
              AND deleted_at IS NULL
              AND created_at >= :start AND created_at < :end
         ) activated_users`,
      range,
    ),
    scalar(
      `SELECT COUNT(*)::int AS value
         FROM orders
        WHERE deleted_at IS NULL
          AND status IN (${PAID_STATUS_LIST})
          AND created_at >= :start AND created_at < :end`,
      range,
    ),
    scalar(
      `SELECT COALESCE(SUM(amount), 0)::float / 100 AS value
         FROM orders
        WHERE deleted_at IS NULL
          AND status IN (${PAID_STATUS_LIST})
          AND created_at >= :start AND created_at < :end`,
      range,
    ),
    scalar(
      `SELECT (
                COALESCE(SUM(amount), 0) - COALESCE(SUM(amount_to_pay), 0)
              )::float / 100 AS value
         FROM payouts
        WHERE deleted_at IS NULL
          AND created_at >= :start AND created_at < :end`,
      range,
    ),
    scalar(
      `SELECT COUNT(*)::int AS value
         FROM disputes
        WHERE deleted_at IS NULL
          AND created_at >= :start AND created_at < :end`,
      range,
    ),
    scalar(
      `SELECT COALESCE(SUM(amount), 0)::float / 100 AS value
         FROM orders
        WHERE deleted_at IS NULL
          AND status = 'refunded'
          AND updated_at >= :start AND updated_at < :end`,
      range,
    ),
    scalar(
      `SELECT COUNT(*)::int AS value
         FROM verification_requests
        WHERE deleted_at IS NULL
          AND status = 'pending'
          AND created_at < :end`,
      { end },
    ),
    scalar(
      `SELECT COUNT(DISTINCT user_id)::int AS value
         FROM (
           SELECT user_id
             FROM path_progress
            WHERE user_id IS NOT NULL
              AND started_at >= :start AND started_at < :end
           UNION
           SELECT user_id
             FROM analytics_events
            WHERE user_id IS NOT NULL
              AND name IN (${PATH_START_EVENTS.map((name) => `'${name}'`).join(", ")})
              AND occurred_at >= :start AND occurred_at < :end
         ) path_starts`,
      range,
    ),
    scalar(
      `SELECT COUNT(DISTINCT user_id)::int AS value
         FROM (
           SELECT user_id
             FROM path_progress
            WHERE user_id IS NOT NULL
              AND completed_at >= :start AND completed_at < :end
           UNION
           SELECT user_id
             FROM analytics_events
            WHERE user_id IS NOT NULL
              AND name IN (${PATH_COMPLETION_EVENTS.map((name) => `'${name}'`).join(", ")})
              AND occurred_at >= :start AND occurred_at < :end
         ) path_completions`,
      range,
    ),
    rows(
      `SELECT country AS dimension_value,
              COUNT(DISTINCT anonymous_id)::int AS value
         FROM analytics_sessions
        WHERE started_at >= :start AND started_at < :end
          AND country IS NOT NULL AND country <> ''
        GROUP BY country`,
      range,
    ),
    rows(
      `SELECT p.country_of_residence AS dimension_value,
              COUNT(DISTINCT u.id)::int AS value
         FROM users u
         JOIN user_profiles p
           ON p.user_id = u.id AND p.deleted_at IS NULL
        WHERE u.deleted_at IS NULL
          AND u.created_at >= :start AND u.created_at < :end
          AND p.country_of_residence IS NOT NULL
          AND p.country_of_residence <> ''
        GROUP BY p.country_of_residence`,
      range,
    ),
    rows(
      `SELECT r.role AS dimension_value,
              COUNT(DISTINCT u.id)::int AS value
         FROM users u
         JOIN user_roles r ON r.user_id = u.id
        WHERE u.deleted_at IS NULL
          AND u.created_at >= :start AND u.created_at < :end
        GROUP BY r.role`,
      range,
    ),
  ]);

  const records = [];
  const addTotal = (metric, value) =>
    records.push({
      day: dayString,
      metric,
      dimensionKey: "all",
      dimensionValue: "all",
      value: toNumber(value),
    });
  const addDimension = (metric, dimensionKey, dimensionValue, value) => {
    const clean = String(dimensionValue || "").slice(0, 160);
    if (!clean) return;
    records.push({
      day: dayString,
      metric,
      dimensionKey,
      dimensionValue: clean,
      value: toNumber(value),
    });
  };

  addTotal("visitors", visitors);
  addTotal("sessions", sessions);
  addTotal("pageviews", pageviews);
  addTotal("registrations", registrations);
  addTotal("verified_registrations", verifiedRegistrations);
  addTotal("activated_users", activatedUsers);
  addTotal("paid_orders", paidOrders);
  addTotal("gmv_eur", gmvEur);
  addTotal("net_revenue_eur", netRevenueEur);
  addTotal("disputes_opened", disputesOpened);
  addTotal("refunds_eur", refundsEur);
  addTotal("verification_pending", verificationPending);
  addTotal("path_starts", pathStarts);
  addTotal("path_completions", pathCompletions);

  for (const row of visitorsByCountry) {
    addDimension(
      "visitors",
      DIMENSIONS.COUNTRY,
      row.dimension_value,
      row.value,
    );
  }
  for (const row of registrationsByCountry) {
    addDimension(
      "registrations",
      DIMENSIONS.COUNTRY,
      row.dimension_value,
      row.value,
    );
  }
  for (const row of registrationsByRole) {
    addDimension(
      "registrations",
      DIMENSIONS.ROLE,
      row.dimension_value,
      row.value,
    );
  }

  let written = 0;
  for (let index = 0; index < records.length; index += UPSERT_CHUNK) {
    const chunk = records.slice(index, index + UPSERT_CHUNK);
    await Promise.all(
      chunk.map((record) => db.AnalyticsDailyMetric.upsert(record)),
    );
    written += chunk.length;
  }

  // A rollup can shrink (a deleted order, a corrected event). Drop dimension
  // rows that no longer exist today but are stored from an earlier run.
  await pruneStaleDimensions(dayString, records);

  return { day: dayString, written };
}

async function pruneStaleDimensions(dayString, records) {
  const ownedMetrics = new Set(["visitors", "registrations"]);
  const current = new Set(
    records
      .filter((record) => record.dimensionKey !== "all")
      .map(
        (record) => `${record.metric}|${record.dimensionKey}|${record.dimensionValue}`,
      ),
  );
  const stored = await db.AnalyticsDailyMetric.findAll({
    where: { day: dayString },
    attributes: ["metric", "dimensionKey", "dimensionValue"],
    raw: true,
  });
  const stale = stored.filter(
    (row) =>
      ownedMetrics.has(row.metric) &&
      row.dimensionKey !== "all" &&
      !current.has(`${row.metric}|${row.dimensionKey}|${row.dimensionValue}`),
  );
  await Promise.all(
    stale.map((row) =>
      db.AnalyticsDailyMetric.destroy({
        where: {
          day: dayString,
          metric: row.metric,
          dimensionKey: row.dimensionKey,
          dimensionValue: row.dimensionValue,
        },
      }),
    ),
  );
}

/**
 * Recompute an inclusive range of days. Used by the backfill script and the
 * weekly digest.
 *
 * @param {Date|string} from
 * @param {Date|string} to
 */
export async function computeRange(from, to) {
  const fromDay = toDayString(from);
  const toDay = toDayString(to);
  const start = new Date(`${fromDay}T00:00:00.000Z`);
  const end = new Date(`${toDay}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error("computeRange received an invalid date");
  }
  if (end < start) {
    return { from: fromDay, to: toDay, days: 0, written: 0 };
  }

  let written = 0;
  let days = 0;
  for (
    let cursor = start;
    cursor.getTime() <= end.getTime();
    cursor = new Date(cursor.getTime() + DAY_MS)
  ) {
    const result = await computeDailyMetrics(cursor);
    written += result.written;
    days += 1;
  }
  return { from: fromDay, to: toDay, days, written };
}

/**
 * Read the stored total rows for one day as a plain metric -> number map.
 * Missing metrics resolve to 0.
 */
export async function getDailyTotals(day = new Date()) {
  const dayString = toDayString(day);
  const stored = await db.AnalyticsDailyMetric.findAll({
    where: {
      day: dayString,
      dimensionKey: "all",
      dimensionValue: "all",
    },
    attributes: ["metric", "value"],
    raw: true,
  });
  const totals = {};
  for (const row of stored) totals[row.metric] = toNumber(row.value);
  return totals;
}

/**
 * Sum the stored total rows across an inclusive range of days.
 */
export async function getRangeTotals(from, to) {
  const fromDay = toDayString(from);
  const toDay = toDayString(to);
  const stored = await db.AnalyticsDailyMetric.findAll({
    where: {
      day: { [Op.between]: [fromDay, toDay] },
      dimensionKey: "all",
      dimensionValue: "all",
    },
    attributes: ["metric", "value"],
    raw: true,
  });
  const totals = {};
  for (const row of stored) {
    totals[row.metric] =
      toNumber((totals[row.metric] || 0) + toNumber(row.value));
  }
  return totals;
}

export default {
  computeDailyMetrics,
  computeRange,
  getDailyTotals,
  getRangeTotals,
  dayBounds,
  toDayString,
};
