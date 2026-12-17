import aggregationRepository from "./aggregation.repository.js";
import { pathStats } from "../paths/paths.service.js";
import alertsService from "../alerts/alerts.service.js";

/**
 * Business logic for the Super Admin analytics endpoints.
 *
 * Responsibilities:
 * - resolve and compare date ranges (current + immediately preceding period),
 * - turn raw SQL strings/Decimals into plain JS numbers,
 * - compute derived rates with division-by-zero guards,
 * - shape responses exactly as the dashboard screens expect.
 *
 * Conventions: money is EUR rounded to 2 decimals; every "rate", "share",
 * "pct" and "conversion" field is a percentage (0-100), not a fraction.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_RANGE_DAYS = 30;
const MAX_RANGE_DAYS = 400;
const PREVIOUS_ACTIVITY_DAYS = 180;
const RETENTION_MONTHS = 6;
const COHORT_PERIODS = 6;
const CARD_LABEL_PREFIX = "analytics.overview.cards";

/* ------------------------------- primitives ------------------------------ */

const num = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const int = (value) => Math.round(num(value));

const round = (value, decimals = 2) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  const factor = 10 ** decimals;
  return Math.round((parsed + Number.EPSILON) * factor) / factor;
};

/** Cents -> EUR. */
const money = (cents) => round(num(cents) / 100, 2);

/** Percentage with a zero-denominator guard. */
const pct = (numerator, denominator) => {
  const bottom = num(denominator);
  if (bottom <= 0) return 0;
  return round((num(numerator) / bottom) * 100, 2);
};

const change = (current, previous) => {
  const before = num(previous);
  if (before === 0) return num(current) === 0 ? 0 : 100;
  return round(((num(current) - before) / Math.abs(before)) * 100, 2);
};

const clamp = (value, min, max) => Math.min(Math.max(num(value), min), max);

const startOfUtcDay = (date) =>
  new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );

const endOfUtcDay = (date) =>
  new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      23,
      59,
      59,
      999,
    ),
  );

const isDateOnly = (value) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim());

const parseDate = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const addMonths = (date, months) => {
  const result = new Date(date.getTime());
  result.setUTCMonth(result.getUTCMonth() + months);
  return result;
};

const dayString = (date) => date.toISOString().slice(0, 10);

const eachDay = (from, to) => {
  const cursor = startOfUtcDay(from).getTime();
  const end = startOfUtcDay(to).getTime();
  const days = [];
  for (
    let time = cursor;
    time <= end && days.length <= MAX_RANGE_DAYS + 1;
    time += DAY_MS
  ) {
    days.push(new Date(time).toISOString().slice(0, 10));
  }
  return days;
};

/**
 * Resolve `from`/`to` query strings into an inclusive UTC range plus the
 * same-length preceding period. Invalid input falls back to the defaults so a
 * bad query string never turns into a 500.
 */
export function resolveRange(fromRaw, toRaw) {
  const now = new Date();

  let to = parseDate(toRaw) || now;
  if (isDateOnly(toRaw)) to = endOfUtcDay(to);

  let from = parseDate(fromRaw);
  if (from) {
    if (isDateOnly(fromRaw)) from = startOfUtcDay(from);
  } else {
    from = startOfUtcDay(new Date(to.getTime() - (DEFAULT_RANGE_DAYS - 1) * DAY_MS));
  }

  if (from.getTime() > to.getTime()) {
    [from, to] = [to, from];
    if (isDateOnly(fromRaw)) to = endOfUtcDay(to);
  }

  const maxSpan = MAX_RANGE_DAYS * DAY_MS;
  if (to.getTime() - from.getTime() > maxSpan) {
    from = new Date(to.getTime() - maxSpan);
  }

  const duration = to.getTime() - from.getTime();
  const previousTo = new Date(from.getTime() - 1);
  const previousFrom = new Date(previousTo.getTime() - duration);

  return {
    from,
    to,
    prevFrom: previousFrom,
    prevTo: previousTo,
    days: Math.max(1, Math.ceil(duration / DAY_MS)),
    // Bounds for "previous activity" and retention look-ahead scans.
    churnFrom: new Date(from.getTime() - PREVIOUS_ACTIVITY_DAYS * DAY_MS),
    retentionTo: addMonths(to, RETENTION_MONTHS + 1),
  };
}

