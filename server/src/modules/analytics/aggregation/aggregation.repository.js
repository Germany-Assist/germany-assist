import { QueryTypes } from "sequelize";
import db from "../../../database/index.js";
import { sequelize } from "../../../configs/database.js";
import { ORDER_PAID_STATUSES } from "../analytics.constants.js";

/**
 * Read-only aggregation queries for the Super Admin analytics surface.
 *
 * Rules followed here:
 * - Table names come from the Sequelize models instead of being hardcoded.
 * - Paranoid tables always filter `deleted_at IS NULL`.
 * - Every query is bounded by the requested range (or the range end for
 *   point-in-time inventory metrics).
 * - Money columns stay in cents in SQL and are converted in the service layer.
 * - Rows are returned raw; the service layer normalises numbers and shapes.
 */

const tables = {
  events: `"${db.AnalyticsEvent.tableName}"`,
  sessions: `"${db.AnalyticsSession.tableName}"`,
  users: `"${db.User.tableName}"`,
  profiles: `"${db.UserProfile.tableName}"`,
  roles: `"${db.UserRole.tableName}"`,
  orders: `"${db.Order.tableName}"`,
  services: `"${db.Service.tableName}"`,
  providers: `"${db.ServiceProvider.tableName}"`,
  categories: `"${db.Category.tableName}"`,
  subcategories: `"${db.Subcategory.tableName}"`,
  payouts: `"${db.Payout.tableName}"`,
  disputes: `"${db.Dispute.tableName}"`,
  reviews: `"${db.Review.tableName}"`,
  verifications: `"${db.VerificationRequest.tableName}"`,
  pathProgress: `"${db.PathProgress.tableName}"`,
  supportReports: `"${db.SupportReport.tableName}"`,
};

// Values come from a frozen constant, never from user input.
const PAID_STATUSES = `(${ORDER_PAID_STATUSES.map((status) => `'${status}'`).join(", ")})`;

/** UTC day key used for every daily series so timezone settings cannot shift rows. */
const dayKey = (column) =>
  `TO_CHAR((${column} AT TIME ZONE 'UTC')::date, 'YYYY-MM-DD')`;

const rangeReplacements = (range) => ({
  from: range.from,
  to: range.to,
  churnFrom: range.churnFrom,
  retentionTo: range.retentionTo,
});

const run = (sql, range) =>
  sequelize.query(sql, {
    type: QueryTypes.SELECT,
    replacements: rangeReplacements(range),
  });

const runOne = async (sql, range) => {
  const rows = await run(sql, range);
  return rows[0] || {};
};

/**
 * Clients considered "activated" in the period: any order, a guided-path row,
 * or an enquiry event. Used by overview and the registrations funnel.
 */
const ACTIVATED_USERS_SQL = `
  SELECT o.user_id AS user_id
  FROM ${tables.orders} o
  WHERE o.deleted_at IS NULL
    AND o.created_at BETWEEN :from AND :to
    AND o.user_id IS NOT NULL
  UNION
  SELECT pp.user_id AS user_id
  FROM ${tables.pathProgress} pp
  WHERE COALESCE(pp.started_at, pp.updated_at) BETWEEN :from AND :to
    AND pp.user_id IS NOT NULL
  UNION
  SELECT e.user_id AS user_id
  FROM ${tables.events} e
  WHERE e.name = 'enquiry_sent'
    AND e.occurred_at BETWEEN :from AND :to
    AND e.user_id IS NOT NULL
`;

/* ------------------------------- overview -------------------------------- */

/** All headline, guardrail and North Star numbers for one period in one round trip. */
export function overviewSummary(range) {
  return runOne(
    `
    SELECT
      (SELECT COUNT(DISTINCT s.anonymous_id)
         FROM ${tables.sessions} s
        WHERE s.started_at BETWEEN :from AND :to) AS visitors,

      (SELECT COUNT(*)
         FROM ${tables.users} u
        WHERE u.deleted_at IS NULL
          AND u.created_at BETWEEN :from AND :to) AS registrations,

      (SELECT COUNT(DISTINCT a.user_id)
         FROM (${ACTIVATED_USERS_SQL}) a) AS activated_users,

      (SELECT COUNT(*)
         FROM ${tables.orders} o
        WHERE o.deleted_at IS NULL
          AND o.status IN ${PAID_STATUSES}
          AND o.created_at BETWEEN :from AND :to) AS paid_orders,

      (SELECT COALESCE(SUM(o.amount), 0)
         FROM ${tables.orders} o
        WHERE o.deleted_at IS NULL
          AND o.status IN ${PAID_STATUSES}
          AND o.created_at BETWEEN :from AND :to) AS gmv_cents,

      -- Platform margin is the payout amount minus what the provider receives.
      (SELECT COALESCE(SUM(p.amount - p.amount_to_pay), 0)
         FROM ${tables.payouts} p
         JOIN ${tables.orders} o ON o.id = p.order_id AND o.deleted_at IS NULL
        WHERE p.deleted_at IS NULL
          AND o.status IN ${PAID_STATUSES}
          AND o.created_at BETWEEN :from AND :to) AS net_revenue_cents,

      (SELECT COUNT(DISTINCT d.order_id)
         FROM ${tables.disputes} d
         JOIN ${tables.orders} o ON o.id = d.order_id AND o.deleted_at IS NULL
        WHERE d.deleted_at IS NULL
          AND d.status IN ('open', 'in_review')
          AND o.status IN ${PAID_STATUSES}
          AND o.created_at BETWEEN :from AND :to) AS dispute_orders,

      (SELECT COUNT(*)
         FROM ${tables.orders} o
        WHERE o.deleted_at IS NULL
          AND o.status = 'refunded'
          AND o.created_at BETWEEN :from AND :to) AS refunded_orders,

      (SELECT COUNT(*)
         FROM ${tables.events} e
        WHERE e.name = 'payment_failed'
          AND e.occurred_at BETWEEN :from AND :to) AS failed_payments,

      (SELECT COUNT(*)
         FROM ${tables.verifications} v
        WHERE v.deleted_at IS NULL
          AND v.status = 'pending'
          AND v.created_at BETWEEN :from AND :to) AS verification_backlog,

      -- Provider response time is instrumented as order_created -> order_accepted.
      (SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (
                ORDER BY EXTRACT(EPOCH FROM (a.accepted_at - c.created_at)) / 3600
              )
         FROM (
           SELECT e.props->>'order_id' AS order_id, MIN(e.occurred_at) AS created_at
             FROM ${tables.events} e
            WHERE e.name = 'order_created'
              AND e.occurred_at BETWEEN :from AND :to
              AND e.props->>'order_id' IS NOT NULL
            GROUP BY 1
         ) c
         JOIN (
           SELECT e.props->>'order_id' AS order_id, MIN(e.occurred_at) AS accepted_at
             FROM ${tables.events} e
            WHERE e.name = 'order_accepted'
              AND e.occurred_at BETWEEN :from AND :to
              AND e.props->>'order_id' IS NOT NULL
            GROUP BY 1
         ) a USING (order_id)
        WHERE a.accepted_at >= c.created_at) AS median_response_hours,

      -- Backlog age is a current-state metric, not a period metric.
      (SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (NOW() - v.created_at)) / 3600), 0)
         FROM ${tables.verifications} v
        WHERE v.deleted_at IS NULL
          AND v.status = 'pending') AS backlog_age_hours,

      (SELECT CASE
                WHEN COALESCE(SUM(t.gmv), 0) = 0 THEN 0
                ELSE COALESCE(SUM(t.gmv) FILTER (WHERE t.rn <= 10), 0)
                     / SUM(t.gmv) * 100
              END
         FROM (
           SELECT SUM(o.amount) AS gmv,
                  ROW_NUMBER() OVER (ORDER BY SUM(o.amount) DESC) AS rn
             FROM ${tables.orders} o
            WHERE o.deleted_at IS NULL
              AND o.status IN ${PAID_STATUSES}
              AND o.created_at BETWEEN :from AND :to
            GROUP BY o.service_provider_id
         ) t) AS top10_provider_share,

      -- North Star: a completed paid order or a completed guided path.
      (SELECT COUNT(DISTINCT n.user_id)
         FROM (
           SELECT o.user_id AS user_id
             FROM ${tables.orders} o
            WHERE o.deleted_at IS NULL
              AND o.status = 'completed'
              AND o.created_at BETWEEN :from AND :to
              AND o.user_id IS NOT NULL
           UNION
           SELECT pp.user_id AS user_id
             FROM ${tables.pathProgress} pp
            WHERE pp.completed_at BETWEEN :from AND :to
              AND pp.user_id IS NOT NULL
         ) n) AS north_star
    `,
    range,
  );
}

