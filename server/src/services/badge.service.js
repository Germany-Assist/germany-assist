import db from "../database/index.js";
import { Op } from "sequelize";
import {
  PERFORMANCE_BADGES,
  credentialFor,
} from "../configs/qualityGates.js";
import { errorLogger, infoLogger } from "../utils/loggers.js";

const QUALIFICATION_BADGES = {
  certified_teacher: {
    name: "Certified Teacher",
    icon: "🎓",
    description:
      "Teaching credential for Goethe, TELC, TestDaF or an equivalent exam.",
  },
  certified_examiner: {
    name: "Certified Examiner",
    icon: "📜",
    description: "Certified examiner for a recognised German language exam.",
  },
  expert_teacher: {
    name: "Expert Teacher",
    icon: "🎓",
    description: "University degree in Germanistics (DaF/DaZ).",
  },
  certified_exam_center: {
    name: "Certified Exam Center",
    icon: "🏫",
    description: "Accredited official exam centre.",
  },
  certified_coach: {
    name: "Certified Coach",
    icon: "🏅",
    description: "ICF, EMCC or equivalent professional coaching credential.",
  },
  german_market_expert: {
    name: "German Market Expert",
    icon: "📊",
    description: "Documented German-market coaching experience.",
  },
  sworn_translator: {
    name: "Sworn Translator",
    icon: "⚖️",
    description: "Court-appointed sworn translator with official stamp.",
  },
  certified_translator: {
    name: "Certified Translator",
    icon: "📝",
    description: "Official translation or linguistics degree.",
  },
  licensed_agency: {
    name: "Licensed Agency",
    icon: "🏢",
    description: "Commercial recruitment licence verified.",
  },
  certified_recruiter: {
    name: "Certified Recruiter",
    icon: "💼",
    description: "Documented placement track record.",
  },
  licensed_consultant: {
    name: "Licensed Consultant",
    icon: "✅",
    description: "Licensed or registered immigration consultancy.",
  },
  certified_consultant: {
    name: "Certified Consultant",
    icon: "✅",
    description: "Anonymised visa-granted cases verified.",
  },
  recognition_expert: {
    name: "Recognition Expert",
    icon: "🏥",
    description: "Verified Defizitbescheid or Approbation case evidence.",
  },
  local_relocation_expert: {
    name: "Local Relocation Expert",
    icon: "🏠",
    description: "Proof of local residence and relocation experience.",
  },
  admission_expert: {
    name: "Admission Expert",
    icon: "🎯",
    description: "Documented university admission placements.",
  },
};

function badgeCatalogEntries() {
  const entries = [];
  let sort = 0;
  for (const [key, badge] of Object.entries(QUALIFICATION_BADGES)) {
    entries.push({
      key,
      name: badge.name,
      kind: "qualification",
      description: badge.description,
      icon: badge.icon,
      sortOrder: sort++,
      validityDays: null,
    });
  }
  for (const [key, badge] of Object.entries(PERFORMANCE_BADGES)) {
    entries.push({
      key,
      name: badge.name,
      kind: "performance",
      description: badge.description,
      icon: "⚡",
      sortOrder: sort++,
      validityDays: badge.validityDays,
    });
  }
  return entries;
}

export async function ensureBadgeCatalog() {
  const entries = badgeCatalogEntries();
  for (const entry of entries) {
    // upsert keeps code-owned names, descriptions and validity windows in sync
    // when the catalogue changes, instead of freezing the first insert forever.
    await db.Badge.upsert(entry);
  }
  return entries.length;
}

function badgeKeyForCredential(credentialKey) {
  return credentialFor(credentialKey)?.badge || null;
}

/**
 * Writes an in-app notification the first time a badge is earned. Badge
 * awards must never fail because the notification failed, so errors are
 * logged and swallowed.
 */
async function notifyBadgeAward({
  serviceProviderId,
  badge,
  kind,
  transaction = null,
}) {
  if (!serviceProviderId || !badge) return null;
  try {
    const { isProviderNotificationEnabled } = await import(
      "../utils/providerPreferences.util.js"
    );
    const enabled = await isProviderNotificationEnabled(
      serviceProviderId,
      "performanceReports",
    );
    if (!enabled) return null;
    return await db.Notification.create(
      {
        serviceProviderId,
        title: "Quality badge awarded",
        message: `Your provider profile earned the "${badge.name}" quality badge.`,
        url: "/dashboard/profile",
        type: "info",
        category: "verification",
        tag: "quality_badge",
        metadata: {
          badgeId: badge.id,
          badgeKey: badge.key,
          kind,
          templateKey: "badge.awarded",
          templateParams: {
            ...(badge.name ? { badgeName: String(badge.name) } : {}),
          },
        },
      },
      { transaction },
    );
  } catch (error) {
    errorLogger("Failed to create badge notification:", error);
    return null;
  }
}