/* ------------------------------ shared shapes ---------------------------- */

const buildSummary = (row = {}) => {
  const paidOrders = int(row.paid_orders);
  const refundedOrders = int(row.refunded_orders);
  const failedPayments = int(row.failed_payments);

  return {
    visitors: int(row.visitors),
    registrations: int(row.registrations),
    activatedUsers: int(row.activated_users),
    paidOrders,
    gmv: money(row.gmv_cents),
    netRevenue: money(row.net_revenue_cents),
    disputeRate: pct(int(row.dispute_orders), paidOrders),
    refundRate: pct(refundedOrders, paidOrders + refundedOrders),
    paymentFailureRate: clamp(
      pct(failedPayments, paidOrders + failedPayments),
      0,
      100,
    ),
    verificationBacklog: int(row.verification_backlog),
    medianResponseHours: round(num(row.median_response_hours), 2),
    backlogAgeHours: round(num(row.backlog_age_hours), 2),
    top10ProviderShare: round(num(row.top10_provider_share), 2),
    northStar: int(row.north_star),
  };
};

const buildOverviewSeries = (range, rows) => {
  const byDay = new Map(rows.map((row) => [String(row.day).slice(0, 10), row]));
  return eachDay(range.from, range.to).map((day) => {
    const row = byDay.get(day) || {};
    return {
      date: day,
      visitors: int(row.visitors),
      registrations: int(row.registrations),
      paidOrders: int(row.paid_orders),
      gmv: money(row.gmv_cents),
    };
  });
};

const buildActivationCohorts = (rows) =>
  rows.map((row) => {
    const size = int(row.size);
    return {
      cohort: String(row.cohort),
      size,
      d7: pct(int(row.d7), size),
      d30: pct(int(row.d30), size),
      d90: pct(int(row.d90), size),
    };
  });

const buildCohorts = (rows) => {
  const cohorts = new Map();

  for (const row of rows) {
    const key = String(row.cohort);
    const size = int(row.size);
    if (!cohorts.has(key)) {
      cohorts.set(key, { cohort: key, size, periods: [] });
    }
    const entry = cohorts.get(key);
    entry.size = Math.max(entry.size, size);
    const retained = int(row.retained);
    entry.periods.push({
      offset: int(row.month_offset),
      retained,
      pct: pct(retained, entry.size),
    });
  }

  return [...cohorts.values()]
    .map((entry) => ({
      ...entry,
      periods: entry.periods
        .sort((a, b) => a.offset - b.offset)
        .slice(0, COHORT_PERIODS),
    }))
    .sort((a, b) => a.cohort.localeCompare(b.cohort));
};

/* -------------------------------- overview ------------------------------- */

export async function getOverview(range) {
  const [currentRow, previousRow, seriesRows] = await Promise.all([
    aggregationRepository.overviewSummary(range),
    aggregationRepository.overviewSummary({
      ...range,
      from: range.prevFrom,
      to: range.prevTo,
    }),
    aggregationRepository.overviewSeries(range),
  ]);

  const current = buildSummary(currentRow);
  const previous = buildSummary(previousRow);

  const card = (key, value, previousValue, format, invertDelta = false) => ({
    key,
    labelKey: `${CARD_LABEL_PREFIX}.${key}`,
    value,
    previous: previousValue,
    change: change(value, previousValue),
    format,
    ...(invertDelta ? { invertDelta: true } : {}),
  });

  const cards = [
    card("visitors", current.visitors, previous.visitors, "number"),
    card(
      "registrations",
      current.registrations,
      previous.registrations,
      "number",
    ),
    card(
      "activatedUsers",
      current.activatedUsers,
      previous.activatedUsers,
      "number",
    ),
    card("paidOrders", current.paidOrders, previous.paidOrders, "number"),
    card("gmv", current.gmv, previous.gmv, "money"),
    card("netRevenue", current.netRevenue, previous.netRevenue, "money"),
    card("disputeRate", current.disputeRate, previous.disputeRate, "percent", true),
    card(
      "verificationBacklog",
      current.verificationBacklog,
      previous.verificationBacklog,
      "number",
      true,
    ),
  ];

  // "What changed" strip: the five largest movements, positive or negative.
  const deltas = cards
    .map(({ key, labelKey, change: delta }) => ({ key, labelKey, change: delta }))
    .filter((item) => item.change !== 0)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
    .slice(0, 5);

  return {
    northStar: {
      value: current.northStar,
      previous: previous.northStar,
      change: change(current.northStar, previous.northStar),
    },
    cards,
    guardrails: {
      disputeRate: current.disputeRate,
      refundRate: current.refundRate,
      paymentFailureRate: current.paymentFailureRate,
      medianResponseHours: current.medianResponseHours,
      backlogAgeHours: current.backlogAgeHours,
      top10ProviderShare: current.top10ProviderShare,
    },
    deltas,
    series: buildOverviewSeries(range, seriesRows),
  };
}