/** Daily visitors, registrations, paid orders and GMV for sparklines. */
export function overviewSeries(range) {
  return run(
    `
    WITH days AS (
      SELECT generate_series(
               CAST(:from AS timestamptz) AT TIME ZONE 'UTC',
               CAST(:to AS timestamptz) AT TIME ZONE 'UTC',
               interval '1 day'
             )::date AS day
    ),
    visitors AS (
      SELECT (s.started_at AT TIME ZONE 'UTC')::date AS day,
             COUNT(DISTINCT s.anonymous_id) AS total
        FROM ${tables.sessions} s
       WHERE s.started_at BETWEEN :from AND :to
       GROUP BY 1
    ),
    registrations AS (
      SELECT (u.created_at AT TIME ZONE 'UTC')::date AS day, COUNT(*) AS total
        FROM ${tables.users} u
       WHERE u.deleted_at IS NULL
         AND u.created_at BETWEEN :from AND :to
       GROUP BY 1
    ),
    order_days AS (
      SELECT (o.created_at AT TIME ZONE 'UTC')::date AS day,
             COUNT(*) AS total,
             COALESCE(SUM(o.amount), 0) AS gmv_cents
        FROM ${tables.orders} o
       WHERE o.deleted_at IS NULL
         AND o.status IN ${PAID_STATUSES}
         AND o.created_at BETWEEN :from AND :to
       GROUP BY 1
    )
    SELECT TO_CHAR(d.day, 'YYYY-MM-DD') AS day,
           COALESCE(v.total, 0) AS visitors,
           COALESCE(r.total, 0) AS registrations,
           COALESCE(o.total, 0) AS paid_orders,
           COALESCE(o.gmv_cents, 0) AS gmv_cents
      FROM days d
      LEFT JOIN visitors v ON v.day = d.day
      LEFT JOIN registrations r ON r.day = d.day
      LEFT JOIN order_days o ON o.day = d.day
     ORDER BY d.day
    `,
    range,
  );
}

/* -------------------------------- traffic -------------------------------- */

export function trafficSeries(range) {
  return run(
    `
    SELECT ${dayKey("s.started_at")} AS day,
           COUNT(DISTINCT s.anonymous_id) AS visitors,
           COUNT(*) AS sessions,
           COALESCE(SUM(s.pageviews), 0) AS pageviews
      FROM ${tables.sessions} s
     WHERE s.started_at BETWEEN :from AND :to
     GROUP BY 1
     ORDER BY 1
    `,
    range,
  );
}

export function trafficChannels(range) {
  return run(
    `
    SELECT COALESCE(
             NULLIF(s.utm->>'source', ''),
             CASE WHEN s.referrer IS NOT NULL THEN 'referral' ELSE 'direct' END
           ) AS channel,
           COUNT(DISTINCT s.anonymous_id) AS visitors,
           COUNT(*) AS sessions
      FROM ${tables.sessions} s
     WHERE s.started_at BETWEEN :from AND :to
     GROUP BY 1
     ORDER BY visitors DESC, sessions DESC
     LIMIT 20
    `,
    range,
  );
}

export function trafficCountries(range) {
  return run(
    `
    WITH grouped AS (
      SELECT COALESCE(NULLIF(UPPER(TRIM(s.country)), ''), 'unknown') AS country,
             COUNT(DISTINCT s.anonymous_id) AS visitors,
             COUNT(*) AS sessions
        FROM ${tables.sessions} s
       WHERE s.started_at BETWEEN :from AND :to
       GROUP BY 1
    ),
    totals AS (
      SELECT COALESCE(SUM(visitors), 0) AS total_visitors FROM grouped
    )
    SELECT g.country,
           g.visitors,
           g.sessions,
           t.total_visitors
      FROM grouped g
      CROSS JOIN totals t
     ORDER BY g.visitors DESC, g.sessions DESC
     LIMIT 25
    `,
    range,
  );
}