/**
 * A badge can be earned by more than one credential (for example
 * recognition_expert). Revoking one credential must not remove the badge while
 * another approved request still maps to the same badge key.
 */
async function anotherCredentialStillEarnsBadge({
  serviceProviderId,
  badgeKey,
  transaction = null,
}) {
  // The rejected request has already been written as rejected by the caller,
  // so every approved row here is a different request that may still justify
  // the badge.
  const rows = await db.VerificationRequest.findAll({
    where: {
      serviceProviderId,
      status: "approved",
      credentialKey: { [Op.ne]: null },
    },
    attributes: ["credentialKey"],
    transaction,
  });

  return rows.some(
    (row) =>
      row.credentialKey &&
      badgeKeyForCredential(row.credentialKey) === badgeKey,
  );
}

export async function awardQualificationBadge(
  { serviceProviderId, credentialKey, categoryId, transaction = null },
) {
  const key = badgeKeyForCredential(credentialKey);
  if (!key || !serviceProviderId) return null;
  const badge = await db.Badge.findOne({ where: { key }, transaction });
  if (!badge) return null;

  const [award, created] = await db.ProviderBadge.findOrCreate({
    where: { serviceProviderId, badgeId: badge.id, status: "active" },
    defaults: {
      serviceProviderId,
      badgeId: badge.id,
      status: "active",
      awardedAt: new Date(),
      expiresAt: null,
      metrics: { credentialKey, categoryId, source: "credential" },
    },
    transaction,
  });
  if (!created) {
    await award.update(
      {
        status: "active",
        expiresAt: null,
        metrics: { credentialKey, categoryId, source: "credential" },
      },
      { transaction },
    );
  } else {
    await notifyBadgeAward({
      serviceProviderId,
      badge,
      kind: "qualification",
      transaction,
    });
  }
  return award;
}

export async function revokeQualificationBadge(
  { serviceProviderId, credentialKey, transaction = null },
) {
  const key = badgeKeyForCredential(credentialKey);
  if (!key) return null;
  const badge = await db.Badge.findOne({ where: { key }, transaction });
  if (!badge) return null;

  const stillEarned = await anotherCredentialStillEarnsBadge({
    serviceProviderId,
    badgeKey: key,
    transaction,
  });
  if (stillEarned) return false;

  await db.ProviderBadge.update(
    { status: "revoked" },
    { where: { serviceProviderId, badgeId: badge.id }, transaction },
  );
  return true;
}

/**
 * Qualification badges are evidence-derived: a provider is entitled to the
 * badge as soon as an approved verification request carries a credential that
 * maps to it. Deriving the awards from approved credentials means a provider
 * never submits a separate badge request — approving the credential is the
 * submission. Awards are idempotent, so this is safe to run on every approval,
 * on the daily maintenance pass, and at startup to backfill older approvals.
 */
export async function syncQualificationBadges(
  serviceProviderId,
  { transaction = null } = {},
) {
  if (!serviceProviderId) return [];

  const approved = await db.VerificationRequest.findAll({
    where: {
      serviceProviderId,
      status: "approved",
      credentialKey: { [Op.ne]: null },
    },
    attributes: ["credentialKey", "relatedId", "updatedAt"],
    order: [["updatedAt", "DESC"]],
    transaction,
  });

  // Several credentials can map to the same badge (recognition_expert,
  // local_relocation_expert, admission_expert). The latest approved credential
  // supplies the metrics snapshot; the award itself is per badge key.
  const evidence = new Map();
  for (const row of approved) {
    const key = badgeKeyForCredential(row.credentialKey);
    if (key && !evidence.has(key)) {
      evidence.set(key, {
        credentialKey: row.credentialKey,
        categoryId: row.relatedId ?? null,
      });
    }
  }

  const awarded = [];
  for (const [key, source] of evidence) {
    const award = await awardQualificationBadge({
      serviceProviderId,
      credentialKey: source.credentialKey,
      categoryId: source.categoryId,
      transaction,
    });
    if (award) awarded.push(key);
  }
  return awarded;
}

/* -------------------------------------------------------------------------
 * Performance metrics
 * ---------------------------------------------------------------------- */

const SIX_MONTHS_MS = 183 * 24 * 60 * 60 * 1000;