/* --------------------------------- traffic ------------------------------- */

export async function getTraffic(range) {
  const [seriesRows, channelRows, countryRows, pageRows, deviceRows, languageRows] =
    await Promise.all([
      aggregationRepository.trafficSeries(range),
      aggregationRepository.trafficChannels(range),
      aggregationRepository.trafficCountries(range),
      aggregationRepository.trafficLandingPages(range),
      aggregationRepository.trafficDevices(range),
      aggregationRepository.trafficLanguages(range),
    ]);

  const series = (() => {
    const byDay = new Map(
      seriesRows.map((row) => [String(row.day).slice(0, 10), row]),
    );
    return eachDay(range.from, range.to).map((day) => {
      const row = byDay.get(day) || {};
      return {
        date: day,
        visitors: int(row.visitors),
        sessions: int(row.sessions),
        pageviews: int(row.pageviews),
      };
    });
  })();

  const totalCountryVisitors = int(countryRows[0]?.total_visitors);
  const totalLanguageVisitors = int(languageRows[0]?.total_visitors);

  return {
    series,
    channels: channelRows.map((row) => ({
      channel: row.channel,
      visitors: int(row.visitors),
      sessions: int(row.sessions),
    })),
    countries: countryRows.map((row) => ({
      country: row.country,
      visitors: int(row.visitors),
      sessions: int(row.sessions),
      share: pct(int(row.visitors), totalCountryVisitors),
    })),
    landingPages: pageRows.map((row) => ({
      path: row.path,
      visitors: int(row.visitors),
    })),
    devices: deviceRows.map((row) => ({
      device: row.device,
      visitors: int(row.visitors),
      share: pct(int(row.visitors), int(row.total_visitors)),
    })),
    languages: languageRows.map((row) => ({
      locale: row.locale,
      visitors: int(row.visitors),
      share: pct(int(row.visitors), totalLanguageVisitors),
    })),
  };
}

/* -------------------------------- geography ------------------------------ */

export async function getGeography(range) {
  const [countryRows, corridorRows] = await Promise.all([
    aggregationRepository.geographyCountries(range),
    aggregationRepository.geographyCorridors(range),
  ]);

  return {
    countries: countryRows.map((row) => ({
      country: row.country,
      visitors: int(row.visitors),
      registrations: int(row.registrations),
      paidOrders: int(row.paid_orders),
      gmv: money(row.gmv_cents),
    })),
    corridors: corridorRows.map((row) => {
      const registrations = int(row.registrations);
      const paidOrders = int(row.paid_orders);
      return {
        nationality: row.nationality,
        countryOfResidence: row.country_of_residence,
        registrations,
        activated: int(row.activated),
        paidOrders,
        gmv: money(row.gmv_cents),
        // Paying *users*, not orders: a single client with many orders must not
        // push conversion above 100%.
        conversion: pct(int(row.paying_users), registrations),
      };
    }),
  };
}

/* ------------------------------ registrations ---------------------------- */