export function trafficLandingPages(range) {
  return run(
    `
    SELECT COALESCE(NULLIF(s.entry_path, ''), 'unknown') AS path,
           COUNT(DISTINCT s.anonymous_id) AS visitors
      FROM ${tables.sessions} s
     WHERE s.started_at BETWEEN :from AND :to
     GROUP BY 1
     ORDER BY visitors DESC
     LIMIT 15
    `,
    range,
  );
}

export function trafficDevices(range) {
  return run(
    `
    WITH grouped AS (
      SELECT COALESCE(NULLIF(s.device, ''), 'unknown') AS device,
             COUNT(DISTINCT s.anonymous_id) AS visitors
        FROM ${tables.sessions} s
       WHERE s.started_at BETWEEN :from AND :to
       GROUP BY 1
    ),
    totals AS (
      SELECT COALESCE(SUM(visitors), 0) AS total_visitors FROM grouped
    )
    SELECT g.device,
           g.visitors,
           t.total_visitors
      FROM grouped g
      CROSS JOIN totals t
     ORDER BY g.visitors DESC
    `,
    range,
  );
}

export function trafficLanguages(range) {
  return run(
    `
    WITH grouped AS (
      SELECT COALESCE(NULLIF(SPLIT_PART(LOWER(e.locale), ',', 1), ''), 'unknown') AS locale,
             COUNT(DISTINCT e.anonymous_id) AS visitors
        FROM ${tables.events} e
       WHERE e.occurred_at BETWEEN :from AND :to
       GROUP BY 1
    ),
    totals AS (
      SELECT COALESCE(SUM(visitors), 0) AS total_visitors FROM grouped
    )
    SELECT g.locale,
           g.visitors,
           t.total_visitors
      FROM grouped g
      CROSS JOIN totals t
     ORDER BY g.visitors DESC
     LIMIT 15
    `,
    range,
  );
}

/* ------------------------------- geography ------------------------------- */

export function geographyCountries(range) {
  return run(
    `
    WITH visitor AS (
      SELECT COALESCE(NULLIF(UPPER(TRIM(s.country)), ''), 'unknown') AS country,
             COUNT(DISTINCT s.anonymous_id) AS visitors
        FROM ${tables.sessions} s
       WHERE s.started_at BETWEEN :from AND :to
       GROUP BY 1
    ),
    reg AS (
      -- One row per user even if a historical duplicate profile row exists.
      SELECT DISTINCT ON (u.id)
             u.id AS user_id,
             COALESCE(NULLIF(UPPER(TRIM(p.country_of_residence)), ''), 'unknown') AS country
        FROM ${tables.users} u
        LEFT JOIN ${tables.profiles} p
          ON p.user_id = u.id AND p.deleted_at IS NULL
       WHERE u.deleted_at IS NULL
         AND u.created_at BETWEEN :from AND :to
       ORDER BY u.id, p.id
    ),
    reg_agg AS (
      SELECT country, COUNT(*) AS registrations FROM reg GROUP BY 1
    ),
    orders_agg AS (
      SELECT COALESCE(NULLIF(UPPER(TRIM(p.country_of_residence)), ''), 'unknown') AS country,
             COUNT(*) AS paid_orders,
             COALESCE(SUM(o.amount), 0) AS gmv_cents
        FROM ${tables.orders} o
        JOIN ${tables.users} u ON u.id = o.user_id AND u.deleted_at IS NULL
        LEFT JOIN ${tables.profiles} p
          ON p.user_id = u.id AND p.deleted_at IS NULL
       WHERE o.deleted_at IS NULL
         AND o.status IN ${PAID_STATUSES}
         AND o.created_at BETWEEN :from AND :to
       GROUP BY 1
    ),
    country_keys AS (
      SELECT country FROM visitor
      UNION
      SELECT country FROM reg_agg
      UNION
      SELECT country FROM orders_agg
    )
    SELECT k.country,
           COALESCE(v.visitors, 0) AS visitors,
           COALESCE(r.registrations, 0) AS registrations,
           COALESCE(o.paid_orders, 0) AS paid_orders,
           COALESCE(o.gmv_cents, 0) AS gmv_cents
      FROM country_keys k
      LEFT JOIN visitor v ON v.country = k.country
      LEFT JOIN reg_agg r ON r.country = k.country
      LEFT JOIN orders_agg o ON o.country = k.country
     ORDER BY visitors DESC, registrations DESC, gmv_cents DESC
     LIMIT 25
    `,
    range,
  );
}

export function geographyCorridors(range) {
  return run(
    `
    WITH reg AS (
      SELECT DISTINCT ON (u.id)
             u.id AS user_id,
             COALESCE(NULLIF(UPPER(TRIM(p.nationality)), ''), 'unknown') AS nationality,
             COALESCE(NULLIF(UPPER(TRIM(p.country_of_residence)), ''), 'unknown') AS country_of_residence
        FROM ${tables.users} u
        LEFT JOIN ${tables.profiles} p
          ON p.user_id = u.id AND p.deleted_at IS NULL
       WHERE u.deleted_at IS NULL
         AND u.created_at BETWEEN :from AND :to
       ORDER BY u.id, p.id
    ),
    activated AS (
      SELECT DISTINCT user_id FROM (${ACTIVATED_USERS_SQL}) a
    ),
    orders_agg AS (
      SELECT o.user_id,
             COUNT(*) AS paid_orders,
             COALESCE(SUM(o.amount), 0) AS gmv_cents
        FROM ${tables.orders} o
       WHERE o.deleted_at IS NULL
         AND o.status IN ${PAID_STATUSES}
         AND o.created_at BETWEEN :from AND :to
       GROUP BY o.user_id
    )
    SELECT r.nationality,
           r.country_of_residence,
           COUNT(*) AS registrations,
           COUNT(*) FILTER (WHERE a.user_id IS NOT NULL) AS activated,
           COALESCE(SUM(oa.paid_orders), 0) AS paid_orders,
           COUNT(DISTINCT oa.user_id) AS paying_users,
           COALESCE(SUM(oa.gmv_cents), 0) AS gmv_cents
      FROM reg r
      LEFT JOIN activated a ON a.user_id = r.user_id
      LEFT JOIN orders_agg oa ON oa.user_id = r.user_id
     GROUP BY r.nationality, r.country_of_residence
     ORDER BY registrations DESC, activated DESC
     LIMIT 25
    `,
    range,
  );
}

