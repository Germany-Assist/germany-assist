import cron from "node-cron";
import { Op } from "sequelize";
import db from "../database/index.js";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import rollupsService from "../modules/analytics/rollups/rollups.service.js";
import alertsService from "../modules/analytics/alerts/alerts.service.js";
import emailService from "../services/email/email.service.js";
import analyticsDigest from "../services/email/templates/analyticsDigest.js";

/**
 * Analytics schedules.
 *
 * - 02:10 every day: recompute yesterday's rollups, then evaluate alerts.
 * - 08:00 every day (Europe/Berlin): daily pulse digest email + in-app notice.
 * - 09:00 every Monday (Europe/Berlin): weekly business review digest.
 *
 * Every task swallows its own errors: a cron failure must never crash the API.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const DIGEST_URL = "/dashboard/analytics";
const EMAIL_BATCH_SIZE = 40;

const toDayString = (date) => date.toISOString().slice(0, 10);

const shiftDay = (dayString, delta) =>
  toDayString(
    new Date(new Date(`${dayString}T00:00:00.000Z`).getTime() + delta * DAY_MS),
  );

const yesterdayUtc = () => toDayString(new Date(Date.now() - DAY_MS));

const asNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatCount = (value) => asNumber(value).toLocaleString("en-IE");

const safeTask = (name, task) => async () => {
  try {
    await task();
  } catch (error) {
    errorLogger(`analytics cron (${name}) failed`, error);
  }
};

function chunk(list, size) {
  const chunks = [];
  for (let index = 0; index < list.length; index += size) {
    chunks.push(list.slice(index, index + size));
  }
  return chunks;
}

async function getSuperAdminEmails() {
  const users = await db.User.findAll({
    attributes: ["id", "email"],
    where: { isVerified: true },
    include: [
      {
        model: db.UserRole,
        attributes: [],
        where: { role: "super_admin" },
        required: true,
      },
    ],
  });
  return [
    ...new Set(
      users
        .map((user) => String(user.email || "").trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
}

async function notificationExists(predicate) {
  const since = new Date(Date.now() - 2 * DAY_MS);
  const rows = await db.Notification.findAll({
    where: { isAdmin: true, createdAt: { [Op.gte]: since } },
    attributes: ["metadata"],
    raw: true,
  });
  return rows.some((row) => predicate(row.metadata || {}));
}

async function notifyDigest(kind, data) {
  const date = data.date;
  const exists = await notificationExists(
    (metadata) =>
      metadata.analyticsDigest === kind && metadata.date === date,
  );
  if (exists) return false;

  const summary =
    kind === "daily"
      ? `Daily pulse ${date}: ${formatCount(data.visitors)} visitors, ${formatCount(
          data.registrations,
        )} registrations, ${formatCount(data.paidOrders)} paid orders, GMV ${formatCount(
          Math.round(asNumber(data.gmvEur)),
        )} EUR.`
      : `Weekly review ${data.periodLabel}: ${formatCount(
          data.visitors,
        )} visitors, ${formatCount(data.registrations)} registrations, GMV ${formatCount(
          Math.round(asNumber(data.gmvEur)),
        )} EUR.`;

  await db.Notification.create({
    isAdmin: true,
    type: "info",
    message: summary,
    url: DIGEST_URL,
    metadata: { analyticsDigest: kind, date },
  });
  return true;
}

async function sendDigest(kind, data) {
  const isDaily = kind === "daily";
  const subject = isDaily
    ? `Germany Assist · daily pulse · ${data.date}`
    : `Germany Assist · weekly business review · ${data.periodLabel}`;
  const html = isDaily
    ? analyticsDigest.dailyDigest(data)
    : analyticsDigest.weeklyDigest(data);

  let recipients = [];
  try {
    recipients = await getSuperAdminEmails();
  } catch (error) {
    errorLogger(`analytics digest (${kind}): recipient lookup failed`, error);
  }

  let delivered = 0;
  for (const batch of chunk(recipients, EMAIL_BATCH_SIZE)) {
    const result = await emailService.sendEmail({
      to: batch,
      subject,
      html,
    });
    if (result?.sent) delivered += batch.length;
  }

  await notifyDigest(kind, data);
  infoLogger(
    `analytics digest (${kind}) delivered to ${delivered}/${recipients.length} super admin(s)`,
  );
}

const mapRollupTotals = (totals) => ({
  visitors: asNumber(totals.visitors),
  sessions: asNumber(totals.sessions),
  registrations: asNumber(totals.registrations),
  verifiedRegistrations: asNumber(totals.verified_registrations),
  activatedUsers: asNumber(totals.activated_users),
  paidOrders: asNumber(totals.paid_orders),
  gmvEur: asNumber(totals.gmv_eur),
  netRevenueEur: asNumber(totals.net_revenue_eur),
  disputesOpened: asNumber(totals.disputes_opened),
});

async function evaluateForDigest(day) {
  try {
    const { alerts } = await alertsService.evaluateAlerts({ day });
    return alerts?.[0] || null;
  } catch (error) {
    errorLogger(`analytics digest: alert evaluation failed for ${day}`, error);
    return null;
  }
}

async function buildDailyDigestData(day) {
  const totals = await rollupsService.getDailyTotals(day);
  const { start } = rollupsService.dayBounds(day);
  const end = new Date(start.getTime() + DAY_MS);

  const [failedPayments, verificationBacklog, topAlert] = await Promise.all([
    alertsService.countFailedPayments(start, end).catch((error) => {
      errorLogger("analytics digest: failed payment count failed", error);
      return 0;
    }),
    alertsService.countVerificationBacklog().catch((error) => {
      errorLogger("analytics digest: verification backlog count failed", error);
      return 0;
    }),
    evaluateForDigest(day),
  ]);

  return {
    date: day,
    periodLabel: day,
    days: 1,
    ...mapRollupTotals(totals),
    failedPayments,
    verificationBacklog,
    topAlert,
  };
}

async function buildWeeklyDigestData(from, to) {
  const totals = await rollupsService.getRangeTotals(from, to);
  const start = new Date(`${from}T00:00:00.000Z`);
  const end = new Date(new Date(`${to}T00:00:00.000Z`).getTime() + DAY_MS);

  const [failedPayments, verificationBacklog, topAlert] = await Promise.all([
    alertsService.countFailedPayments(start, end).catch((error) => {
      errorLogger("analytics digest: failed payment count failed", error);
      return 0;
    }),
    alertsService.countVerificationBacklog().catch((error) => {
      errorLogger("analytics digest: verification backlog count failed", error);
      return 0;
    }),
    evaluateForDigest(to),
  ]);

  return {
    date: to,
    from,
    to,
    periodLabel: `${from} → ${to}`,
    days: 7,
    ...mapRollupTotals(totals),
    failedPayments,
    verificationBacklog,
    topAlert,
  };
}

const rollupTask = cron.schedule(
  "10 2 * * *",
  safeTask("rollups", async () => {
    const day = yesterdayUtc();
    const result = await rollupsService.computeDailyMetrics(day);
    infoLogger(`analytics rollups ${day}: ${result?.written ?? 0} rows`);

    const { alerts } = await alertsService.evaluateAlerts({ day });
    infoLogger(`analytics alerts ${day}: ${alerts?.length ?? 0} raised`);
  }),
);

const dailyDigestTask = cron.schedule(
  "0 8 * * *",
  safeTask("dailyDigest", async () => {
    const day = yesterdayUtc();
    await rollupsService.computeDailyMetrics(day);
    const data = await buildDailyDigestData(day);
    await sendDigest("daily", data);
  }),
  { timezone: "Europe/Berlin" },
);

const weeklyDigestTask = cron.schedule(
  "0 9 * * 1",
  safeTask("weeklyDigest", async () => {
    const to = yesterdayUtc();
    const from = shiftDay(to, -6);
    await rollupsService.computeRange(from, to);
    const data = await buildWeeklyDigestData(from, to);
    await sendDigest("weekly", data);
  }),
  { timezone: "Europe/Berlin" },
);

const tasks = [rollupTask, dailyDigestTask, weeklyDigestTask];

const analyticsCron = {
  stop: () => tasks.forEach((task) => task.stop()),
  tasks,
};

export default analyticsCron;