export async function getRegistrations(range) {
  const [
    seriesRows,
    roleRows,
    countryRows,
    nationalityRows,
    funnelRow,
    cohortRows,
    timeToValueRow,
    qualityRow,
  ] = await Promise.all([
    aggregationRepository.registrationSeries(range),
    aggregationRepository.registrationsByRole(range),
    aggregationRepository.registrationsByCountry(range),
    aggregationRepository.registrationsByNationality(range),
    aggregationRepository.registrationFunnel(range),
    aggregationRepository.registrationCohorts(range),
    aggregationRepository.registrationTimeToValue(range),
    aggregationRepository.registrationQuality(range),
  ]);

  const seriesRowsByDay = new Map(
    seriesRows.map((row) => [String(row.day).slice(0, 10), row]),
  );
  const series = eachDay(range.from, range.to).map((day) => ({
    date: day,
    count: int((seriesRowsByDay.get(day) || {}).total),
  }));

  const registered = int(funnelRow.signup_submitted);
  const signupStarted = Math.max(int(funnelRow.signup_started), registered);

  return {
    series,
    byRole: roleRows.map((row) => ({
      role: row.role,
      count: int(row.total),
    })),
    byCountry: countryRows.map((row) => ({
      country: row.value,
      count: int(row.total),
    })),
    byNationality: nationalityRows.map((row) => ({
      nationality: row.value,
      count: int(row.total),
    })),
    funnel: {
      signupStarted,
      signupSubmitted: registered,
      emailVerified: int(funnelRow.email_verified),
      profileCompleted: int(funnelRow.profile_completed),
      firstAction: int(funnelRow.first_action),
      firstOrder: int(funnelRow.first_order),
    },
    cohorts: buildActivationCohorts(cohortRows),
    timeToValue: {
      medianHours: round(num(timeToValueRow.median_hours), 2),
      p90Hours: round(num(timeToValueRow.p90_hours), 2),
    },
    quality: {
      verifiedPct: pct(int(qualityRow.verified), int(qualityRow.registrations)),
      profileCompletePct: pct(
        int(qualityRow.profile_complete),
        int(qualityRow.registrations),
      ),
      duplicateEmails: int(qualityRow.duplicate_emails),
      providerRejectionRate: pct(
        int(qualityRow.rejected_verifications),
        int(qualityRow.reviewed_verifications),
      ),
    },
  };
}

/* ------------------------------- marketplace ----------------------------- */

export async function getMarketplace(range) {
  const [
    providerRow,
    listingRow,
    approvalRow,
    rateRow,
    responseRow,
    concentrationRows,
    categoryRows,
    countryRows,
  ] = await Promise.all([
    aggregationRepository.marketplaceProviders(range),
    aggregationRepository.marketplaceListings(range),
    aggregationRepository.marketplaceApprovalTime(range),
    aggregationRepository.marketplaceOrderRates(range),
    aggregationRepository.marketplaceResponseTime(range),
    aggregationRepository.marketplaceConcentration(range),
    aggregationRepository.marketplaceByCategory(range),
    aggregationRepository.marketplaceByCountry(range),
  ]);

  return {
    providers: {
      total: int(providerRow.total_providers),
      active: int(providerRow.active_providers),
      new: int(providerRow.new_providers),
      churned: int(providerRow.churned_providers),
    },
    listings: {
      total: int(listingRow.total),
      live: int(listingRow.live),
      pending: int(listingRow.pending),
      rejected: int(listingRow.rejected),
    },
    approval: {
      medianHours: round(num(approvalRow.median_hours), 2),
    },
    acceptance: {
      rate: pct(int(rateRow.accepted), int(rateRow.requests)),
    },
    fill: {
      rate: pct(int(rateRow.completed), int(rateRow.paid_orders)),
    },
    response: {
      medianHours: round(num(responseRow.median_hours), 2),
    },
    concentration: concentrationRows.map((row) => ({
      providerId: int(row.provider_id),
      name: row.name,
      share: pct(num(row.gmv_cents), num(row.total_gmv_cents)),
    })),
    byCategory: categoryRows.map((row) => ({
      category: row.category,
      services: int(row.services),
      orders: int(row.orders),
      gmv: money(row.gmv_cents),
    })),
    byCountry: countryRows.map((row) => ({
      country: row.country,
      providers: int(row.providers),
      services: int(row.services),
    })),
  };
}