/* ------------------------------ registrations ---------------------------- */

export function registrationSeries(range) {
  return run(
    `
    SELECT ${dayKey("u.created_at")} AS day,
           COUNT(*) AS total
      FROM ${tables.users} u
     WHERE u.deleted_at IS NULL
       AND u.created_at BETWEEN :from AND :to
     GROUP BY 1
     ORDER BY 1
    `,
    range,
  );
}

export function registrationsByRole(range) {
  return run(
    `
    SELECT ur.role AS role,
           COUNT(DISTINCT u.id) AS total
      FROM ${tables.users} u
      JOIN ${tables.roles} ur ON ur.user_id = u.id
     WHERE u.deleted_at IS NULL
       AND u.created_at BETWEEN :from AND :to
     GROUP BY ur.role
     ORDER BY total DESC
    `,
    range,
  );
}

/** Shared shape for residence-country and nationality breakdowns. */
const registrationsByProfileKey = (key, range) =>
  run(
    `
    WITH reg AS (
      SELECT DISTINCT ON (u.id)
             u.id AS user_id,
             COALESCE(NULLIF(UPPER(TRIM(p.${key})), ''), 'unknown') AS value
        FROM ${tables.users} u
        LEFT JOIN ${tables.profiles} p
          ON p.user_id = u.id AND p.deleted_at IS NULL
       WHERE u.deleted_at IS NULL
         AND u.created_at BETWEEN :from AND :to
       ORDER BY u.id, p.id
    )
    SELECT value, COUNT(*) AS total
      FROM reg
     GROUP BY 1
     ORDER BY total DESC
     LIMIT 20
    `,
    range,
  );

export function registrationsByCountry(range) {
  return registrationsByProfileKey("country_of_residence", range);
}

export function registrationsByNationality(range) {
  return registrationsByProfileKey("nationality", range);
}

export function registrationFunnel(range) {
  return runOne(
    `
    SELECT
      (SELECT COUNT(DISTINCT COALESCE(e.user_id::text, e.anonymous_id::text))
         FROM ${tables.events} e
        WHERE e.name = 'signup_started'
          AND e.occurred_at BETWEEN :from AND :to) AS signup_started,

      (SELECT COUNT(*)
         FROM ${tables.users} u
        WHERE u.deleted_at IS NULL
          AND u.created_at BETWEEN :from AND :to) AS signup_submitted,

      (SELECT COUNT(*)
         FROM ${tables.users} u
        WHERE u.deleted_at IS NULL
          AND u.created_at BETWEEN :from AND :to
          AND u.is_verified = TRUE) AS email_verified,

      (SELECT COUNT(DISTINCT u.id)
         FROM ${tables.users} u
         JOIN ${tables.profiles} p
           ON p.user_id = u.id AND p.deleted_at IS NULL
        WHERE u.deleted_at IS NULL
          AND u.created_at BETWEEN :from AND :to
          AND (
            NULLIF(TRIM(p.nationality), '') IS NOT NULL
            OR NULLIF(TRIM(p.country_of_residence), '') IS NOT NULL
          )) AS profile_completed,

      (SELECT COUNT(DISTINCT a.user_id)
         FROM (${ACTIVATED_USERS_SQL}) a) AS first_action,

      (SELECT COUNT(DISTINCT o.user_id)
         FROM ${tables.orders} o
        WHERE o.deleted_at IS NULL
          AND o.status IN ${PAID_STATUSES}
          AND o.created_at BETWEEN :from AND :to) AS first_order
    `,
    range,
  );
}

export function registrationCohorts(range) {
  return run(
    `
    WITH reg AS (
      SELECT u.id AS user_id,
             u.created_at,
             DATE_TRUNC('month', (u.created_at AT TIME ZONE 'UTC')::date)::date AS cohort
        FROM ${tables.users} u
       WHERE u.deleted_at IS NULL
         AND u.created_at BETWEEN :from AND :to
    ),
    activation AS (
      -- First activation (paid order, path start or enquiry) per user, bounded
      -- to the range plus the 90-day activation window.
      SELECT x.user_id, MIN(x.ts) AS first_action_at
        FROM (
          SELECT o.user_id, o.created_at AS ts
            FROM ${tables.orders} o
           WHERE o.deleted_at IS NULL
             AND o.status IN ${PAID_STATUSES}
             AND o.created_at BETWEEN :from AND :retentionTo
          UNION ALL
          SELECT pp.user_id, COALESCE(pp.started_at, pp.updated_at) AS ts
            FROM ${tables.pathProgress} pp
           WHERE pp.user_id IS NOT NULL
             AND COALESCE(pp.started_at, pp.updated_at) BETWEEN :from AND :retentionTo
          UNION ALL
          SELECT e.user_id, e.occurred_at AS ts
            FROM ${tables.events} e
           WHERE e.name = 'enquiry_sent'
             AND e.user_id IS NOT NULL
             AND e.occurred_at BETWEEN :from AND :retentionTo
        ) x
       WHERE x.ts IS NOT NULL
       GROUP BY x.user_id
    )
    SELECT TO_CHAR(r.cohort, 'YYYY-MM') AS cohort,
           COUNT(*) AS size,
           COUNT(*) FILTER (
             WHERE a.first_action_at IS NOT NULL
               AND a.first_action_at <= r.created_at + interval '7 days'
           ) AS d7,
           COUNT(*) FILTER (
             WHERE a.first_action_at IS NOT NULL
               AND a.first_action_at <= r.created_at + interval '30 days'
           ) AS d30,
           COUNT(*) FILTER (
             WHERE a.first_action_at IS NOT NULL
               AND a.first_action_at <= r.created_at + interval '90 days'
           ) AS d90
      FROM reg r
      LEFT JOIN activation a ON a.user_id = r.user_id
     GROUP BY r.cohort
     ORDER BY r.cohort
    `,
    range,
  );
}