function rate(numerator, denominator) {
  if (!denominator) return 0;
  return numerator / denominator;
}

async function providerMetrics(provider, since) {
  const orders = await db.Order.findAll({
    where: {
      serviceProviderId: provider.id,
      createdAt: { [Op.gte]: since },
      status: {
        [Op.in]: ["completed", "cancelled", "refunded", "pending_completion"],
      },
    },
    attributes: [
      "id",
      "status",
      "createdAt",
      "dueAt",
      "deliveredAt",
      "firstResponseAt",
    ],
  });

  const completed = orders.filter((order) => order.status === "completed");
  const delivered = orders.filter((order) => order.deliveredAt);
  const onTime = delivered.filter(
    (order) =>
      !order.dueAt || new Date(order.deliveredAt) <= new Date(order.dueAt),
  );
  const cancellations = orders.filter(
    (order) =>
      order.status === "cancelled" || order.status === "refunded",
  );
  const responded = orders.filter((order) => order.firstResponseAt);
  const fastResponses = responded.filter(
    (order) =>
      new Date(order.firstResponseAt).getTime() -
        new Date(order.createdAt).getTime() <=
      2 * 60 * 60 * 1000,
  );

  return {
    rating: Number(provider.rating) || 0,
    totalReviews: Number(provider.totalReviews) || 0,
    completed: completed.length,
    delivered: delivered.length,
    onTimeRate: rate(onTime.length, delivered.length),
    cancellationCount: cancellations.length,
    completionRate: rate(completed.length, orders.length),
    responseSamples: responded.length,
    fastResponseRate: rate(fastResponses.length, responded.length),
    accountAgeDays: Math.floor(
      (Date.now() - new Date(provider.createdAt).getTime()) / (24 * 60 * 60 * 1000),
    ),
  };
}

async function categoryTopTen(provider) {
  const categories = await db.VerificationRequest.findAll({
    where: {
      serviceProviderId: provider.id,
      type: "category",
      status: "approved",
    },
    attributes: ["relatedId"],
  });
  const categoryIds = categories.map((row) => row.relatedId).filter(Boolean);
  if (!categoryIds.length) return false;

  const peerRows = await db.VerificationRequest.findAll({
    where: {
      type: "category",
      status: "approved",
      relatedId: { [Op.in]: categoryIds },
      serviceProviderId: { [Op.ne]: provider.id },
    },
    attributes: ["serviceProviderId"],
  });
  const peerIds = [...new Set(peerRows.map((row) => row.serviceProviderId))];
  if (peerIds.length < 9) return false; // not enough peers for an honest top 10%

  const peers = await db.ServiceProvider.findAll({
    where: { id: { [Op.in]: peerIds } },
    attributes: ["id", "rating"],
  });
  const rated = peers
    .filter((peer) => Number(peer.rating) > 0)
    .sort((a, b) => Number(b.rating) - Number(a.rating));
  if (!rated.length) return false;
  const cutoffIndex = Math.max(Math.ceil(rated.length * 0.1), 1);
  const cutoffRating = Number(rated[cutoffIndex - 1].rating);
  return Number(provider.rating) >= cutoffRating && Number(provider.rating) > 0;
}

async function upsertPerformanceBadge({
  serviceProviderId,
  key,
  metrics,
  transaction,
}) {
  const badge = await db.Badge.findOne({ where: { key }, transaction });
  if (!badge) return null;
  const expiresAt = new Date(
    Date.now() + Number(badge.validityDays || 90) * 24 * 60 * 60 * 1000,
  );
  const [award, created] = await db.ProviderBadge.findOrCreate({
    where: { serviceProviderId, badgeId: badge.id },
    defaults: {
      serviceProviderId,
      badgeId: badge.id,
      status: "active",
      awardedAt: new Date(),
      expiresAt,
      metrics,
    },
    transaction,
  });
  const wasActive = !created && award.status === "active";
  await award.update(
    { status: "active", awardedAt: new Date(), expiresAt, metrics },
    { transaction },
  );
  if (!wasActive) {
    await notifyBadgeAward({
      serviceProviderId,
      badge,
      kind: "performance",
      transaction,
    });
  }
  return award;
}