/* --------------------------------- revenue ------------------------------- */

export async function getRevenue(range) {
  const [totalRow, seriesRows, categoryRows, countryRows, failureRows] =
    await Promise.all([
      aggregationRepository.revenueTotals(range),
      aggregationRepository.revenueSeries(range),
      aggregationRepository.revenueByCategory(range),
      aggregationRepository.revenueByCountry(range),
      aggregationRepository.revenueFailures(range),
    ]);

  const gmv = money(totalRow.gmv_cents);
  const netRevenue = money(totalRow.net_revenue_cents);
  const paidOrders = int(totalRow.paid_orders);

  const seriesByDay = new Map(
    seriesRows.map((row) => [String(row.day).slice(0, 10), row]),
  );
  const series = eachDay(range.from, range.to).map((day) => {
    const row = seriesByDay.get(day) || {};
    return {
      date: day,
      gmv: money(row.gmv_cents),
      orders: int(row.orders),
    };
  });

  return {
    totals: {
      gmv,
      netRevenue,
      takeRate: pct(netRevenue, gmv),
      aov: paidOrders > 0 ? round(gmv / paidOrders, 2) : 0,
      paidOrders,
      refunds: int(totalRow.refunds),
      refundAmount: money(totalRow.refund_amount_cents),
      failedPayments: int(totalRow.failed_payments),
      escrow: money(totalRow.escrow_cents),
      payouts: money(totalRow.payouts_cents),
    },
    series,
    byCategory: categoryRows.map((row) => ({
      category: row.category,
      gmv: money(row.gmv_cents),
      orders: int(row.orders),
    })),
    byCountry: countryRows.map((row) => ({
      country: row.country,
      gmv: money(row.gmv_cents),
      orders: int(row.orders),
    })),
    failures: failureRows.map((row) => ({
      reason: row.reason,
      count: int(row.total),
    })),
  };
}

/* -------------------------------- retention ------------------------------ */

export async function getRetention(range) {
  const [cohortRows, repeatRow, providerCohortRows] = await Promise.all([
    aggregationRepository.retentionCohorts(range),
    aggregationRepository.retentionRepeat(range),
    aggregationRepository.retentionProviderCohorts(range),
  ]);

  const clients = int(repeatRow.clients);
  const repeatClients = int(repeatRow.repeat_clients);

  return {
    cohorts: buildCohorts(cohortRows),
    repeatRate: pct(repeatClients, clients),
    repeatGmvShare: pct(
      num(repeatRow.repeat_gmv_cents),
      num(repeatRow.total_gmv_cents),
    ),
    providerRetention: buildCohorts(providerCohortRows),
  };
}

/* ------------------------------- operations ------------------------------ */

export async function getOperations(range) {
  const [verificationRow, disputeRow, reviewRow, supportRow] = await Promise.all([
    aggregationRepository.operationsVerification(range),
    aggregationRepository.operationsDisputes(range),
    aggregationRepository.operationsReviews(range),
    aggregationRepository.operationsSupport(range),
  ]);

  const approved = int(verificationRow.approved);
  const rejected = int(verificationRow.rejected);
  const supportResolved = int(supportRow.resolved);

  return {
    verification: {
      pending: int(verificationRow.pending),
      approved,
      rejected,
      avgAgeHours: round(num(verificationRow.avg_age_hours), 2),
      passRate: pct(approved, approved + rejected),
    },
    disputes: {
      open: int(disputeRow.open_count),
      inReview: int(disputeRow.in_review),
      resolved: int(disputeRow.resolved),
      avgResolutionHours: round(num(disputeRow.avg_resolution_hours), 2),
      refundRate: round(num(disputeRow.refund_rate), 2),
    },
    reviews: {
      count: int(reviewRow.total),
      avgRating: round(num(reviewRow.avg_rating), 2),
      lowRatings: int(reviewRow.low_ratings),
    },
    support: {
      open: int(supportRow.open_count),
      resolved: supportResolved,
      avgResolutionHours:
        supportResolved > 0 ? round(num(supportRow.avg_resolution_hours), 2) : 0,
    },
  };
}