export function registrationTimeToValue(range) {
  return runOne(
    `
    WITH reg AS (
      SELECT u.id, u.created_at
        FROM ${tables.users} u
       WHERE u.deleted_at IS NULL
         AND u.created_at BETWEEN :from AND :to
    ),
    first_order AS (
      SELECT o.user_id, MIN(o.created_at) AS first_order_at
        FROM ${tables.orders} o
       WHERE o.deleted_at IS NULL
         AND o.status IN ${PAID_STATUSES}
         AND o.created_at BETWEEN :from AND :retentionTo
       GROUP BY o.user_id
    )
    SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (
             ORDER BY EXTRACT(EPOCH FROM (f.first_order_at - r.created_at)) / 3600
           ) AS median_hours,
           PERCENTILE_CONT(0.9) WITHIN GROUP (
             ORDER BY EXTRACT(EPOCH FROM (f.first_order_at - r.created_at)) / 3600
           ) AS p90_hours
      FROM reg r
      JOIN first_order f ON f.user_id = r.id
     WHERE f.first_order_at >= r.created_at
    `,
    range,
  );
}

export function registrationQuality(range) {
  return runOne(
    `
    SELECT
      (SELECT COUNT(*)
         FROM ${tables.users} u
        WHERE u.deleted_at IS NULL
          AND u.created_at BETWEEN :from AND :to) AS registrations,

      (SELECT COUNT(*)
         FROM ${tables.users} u
        WHERE u.deleted_at IS NULL
          AND u.created_at BETWEEN :from AND :to
          AND u.is_verified = TRUE) AS verified,

      (SELECT COUNT(DISTINCT u.id)
         FROM ${tables.users} u
         JOIN ${tables.profiles} p
           ON p.user_id = u.id AND p.deleted_at IS NULL
        WHERE u.deleted_at IS NULL
          AND u.created_at BETWEEN :from AND :to
          AND (
            NULLIF(TRIM(p.nationality), '') IS NOT NULL
            OR NULLIF(TRIM(p.country_of_residence), '') IS NOT NULL
          )) AS profile_complete,

      -- Live emails are unique, so this surfaces soft-deleted re-signups with
      -- the same address inside the period.
      (SELECT COALESCE(SUM(d.c - 1), 0)
         FROM (
           SELECT LOWER(u.email) AS email, COUNT(*) AS c
             FROM ${tables.users} u
            WHERE u.created_at BETWEEN :from AND :to
            GROUP BY 1
           HAVING COUNT(*) > 1
         ) d) AS duplicate_emails,

      (SELECT COUNT(*)
         FROM ${tables.verifications} v
        WHERE v.deleted_at IS NULL
          AND v.created_at BETWEEN :from AND :to
          AND v.status = 'rejected') AS rejected_verifications,

      (SELECT COUNT(*)
         FROM ${tables.verifications} v
        WHERE v.deleted_at IS NULL
          AND v.created_at BETWEEN :from AND :to
          AND v.status IN ('approved', 'rejected')) AS reviewed_verifications
    `,
    range,
  );
}

/* ------------------------------ marketplace ------------------------------ */

export function marketplaceProviders(range) {
  return runOne(
    `
    SELECT
      (SELECT COUNT(*)
         FROM ${tables.providers} sp
        WHERE sp.deleted_at IS NULL
          AND sp.created_at <= :to) AS total_providers,

      (SELECT COUNT(DISTINCT sp.id)
         FROM ${tables.providers} sp
        WHERE sp.deleted_at IS NULL
          AND sp.created_at <= :to
          AND (
            EXISTS (
              SELECT 1 FROM ${tables.orders} o
               WHERE o.service_provider_id = sp.id
                 AND o.deleted_at IS NULL
                 AND o.status IN ${PAID_STATUSES}
                 AND o.created_at BETWEEN :from AND :to
            )
            OR EXISTS (
              SELECT 1 FROM ${tables.services} s
               WHERE s.service_provider_id = sp.id
                 AND s.deleted_at IS NULL
                 AND s.status = 'approved'
                 AND s.is_paused = FALSE
            )
          )) AS active_providers,

      (SELECT COUNT(*)
         FROM ${tables.providers} sp
        WHERE sp.deleted_at IS NULL
          AND sp.created_at BETWEEN :from AND :to) AS new_providers,

      -- Churn = provider had a paid order in the 180 days before the range but
      -- none during it. Bounded so the previous-period scan stays cheap.
      (SELECT COUNT(DISTINCT o.service_provider_id)
         FROM ${tables.orders} o
        WHERE o.deleted_at IS NULL
          AND o.status IN ${PAID_STATUSES}
          AND o.created_at >= :churnFrom
          AND o.created_at < :from
          AND NOT EXISTS (
            SELECT 1 FROM ${tables.orders} o2
             WHERE o2.service_provider_id = o.service_provider_id
               AND o2.deleted_at IS NULL
               AND o2.status IN ${PAID_STATUSES}
               AND o2.created_at BETWEEN :from AND :to
          )) AS churned_providers
    `,
    range,
  );
}

export function marketplaceListings(range) {
  return runOne(
    `
    SELECT COUNT(*) FILTER (WHERE s.created_at <= :to) AS total,
           COUNT(*) FILTER (
             WHERE s.created_at <= :to
               AND s.status = 'approved'
               AND s.is_paused = FALSE
           ) AS live,
           COUNT(*) FILTER (WHERE s.created_at <= :to AND s.status = 'pending') AS pending,
           COUNT(*) FILTER (WHERE s.created_at <= :to AND s.status = 'rejected') AS rejected
      FROM ${tables.services} s
     WHERE s.deleted_at IS NULL
    `,
    range,
  );
}

export function marketplaceApprovalTime(range) {
  return runOne(
    `
    SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (
             ORDER BY EXTRACT(EPOCH FROM (s.updated_at - s.created_at)) / 3600
           ) AS median_hours
      FROM ${tables.services} s
     WHERE s.deleted_at IS NULL
       AND s.status = 'approved'
       AND s.updated_at BETWEEN :from AND :to
       AND s.updated_at >= s.created_at
    `,
    range,
  );
}

