import { Op, QueryTypes } from "sequelize";
import db from "../../../database/index.js";
import { sequelize } from "../../../configs/database.js";
import { errorLogger } from "../../../utils/loggers.js";
import { STRIPE_EVENTS } from "../../../configs/constants.js";

/**
 * Threshold alerts for the Super Admin analytics surface.
 *
 * `evaluateAlerts` compares the most recent complete UTC day against the
 * trailing 7-day baseline. Both the nightly rollup cron and the 08:00 digest
 * call it, so every write is deduped per alert key + day through
 * `Notification.metadata.analyticsAlertKey` / `analyticsAlertDate`.
 *
 * Alerts are stored in the shared admin inbox (`isAdmin: true`) for dedupe and
 * audit, but they are super-admin-only product content: the notification API
 * hides `analytics_alert`/`analytics_digest` rows from plain `admin` accounts
 * (listing, counts, unread mutations and profile unread count) while
 * `super_admin` sees them. `metadata.audience: "super_admin"` records intent.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const TRAILING_DAYS = 7;
const ALERT_URL = "/dashboard/analytics";
const BACKLOG_HOURS = 48;
const BACKLOG_THRESHOLD = 5;
// "Normally active" window in UTC: 05:00–21:00 covers core EU daytime.
const ACTIVE_HOUR_START = 5;
const ACTIVE_HOUR_END = 21;

const SEVERITY_RANK = { critical: 0, warning: 1 };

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

function dayBounds(day) {
  const dayString = toDayString(day);
  const start = new Date(`${dayString}T00:00:00.000Z`);
  return { day: dayString, start, end: new Date(start.getTime() + DAY_MS) };
}

function yesterdayUtc() {
  return new Date(Date.now() - DAY_MS);
}

function round(value, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(Number(value || 0) * factor) / factor;
}

async function dailyCountMap(sql, replacements) {
  const rows = await sequelize.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
  });
  const map = new Map();
  for (const row of rows) {
    map.set(String(row.day), Number(row.value) || 0);
  }
  return map;
}

function averageOverTrailingDays(map) {
  let total = 0;
  for (const value of map.values()) total += Number(value) || 0;
  return total / TRAILING_DAYS;
}

/** Failed payments per day, from the authoritative Stripe event log. */
export async function countFailedPayments(from, to) {
  const rows = await sequelize.query(
    `SELECT COUNT(*)::int AS value
       FROM stripe_events
      WHERE type = :type
        AND created_at >= :from AND created_at < :to`,
    {
      replacements: { type: STRIPE_EVENTS.PAYMENT_FAILED, from, to },
      type: QueryTypes.SELECT,
    },
  );
  return Number(rows?.[0]?.value) || 0;
}

/** Verification requests that have been waiting longer than the SLA. */
export async function countVerificationBacklog(hours = BACKLOG_HOURS) {
  const cutoff = new Date(Date.now() - Number(hours) * 60 * 60 * 1000);
  const rows = await sequelize.query(
    `SELECT COUNT(*)::int AS value
       FROM verification_requests
      WHERE deleted_at IS NULL
        AND status = 'pending'
        AND created_at <= :cutoff`,
    { replacements: { cutoff }, type: QueryTypes.SELECT },
  );
  return Number(rows?.[0]?.value) || 0;
}

async function activitySnapshot() {
  const since = new Date(Date.now() - DAY_MS);
  const rows = await sequelize.query(
    `SELECT
        (SELECT COUNT(*)::int
           FROM orders
          WHERE deleted_at IS NULL AND created_at >= :since) AS orders,
        (SELECT COUNT(*)::int
           FROM users
          WHERE deleted_at IS NULL AND created_at >= :since) AS signups`,
    { replacements: { since }, type: QueryTypes.SELECT },
  );
  const row = rows?.[0] || {};
  return {
    orders: Number(row.orders) || 0,
    signups: Number(row.signups) || 0,
  };
}

/**
 * Evaluate every alert rule. Returns alerts even if persisting a notification
 * fails; persistence errors are logged and swallowed.
 *
 * @param {{ day?: Date|string }} [options]
 * @returns {Promise<{ alerts: Array<object> }>}
 */
