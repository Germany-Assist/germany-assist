import { Op } from "sequelize";
import {
  minimizeStripePayload,
  isMinimizedStripePayload,
} from "../../database/models/stripe_event.js";
import { daysAgo, destroyRows, isBefore, zeroCounts } from "./retention.helpers.js";

export const OPERATIONAL_CATEGORIES = Object.freeze([
  "expired_tokens",
  "notifications",
  "analytics_events",
  "analytics_sessions",
  "analytics_consents",
  "path_progress",
  "provider_team_invites",
  "stripe_event_payloads",
]);

async function purgeExpiredTokens({ models, config, now, dryRun }) {
  const cutoff = daysAgo(now, config.tokensGraceDays);
  const rows = await models.Token.findAll({
    where: { expiresAt: { [Op.lt]: cutoff } },
  });
  const targets = rows.filter((row) => isBefore(row.expiresAt, cutoff));
  const deleted = await destroyRows(models.Token, targets, { dryRun });
  return { ...zeroCounts(), found: targets.length, deleted };
}

async function purgeNotifications({ models, config, now, dryRun }) {
  const readCutoff = daysAgo(now, config.notificationReadDays);
  const unreadCutoff = daysAgo(now, config.notificationUnreadDays);
  const rows = await models.Notification.findAll({
    where: {
      [Op.or]: [
        { isRead: true, createdAt: { [Op.lt]: readCutoff } },
        {
          [Op.or]: [{ isRead: false }, { isRead: null }],
          createdAt: { [Op.lt]: unreadCutoff },
        },
      ],
    },
  });
  const targets = rows.filter((row) =>
    row.isRead === true
      ? isBefore(row.createdAt, readCutoff)
      : isBefore(row.createdAt, unreadCutoff),
  );
  const deleted = await destroyRows(models.Notification, targets, { dryRun });
  return { ...zeroCounts(), found: targets.length, deleted };
}

async function purgeAnalyticsEvents({ models, config, now, dryRun }) {
  const cutoff = daysAgo(now, config.analyticsDays);
  const rows = await models.AnalyticsEvent.findAll({
    where: { occurredAt: { [Op.lt]: cutoff } },
  });
  const targets = rows.filter((row) =>
    isBefore(row.occurredAt ?? row.receivedAt, cutoff),
  );
  const deleted = await destroyRows(models.AnalyticsEvent, targets, { dryRun });
  return { ...zeroCounts(), found: targets.length, deleted };
}

async function purgeAnalyticsSessions({ models, config, now, dryRun }) {
  const cutoff = daysAgo(now, config.analyticsDays);
  const rows = await models.AnalyticsSession.findAll({
    where: { startedAt: { [Op.lt]: cutoff } },
  });
  const targets = rows.filter((row) => isBefore(row.startedAt, cutoff));
  const deleted = await destroyRows(models.AnalyticsSession, targets, { dryRun });
  return { ...zeroCounts(), found: targets.length, deleted };
}

async function purgeAnalyticsConsents({ models, config, now, dryRun }) {
  const cutoff = daysAgo(now, config.analyticsConsentDays);
  const rows = await models.AnalyticsConsent.findAll({
    where: { createdAt: { [Op.lt]: cutoff } },
  });
  const targets = rows.filter((row) => isBefore(row.createdAt, cutoff));
  const deleted = await destroyRows(models.AnalyticsConsent, targets, { dryRun });
  return { ...zeroCounts(), found: targets.length, deleted };
}

async function purgePathProgress({ models, config, now, dryRun }) {
  const cutoff = daysAgo(now, config.pathProgressDays);
  const rows = await models.PathProgress.findAll({
    where: {
      [Op.or]: [
        { updatedAt: { [Op.lt]: cutoff } },
        { updatedAt: null, startedAt: { [Op.lt]: cutoff } },
      ],
    },
  });
  const targets = rows.filter((row) =>
    isBefore(row.updatedAt ?? row.startedAt, cutoff),
  );
  const deleted = await destroyRows(models.PathProgress, targets, { dryRun });
  return { ...zeroCounts(), found: targets.length, deleted };
}

function isRetiredInvite(row, cutoff) {
  if (isBefore(row.expiresAt, cutoff)) return true;
  if (row.status === "accepted") {
    return isBefore(row.acceptedAt ?? row.updatedAt, cutoff);
  }
  if (row.status === "revoked" || row.status === "expired") {
    return isBefore(row.updatedAt ?? row.expiresAt, cutoff);
  }
  return false;
}

async function purgeProviderTeamInvites({ models, config, now, dryRun }) {
  const cutoff = daysAgo(now, config.inviteDays);
  const rows = await models.ProviderTeamInvite.findAll({
    where: {
      [Op.or]: [
        { expiresAt: { [Op.lt]: cutoff } },
        { status: "accepted", acceptedAt: { [Op.lt]: cutoff } },
        {
          status: { [Op.in]: ["revoked", "expired"] },
          updatedAt: { [Op.lt]: cutoff },
        },
      ],
    },
  });
  const targets = rows.filter((row) => isRetiredInvite(row, cutoff));
  const deleted = await destroyRows(models.ProviderTeamInvite, targets, {
    dryRun,
    force: true,
  });
  return { ...zeroCounts(), found: targets.length, deleted };
}

async function stripStripeEventPayloads({ models, config, now, dryRun }) {
  const cutoff = daysAgo(now, config.stripePayloadDays);
  const rows = await models.StripeEvent.findAll({
    where: { createdAt: { [Op.lt]: cutoff } },
  });
  const targets = rows.filter(
    (row) =>
      isBefore(row.createdAt, cutoff) &&
      row.payload !== undefined &&
      row.payload !== null &&
      !isMinimizedStripePayload(row.payload),
  );
  let anonymized = 0;
  if (!dryRun) {
    for (const row of targets) {
      if (row.id === undefined || row.id === null) continue;
      const minimized = minimizeStripePayload(row.payload, {
        id: row.id,
        type: row.type,
        objectId: row.objectId,
        status: row.status,
      });
      await models.StripeEvent.update(
        { payload: minimized },
        { where: { id: row.id } },
      );
      anonymized += 1;
    }
  }
  return { ...zeroCounts(), found: targets.length, anonymized };
}

export const OPERATIONAL_PURGES = Object.freeze({
  expired_tokens: purgeExpiredTokens,
  notifications: purgeNotifications,
  analytics_events: purgeAnalyticsEvents,
  analytics_sessions: purgeAnalyticsSessions,
  analytics_consents: purgeAnalyticsConsents,
  path_progress: purgePathProgress,
  provider_team_invites: purgeProviderTeamInvites,
  stripe_event_payloads: stripStripeEventPayloads,
});