export function marketplaceOrderRates(range) {
  return runOne(
    `
    SELECT COUNT(*) FILTER (WHERE o.status IN ${PAID_STATUSES}) AS accepted,
           COUNT(*) FILTER (
             WHERE o.status IN ${PAID_STATUSES}
                OR o.status IN ('pending_acceptance', 'cancelled')
           ) AS requests,
           COUNT(*) FILTER (WHERE o.status = 'completed') AS completed,
           COUNT(*) FILTER (WHERE o.status IN ${PAID_STATUSES}) AS paid_orders
      FROM ${tables.orders} o
     WHERE o.deleted_at IS NULL
       AND o.created_at BETWEEN :from AND :to
    `,
    range,
  );
}

/** Median provider response time, shared by overview and marketplace. */
export function marketplaceResponseTime(range) {
  return runOne(
    `
    SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (
             ORDER BY EXTRACT(EPOCH FROM (a.accepted_at - c.created_at)) / 3600
           ) AS median_hours
      FROM (
        SELECT e.props->>'order_id' AS order_id, MIN(e.occurred_at) AS created_at
          FROM ${tables.events} e
         WHERE e.name = 'order_created'
           AND e.occurred_at BETWEEN :from AND :to
           AND e.props->>'order_id' IS NOT NULL
         GROUP BY 1
      ) c
      JOIN (
        SELECT e.props->>'order_id' AS order_id, MIN(e.occurred_at) AS accepted_at
          FROM ${tables.events} e
         WHERE e.name = 'order_accepted'
           AND e.occurred_at BETWEEN :from AND :to
           AND e.props->>'order_id' IS NOT NULL
         GROUP BY 1
      ) a USING (order_id)
     WHERE a.accepted_at >= c.created_at
    `,
    range,
  );
}

export function marketplaceConcentration(range) {
  return run(
    `
    WITH provider_gmv AS (
      SELECT o.service_provider_id AS provider_id,
             COALESCE(SUM(o.amount), 0) AS gmv_cents
        FROM ${tables.orders} o
       WHERE o.deleted_at IS NULL
         AND o.status IN ${PAID_STATUSES}
         AND o.created_at BETWEEN :from AND :to
       GROUP BY o.service_provider_id
    ),
    total AS (
      SELECT COALESCE(SUM(gmv_cents), 0) AS gmv_cents FROM provider_gmv
    )
    SELECT pg.provider_id,
           COALESCE(sp.name, 'unknown') AS name,
           pg.gmv_cents,
           t.gmv_cents AS total_gmv_cents
      FROM provider_gmv pg
      LEFT JOIN ${tables.providers} sp
        ON sp.id = pg.provider_id AND sp.deleted_at IS NULL
      CROSS JOIN total t
     ORDER BY pg.gmv_cents DESC
     LIMIT 10
    `,
    range,
  );
}

export function marketplaceByCategory(range) {
  return run(
    `
    SELECT COALESCE(c.title, 'unknown') AS category,
           COUNT(DISTINCT s.id) AS services,
           COUNT(DISTINCT o.id) AS orders,
           COALESCE(SUM(o.amount), 0) AS gmv_cents
      FROM ${tables.categories} c
      LEFT JOIN ${tables.subcategories} sc
        ON sc.category_id = c.id AND sc.deleted_at IS NULL
      LEFT JOIN ${tables.services} s
        ON s.subcategory_id = sc.id AND s.deleted_at IS NULL
      LEFT JOIN ${tables.orders} o
        ON o.service_id = s.id
       AND o.deleted_at IS NULL
       AND o.status IN ${PAID_STATUSES}
       AND o.created_at BETWEEN :from AND :to
     WHERE c.deleted_at IS NULL
     GROUP BY c.id, c.title
     ORDER BY gmv_cents DESC, services DESC
     LIMIT 20
    `,
    range,
  );
}

export function marketplaceByCountry(range) {
  return run(
    `
    WITH provider_country AS (
      -- A provider's country is the residence country of its root user.
      SELECT DISTINCT ON (ur.related_id)
             ur.related_id AS provider_id,
             COALESCE(NULLIF(UPPER(TRIM(p.country_of_residence)), ''), 'unknown') AS country
        FROM ${tables.roles} ur
        JOIN ${tables.providers} sp
          ON sp.id = ur.related_id AND sp.deleted_at IS NULL AND sp.created_at <= :to
        JOIN ${tables.users} u
          ON u.id = ur.user_id AND u.deleted_at IS NULL
        LEFT JOIN ${tables.profiles} p
          ON p.user_id = u.id AND p.deleted_at IS NULL
       WHERE ur.related_type = 'ServiceProvider'
         AND ur.related_id IS NOT NULL
       ORDER BY ur.related_id, ur.id
    )
    SELECT pc.country,
           COUNT(DISTINCT pc.provider_id) AS providers,
           COUNT(DISTINCT s.id) AS services
      FROM provider_country pc
      LEFT JOIN ${tables.services} s
        ON s.service_provider_id = pc.provider_id AND s.deleted_at IS NULL
     GROUP BY 1
     ORDER BY providers DESC, services DESC
     LIMIT 20
    `,
    range,
  );
}

/* -------------------------------- revenue -------------------------------- */