export async function evaluateProvider(provider, { transaction = null } = {}) {
  const since = new Date(Date.now() - SIX_MONTHS_MS);
  const metrics = await providerMetrics(provider, since);
  const topTen = await categoryTopTen(provider);
  const awarded = [];

  if (
    metrics.rating >= 4.5 &&
    metrics.onTimeRate >= 0.95 &&
    topTen &&
    metrics.delivered >= 3
  ) {
    awarded.push(
      await upsertPerformanceBadge({
        serviceProviderId: provider.id,
        key: "top_rated",
        metrics: { ...metrics, topTen },
        transaction,
      }),
    );
  }

  if (
    metrics.accountAgeDays < 183 &&
    metrics.rating >= 4.5 &&
    metrics.cancellationCount === 0 &&
    metrics.completed >= 1
  ) {
    awarded.push(
      await upsertPerformanceBadge({
        serviceProviderId: provider.id,
        key: "rising_star",
        metrics,
        transaction,
      }),
    );
  }

  if (metrics.responseSamples >= 3 && metrics.fastResponseRate >= 0.95) {
    awarded.push(
      await upsertPerformanceBadge({
        serviceProviderId: provider.id,
        key: "lightning_responder",
        metrics,
        transaction,
      }),
    );
  }

  if (metrics.completionRate >= 0.99 && metrics.completed >= 5) {
    awarded.push(
      await upsertPerformanceBadge({
        serviceProviderId: provider.id,
        key: "trusted_expert",
        metrics,
        transaction,
      }),
    );
  }

  return { metrics, awarded: awarded.filter(Boolean) };
}

/**
 * Monthly/quarterly re-evaluation. Expired awards are marked before
 * recomputation so a provider who stops qualifying loses the badge.
 */
export async function evaluateAllProviders() {
  await ensureBadgeCatalog();
  await db.ProviderBadge.update(
    { status: "expired" },
    {
      where: {
        status: "active",
        expiresAt: { [Op.lte]: new Date() },
      },
    },
  );

  const providers = await db.ServiceProvider.findAll({
    attributes: ["id", "rating", "totalReviews", "createdAt"],
  });
  let evaluated = 0;
  for (const provider of providers) {
    try {
      await evaluateProvider(provider);
      // Re-derive qualification awards too, so a credential approved while the
      // server was down (or before the badge catalogue existed) self-heals.
      await syncQualificationBadges(provider.id);
      evaluated += 1;
    } catch (error) {
      errorLogger(`Badge evaluation failed for provider ${provider.id}:`, error);
    }
  }
  infoLogger(`Evaluated badges for ${evaluated} provider(s)`);
  return evaluated;
}

/**
 * One-off catch-up used at startup. Awards qualification badges for every
 * provider who already has an approved credential, so nothing depends on the
 * provider re-submitting after a deployment or a catalogue change.
 */
export async function backfillQualificationBadges() {
  const rows = await db.VerificationRequest.findAll({
    where: {
      status: "approved",
      credentialKey: { [Op.ne]: null },
      serviceProviderId: { [Op.ne]: null },
    },
    attributes: ["serviceProviderId"],
    group: ["serviceProviderId"],
  });

  let synced = 0;
  for (const row of rows) {
    try {
      await syncQualificationBadges(row.serviceProviderId);
      synced += 1;
    } catch (error) {
      errorLogger(
        `Qualification badge backfill failed for provider ${row.serviceProviderId}:`,
        error,
      );
    }
  }
  if (synced) {
    infoLogger(`Qualification badges synced for ${synced} provider(s)`);
  }
  return synced;
}

export async function getProviderBadges(serviceProviderId) {
  // Filter on expiresAt as well as status: the daily cron marks expired awards,
  // but a failed or delayed run must not expose a stale performance badge.
  return db.ProviderBadge.findAll({
    where: {
      serviceProviderId,
      status: "active",
      [Op.or]: [
        { expiresAt: null },
        { expiresAt: { [Op.gt]: new Date() } },
      ],
    },
    include: [{ model: db.Badge, as: "badge" }],
    order: [["awardedAt", "DESC"]],
  });
}

export async function getPublicBadges(serviceProviderId) {
  const rows = await getProviderBadges(serviceProviderId);
  return rows.map((row) => ({
    key: row.badge?.key,
    name: row.badge?.name,
    kind: row.badge?.kind,
    description: row.badge?.description,
    icon: row.badge?.icon,
    awardedAt: row.awardedAt,
    expiresAt: row.expiresAt,
  }));
}

export const badgeService = {
  ensureBadgeCatalog,
  awardQualificationBadge,
  revokeQualificationBadge,
  syncQualificationBadges,
  backfillQualificationBadges,
  evaluateAllProviders,
  evaluateProvider,
  getProviderBadges,
  getPublicBadges,
  QUALIFICATION_BADGES,
};

export default badgeService;