export async function evaluateAlerts(options = {}) {
  const { day, start } = dayBounds(options.day || yesterdayUtc());
  const from = new Date(start.getTime() - TRAILING_DAYS * DAY_MS);

  const [visitorMap, signupMap, orderMap, disputeMap, backlog, activity] =
    await Promise.all([
      dailyCountMap(
        `SELECT to_char(started_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
                COUNT(DISTINCT anonymous_id)::int AS value
           FROM analytics_sessions
          WHERE started_at >= :from AND started_at < :to
          GROUP BY 1`,
        { from, to: start },
      ),
      dailyCountMap(
        `SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
                COUNT(*)::int AS value
           FROM users
          WHERE deleted_at IS NULL
            AND created_at >= :from AND created_at < :to
          GROUP BY 1`,
        { from, to: start },
      ),
      dailyCountMap(
        `SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
                COUNT(*)::int AS value
           FROM orders
          WHERE deleted_at IS NULL
            AND created_at >= :from AND created_at < :to
          GROUP BY 1`,
        { from, to: start },
      ),
      dailyCountMap(
        `SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
                COUNT(*)::int AS value
           FROM disputes
          WHERE deleted_at IS NULL
            AND created_at >= :from AND created_at < :to
          GROUP BY 1`,
        { from, to: start },
      ),
      countVerificationBacklog(),
      activitySnapshot(),
    ]);

  const failedPaymentsMap = await dailyCountMap(
    `SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
            COUNT(*)::int AS value
       FROM stripe_events
      WHERE type = :type
        AND created_at >= :from AND created_at < :to
      GROUP BY 1`,
    { type: STRIPE_EVENTS.PAYMENT_FAILED, from, to: start },
  );

  const visitorsToday = visitorMap.get(day) || 0;
  const visitorsAverage = averageOverTrailingDays(visitorMap);
  const signupsToday = signupMap.get(day) || 0;
  const signupsAverage = averageOverTrailingDays(signupMap);
  const failedPaymentsToday = failedPaymentsMap.get(day) || 0;
  const failedPaymentsAverage = averageOverTrailingDays(failedPaymentsMap);
  const disputesToday = disputeMap.get(day) || 0;
  const disputesAverage = averageOverTrailingDays(disputeMap);

  const alerts = [];
  const createdAt = new Date().toISOString();
  const push = (alert) => alerts.push({ ...alert, createdAt });

  if (failedPaymentsToday > failedPaymentsAverage * 2 && failedPaymentsToday >= 3) {
    push({
      id: "payment_failure_spike",
      severity: "critical",
      title: "Payment failures spiked",
      detail: `${failedPaymentsToday} failed payments on ${day}, more than double the ${round(
        failedPaymentsAverage,
      )}/day trailing 7-day average.`,
      value: failedPaymentsToday,
      threshold: round(failedPaymentsAverage * 2),
    });
  }

  if (signupsToday < signupsAverage * 0.5 && signupsAverage >= 3) {
    push({
      id: "signup_drop",
      severity: "warning",
      title: "Signups dropped",
      detail: `Only ${signupsToday} registrations on ${day}, below 50% of the ${round(
        signupsAverage,
      )}/day trailing 7-day average.`,
      value: signupsToday,
      threshold: round(signupsAverage * 0.5),
    });
  }

  if (visitorsToday < visitorsAverage * 0.5 && visitorsAverage >= 20) {
    push({
      id: "traffic_drop",
      severity: "warning",
      title: "Traffic dropped",
      detail: `${visitorsToday} visitors on ${day}, below 50% of the ${round(
        visitorsAverage,
      )}/day trailing 7-day average.`,
      value: visitorsToday,
      threshold: round(visitorsAverage * 0.5),
    });
  }

  if (disputesToday > disputesAverage * 2 && disputesToday >= 2) {
    push({
      id: "dispute_spike",
      severity: "critical",
      title: "Disputes spiked",
      detail: `${disputesToday} disputes opened on ${day}, more than double the ${round(
        disputesAverage,
      )}/day trailing 7-day average.`,
      value: disputesToday,
      threshold: round(disputesAverage * 2),
    });
  }

  if (backlog >= BACKLOG_THRESHOLD) {
    push({
      id: "verification_backlog",
      severity: "warning",
      title: "Verification backlog",
      detail: `${backlog} verification requests have been pending for more than ${BACKLOG_HOURS}h.`,
      value: backlog,
      threshold: BACKLOG_THRESHOLD,
    });
  }

  const recentActivity = activity.orders + activity.signups;
  const activityAverage =
    averageOverTrailingDays(signupMap) + averageOverTrailingDays(orderMap);
  const currentHour = new Date().getUTCHours();
  const activePeriod =
    currentHour >= ACTIVE_HOUR_START && currentHour < ACTIVE_HOUR_END;
  if (recentActivity === 0 && activityAverage >= 3 && activePeriod) {
    push({
      id: "zero_activity",
      severity: "critical",
      title: "No marketplace or signup activity",
      detail: `No orders and no registrations in the last 24h during a normally active period (${round(
        activityAverage,
      )}/day baseline).`,
      value: recentActivity,
      threshold: 1,
    });
  }

  alerts.sort(
    (left, right) =>
      (SEVERITY_RANK[left.severity] ?? 9) - (SEVERITY_RANK[right.severity] ?? 9),
  );

  try {
    await persistAlerts(alerts, day);
  } catch (error) {
    errorLogger("analytics: failed to persist alert notifications", error);
  }

  return { alerts };
}

async function persistAlerts(alerts, day) {
  if (!alerts.length) return 0;

  const since = new Date(Date.now() - 2 * DAY_MS);
  const existing = await db.Notification.findAll({
    where: { isAdmin: true, createdAt: { [Op.gte]: since } },
    attributes: ["metadata"],
    raw: true,
  });

  const seen = new Set();
  for (const row of existing) {
    const metadata = row.metadata || {};
    if (metadata.analyticsAlertKey && metadata.analyticsAlertDate) {
      seen.add(`${metadata.analyticsAlertKey}|${metadata.analyticsAlertDate}`);
    }
  }

  const fresh = alerts.filter(
    (alert) => !seen.has(`${alert.id}|${day}`),
  );

  const results = await Promise.allSettled(
    fresh.map((alert) =>
      db.Notification.create({
        isAdmin: true,
        type: alert.severity === "critical" ? "alert" : "warning",
        category: "system",
        tag: "analytics_alert",
        title: alert.title,
        isUrgent: alert.severity === "critical",
        message: `${alert.title}: ${alert.detail}`,
        url: ALERT_URL,
        metadata: {
          audience: "super_admin",
          analyticsAlertKey: alert.id,
          analyticsAlertDate: day,
          severity: alert.severity,
          value: alert.value,
          threshold: alert.threshold,
        },
      }),
    ),
  );

  const failed = results.filter((result) => result.status === "rejected");
  if (failed.length) {
    errorLogger(
      `analytics: ${failed.length} alert notification(s) failed to save`,
      failed[0].reason,
    );
  }
  return fresh.length - failed.length;
}

export default {
  evaluateAlerts,
  countFailedPayments,
  countVerificationBacklog,
};