/* ---------------------------------- paths -------------------------------- */

export async function getPaths(range) {
  // Agent F owns path persistence and exposes the canonical aggregation.
  const stats = await pathStats(range.from, range.to);

  const steps = (stats.steps || []).map((step, index) => {
    const completed = int(step.count);
    // No journey order is stored, so drop-off is measured against the
    // previous (larger) step bucket; the first bucket uses all path starts.
    const reference =
      index === 0 ? int(stats.starts) : int(stats.steps[index - 1].count);
    return {
      stepId: step.stepId,
      completed,
      dropOff: Math.max(reference - completed, 0),
    };
  });

  return {
    starts: int(stats.starts),
    completed: int(stats.completed),
    completionRate: pct(stats.completed, stats.starts),
    byPath: (stats.byPath || []).map((row) => ({
      pathId: row.pathId,
      starts: int(row.starts),
      completed: int(row.completed),
      completionRate: pct(row.completed, row.starts),
    })),
    steps,
    byCountry: (stats.byCountry || []).map((row) => ({
      country: row.country,
      starts: int(row.starts),
      completed: int(row.completed),
    })),
  };
}

/* ---------------------------------- alerts ------------------------------- */

export async function getAlerts(range) {
  // Agent D owns alert rules, dedupe and admin notifications. Evaluate the
  // last complete day of the requested range; when the range ends today the
  // service falls back to yesterday so a partial day cannot trigger alerts.
  const todayStart = startOfUtcDay(new Date());
  const day = range.to.getTime() < todayStart.getTime() ? range.to : undefined;

  const { alerts } = await alertsService.evaluateAlerts(day ? { day } : {});
  return { alerts: Array.isArray(alerts) ? alerts : [] };
}

/* ---------------------------------- export ------------------------------- */

const csvCell = (value) => {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const toCsv = (headers, rows) =>
  [headers, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n")
    .concat("\r\n");

const EXPORT_METRICS = new Set([
  "visitors",
  "registrations",
  "orders",
  "gmv",
  "countries",
]);

export async function getExport(range, metricRaw) {
  const metric =
    typeof metricRaw === "string" && EXPORT_METRICS.has(metricRaw)
      ? metricRaw
      : "overview";

  const filename = `analytics-${metric}-${dayString(range.from)}-${dayString(
    range.to,
  )}.csv`;

  if (metric === "countries") {
    const rows = await aggregationRepository.trafficCountries(range);
    const total = int(rows[0]?.total_visitors);
    const csv = toCsv(
      ["country", "visitors", "sessions", "share"],
      rows.map((row) => [
        row.country,
        int(row.visitors),
        int(row.sessions),
        pct(int(row.visitors), total),
      ]),
    );
    return { csv, filename };
  }

  const series = buildOverviewSeries(
    range,
    await aggregationRepository.overviewSeries(range),
  );

  const definitions = {
    visitors: {
      headers: ["date", "visitors"],
      row: (entry) => [entry.date, entry.visitors],
    },
    registrations: {
      headers: ["date", "registrations"],
      row: (entry) => [entry.date, entry.registrations],
    },
    orders: {
      headers: ["date", "paidOrders"],
      row: (entry) => [entry.date, entry.paidOrders],
    },
    gmv: {
      headers: ["date", "gmv"],
      row: (entry) => [entry.date, entry.gmv],
    },
    overview: {
      headers: ["date", "visitors", "registrations", "paidOrders", "gmv"],
      row: (entry) => [
        entry.date,
        entry.visitors,
        entry.registrations,
        entry.paidOrders,
        entry.gmv,
      ],
    },
  };

  const definition = definitions[metric] || definitions.overview;
  return {
    csv: toCsv(definition.headers, series.map(definition.row)),
    filename,
  };
}

const aggregationService = {
  resolveRange,
  getOverview,
  getTraffic,
  getGeography,
  getRegistrations,
  getMarketplace,
  getRevenue,
  getRetention,
  getOperations,
  getPaths,
  getAlerts,
  getExport,
};

export default aggregationService;