export function revenueTotals(range) {
  return runOne(
    `
    SELECT
      (SELECT COALESCE(SUM(o.amount), 0)
         FROM ${tables.orders} o
        WHERE o.deleted_at IS NULL
          AND o.status IN ${PAID_STATUSES}
          AND o.created_at BETWEEN :from AND :to) AS gmv_cents,

      (SELECT COALESCE(SUM(p.amount - p.amount_to_pay), 0)
         FROM ${tables.payouts} p
         JOIN ${tables.orders} o ON o.id = p.order_id AND o.deleted_at IS NULL
        WHERE p.deleted_at IS NULL
          AND o.status IN ${PAID_STATUSES}
          AND o.created_at BETWEEN :from AND :to) AS net_revenue_cents,

      (SELECT COUNT(*)
         FROM ${tables.orders} o
        WHERE o.deleted_at IS NULL
          AND o.status IN ${PAID_STATUSES}
          AND o.created_at BETWEEN :from AND :to) AS paid_orders,

      (SELECT COUNT(*)
         FROM ${tables.orders} o
        WHERE o.deleted_at IS NULL
          AND o.status = 'refunded'
          AND o.created_at BETWEEN :from AND :to) AS refunds,

      (SELECT COALESCE(SUM(o.amount), 0)
         FROM ${tables.orders} o
        WHERE o.deleted_at IS NULL
          AND o.status = 'refunded'
          AND o.created_at BETWEEN :from AND :to) AS refund_amount_cents,

      (SELECT COUNT(*)
         FROM ${tables.events} e
        WHERE e.name = 'payment_failed'
          AND e.occurred_at BETWEEN :from AND :to) AS failed_payments,

      (SELECT COALESCE(SUM(o.amount), 0)
         FROM ${tables.orders} o
        WHERE o.deleted_at IS NULL
          AND o.status = 'pending_completion'
          AND o.created_at BETWEEN :from AND :to) AS escrow_cents,

      (SELECT COALESCE(SUM(p.amount_to_pay), 0)
         FROM ${tables.payouts} p
        WHERE p.deleted_at IS NULL
          AND p.status = 'paid'
          AND p.created_at BETWEEN :from AND :to) AS payouts_cents
    `,
    range,
  );
}

export function revenueSeries(range) {
  return run(
    `
    SELECT ${dayKey("o.created_at")} AS day,
           COALESCE(SUM(o.amount), 0) AS gmv_cents,
           COUNT(*) AS orders
      FROM ${tables.orders} o
     WHERE o.deleted_at IS NULL
       AND o.status IN ${PAID_STATUSES}
       AND o.created_at BETWEEN :from AND :to
     GROUP BY 1
     ORDER BY 1
    `,
    range,
  );
}

export function revenueByCategory(range) {
  return run(
    `
    SELECT COALESCE(c.title, 'unknown') AS category,
           COUNT(DISTINCT o.id) AS orders,
           COALESCE(SUM(o.amount), 0) AS gmv_cents
      FROM ${tables.orders} o
      JOIN ${tables.services} s
        ON s.id = o.service_id AND s.deleted_at IS NULL
      JOIN ${tables.subcategories} sc
        ON sc.id = s.subcategory_id AND sc.deleted_at IS NULL
      JOIN ${tables.categories} c
        ON c.id = sc.category_id AND c.deleted_at IS NULL
     WHERE o.deleted_at IS NULL
       AND o.status IN ${PAID_STATUSES}
       AND o.created_at BETWEEN :from AND :to
     GROUP BY c.id, c.title
     ORDER BY gmv_cents DESC
     LIMIT 15
    `,
    range,
  );
}

export function revenueByCountry(range) {
  return run(
    `
    SELECT COALESCE(NULLIF(UPPER(TRIM(p.country_of_residence)), ''), 'unknown') AS country,
           COUNT(o.id) AS orders,
           COALESCE(SUM(o.amount), 0) AS gmv_cents
      FROM ${tables.orders} o
      JOIN ${tables.users} u ON u.id = o.user_id AND u.deleted_at IS NULL
      LEFT JOIN ${tables.profiles} p
        ON p.user_id = u.id AND p.deleted_at IS NULL
     WHERE o.deleted_at IS NULL
       AND o.status IN ${PAID_STATUSES}
       AND o.created_at BETWEEN :from AND :to
     GROUP BY 1
     ORDER BY gmv_cents DESC
     LIMIT 20
    `,
    range,
  );
}

export function revenueFailures(range) {
  return run(
    `
    SELECT COALESCE(NULLIF(TRIM(e.props->>'reason'), ''), 'unknown') AS reason,
           COUNT(*) AS total
      FROM ${tables.events} e
     WHERE e.name = 'payment_failed'
       AND e.occurred_at BETWEEN :from AND :to
     GROUP BY 1
     ORDER BY total DESC
     LIMIT 10
    `,
    range,
  );
}

/* ------------------------------- retention ------------------------------- */

export function retentionCohorts(range) {
  return run(
    `
    WITH reg AS (
      SELECT u.id AS user_id,
             DATE_TRUNC('month', (u.created_at AT TIME ZONE 'UTC')::date)::date AS cohort
        FROM ${tables.users} u
       WHERE u.deleted_at IS NULL
         AND u.created_at BETWEEN :from AND :to
    ),
    month_offsets AS (
      SELECT generate_series(0, 5) AS month_offset
    ),
    activity AS (
      SELECT DISTINCT o.user_id,
             DATE_TRUNC('month', (o.created_at AT TIME ZONE 'UTC')::date)::date AS activity_month
        FROM ${tables.orders} o
       WHERE o.deleted_at IS NULL
         AND o.status IN ${PAID_STATUSES}
         AND o.created_at BETWEEN :from AND :retentionTo
    )
    SELECT TO_CHAR(r.cohort, 'YYYY-MM') AS cohort,
           r.cohort AS cohort_date,
           COUNT(DISTINCT r.user_id) AS size,
           m.month_offset,
           COUNT(DISTINCT r.user_id) FILTER (
             WHERE a.activity_month =
                   (r.cohort + make_interval(months => m.month_offset))::date
           ) AS retained
      FROM reg r
      CROSS JOIN month_offsets m
      LEFT JOIN activity a ON a.user_id = r.user_id
     GROUP BY r.cohort, m.month_offset
     ORDER BY r.cohort, m.month_offset
    `,
    range,
  );
}

export function retentionRepeat(range) {
  return runOne(
    `
    WITH per_client AS (
      SELECT o.user_id,
             COUNT(*) AS order_count,
             COALESCE(SUM(o.amount), 0) AS gmv_cents
        FROM ${tables.orders} o
       WHERE o.deleted_at IS NULL
         AND o.status IN ${PAID_STATUSES}
         AND o.created_at BETWEEN :from AND :to
       GROUP BY o.user_id
    )
    SELECT COUNT(*) AS clients,
           COUNT(*) FILTER (WHERE order_count >= 2) AS repeat_clients,
           COALESCE(SUM(gmv_cents), 0) AS total_gmv_cents,
           COALESCE(SUM(gmv_cents) FILTER (WHERE order_count >= 2), 0) AS repeat_gmv_cents
      FROM per_client
    `,
    range,
  );
}

export function retentionProviderCohorts(range) {
  return run(
    `
    WITH reg AS (
      SELECT sp.id AS provider_id,
             DATE_TRUNC('month', (sp.created_at AT TIME ZONE 'UTC')::date)::date AS cohort
        FROM ${tables.providers} sp
       WHERE sp.deleted_at IS NULL
         AND sp.created_at BETWEEN :from AND :to
    ),
    month_offsets AS (
      SELECT generate_series(0, 5) AS month_offset
    ),
    activity AS (
      SELECT DISTINCT o.service_provider_id AS provider_id,
             DATE_TRUNC('month', (o.created_at AT TIME ZONE 'UTC')::date)::date AS activity_month
        FROM ${tables.orders} o
       WHERE o.deleted_at IS NULL
         AND o.status IN ${PAID_STATUSES}
         AND o.created_at BETWEEN :from AND :retentionTo
    )
    SELECT TO_CHAR(r.cohort, 'YYYY-MM') AS cohort,
           r.cohort AS cohort_date,
           COUNT(DISTINCT r.provider_id) AS size,
           m.month_offset,
           COUNT(DISTINCT r.provider_id) FILTER (
             WHERE a.activity_month =
                   (r.cohort + make_interval(months => m.month_offset))::date
           ) AS retained
      FROM reg r
      CROSS JOIN month_offsets m
      LEFT JOIN activity a ON a.provider_id = r.provider_id
     GROUP BY r.cohort, m.month_offset
     ORDER BY r.cohort, m.month_offset
    `,
    range,
  );
}

/* ------------------------------- operations ------------------------------ */

export function operationsVerification(range) {
  return runOne(
    `
    SELECT COUNT(*) FILTER (WHERE v.status = 'pending') AS pending,
           COUNT(*) FILTER (WHERE v.status = 'approved') AS approved,
           COUNT(*) FILTER (WHERE v.status = 'rejected') AS rejected,
           (SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (NOW() - v2.created_at)) / 3600), 0)
              FROM ${tables.verifications} v2
             WHERE v2.deleted_at IS NULL
               AND v2.status = 'pending') AS avg_age_hours
      FROM ${tables.verifications} v
     WHERE v.deleted_at IS NULL
       AND v.created_at BETWEEN :from AND :to
    `,
    range,
  );
}

export function operationsDisputes(range) {
  return runOne(
    `
    SELECT COUNT(*) FILTER (WHERE d.status = 'open') AS open_count,
           COUNT(*) FILTER (WHERE d.status = 'in_review') AS in_review,
           COUNT(*) FILTER (WHERE d.status = 'resolved') AS resolved,
           (SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (d2.resolved_at - d2.created_at)) / 3600), 0)
              FROM ${tables.disputes} d2
             WHERE d2.deleted_at IS NULL
               AND d2.status = 'resolved'
               AND d2.resolved_at BETWEEN :from AND :to
               AND d2.resolved_at >= d2.created_at) AS avg_resolution_hours,
           (SELECT CASE
                     WHEN COUNT(*) = 0 THEN 0
                     ELSE (COUNT(*) FILTER (
                             WHERE d2.refund_id IS NOT NULL OR d2.resolution = 'buyer_won'
                           ))::numeric / COUNT(*) * 100
                   END
              FROM ${tables.disputes} d2
             WHERE d2.deleted_at IS NULL
               AND d2.status = 'resolved'
               AND d2.resolved_at BETWEEN :from AND :to) AS refund_rate
      FROM ${tables.disputes} d
     WHERE d.deleted_at IS NULL
       AND d.created_at BETWEEN :from AND :to
    `,
    range,
  );
}

export function operationsReviews(range) {
  return runOne(
    `
    SELECT COUNT(*) AS total,
           COALESCE(AVG(r.rating), 0) AS avg_rating,
           COUNT(*) FILTER (WHERE r.rating <= 2) AS low_ratings
      FROM ${tables.reviews} r
     WHERE r.deleted_at IS NULL
       AND r.created_at BETWEEN :from AND :to
    `,
    range,
  );
}

export function operationsSupport(range) {
  return runOne(
    `
    SELECT COUNT(*) FILTER (
             WHERE sr.status IN ('received', 'in_review')
           ) AS open_count,
           COUNT(*) FILTER (WHERE sr.status = 'resolved') AS resolved,
           (SELECT COALESCE(
                     AVG(EXTRACT(EPOCH FROM (sr2.resolved_at - sr2.created_at)) / 3600),
                     0
                   )
              FROM ${tables.supportReports} sr2
             WHERE sr2.status = 'resolved'
               AND sr2.resolved_at IS NOT NULL
               AND sr2.created_at BETWEEN :from AND :to
               AND sr2.resolved_at >= sr2.created_at) AS avg_resolution_hours
      FROM ${tables.supportReports} sr
     WHERE sr.created_at BETWEEN :from AND :to
    `,
    range,
  );
}

const aggregationRepository = {
  overviewSummary,
  overviewSeries,
  trafficSeries,
  trafficChannels,
  trafficCountries,
  trafficLandingPages,
  trafficDevices,
  trafficLanguages,
  geographyCountries,
  geographyCorridors,
  registrationSeries,
  registrationsByRole,
  registrationsByCountry,
  registrationsByNationality,
  registrationFunnel,
  registrationCohorts,
  registrationTimeToValue,
  registrationQuality,
  marketplaceProviders,
  marketplaceListings,
  marketplaceApprovalTime,
  marketplaceOrderRates,
  marketplaceResponseTime,
  marketplaceConcentration,
  marketplaceByCategory,
  marketplaceByCountry,
  revenueTotals,
  revenueSeries,
  revenueByCategory,
  revenueByCountry,
  revenueFailures,
  retentionCohorts,
  retentionRepeat,
  retentionProviderCohorts,
  operationsVerification,
  operationsDisputes,
  operationsReviews,
  operationsSupport,
};

export default aggregationRepository;
