import { Op, QueryTypes } from "sequelize";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import authUtil from "../../utils/authorize.util.js";
import hashIdUtil from "../../utils/hashId.util.js";
import safetySignalsRepository from "./safetySignals.repository.js";
import safetyAlertsService from "./safetyAlerts.service.js";
import {
  ACTIVE_SIGNAL_STATUSES,
  SEVERITIES,
  SIGNAL_STATUSES,
  SIGNAL_TYPES,
} from "./safety.constants.js";

/**
 * Admin controllers for the Trust & Safety panel (ADR 0013 Layer 3 API).
 * Every endpoint is admin/super_admin gated; signals expose derived metadata
 * only, never raw message content.
 */

const ADMIN_ROLES = ["admin", "super_admin"];
const DAY_MS = 24 * 60 * 60 * 1000;

async function requireAdmin(req) {
  return authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
}

const VALID_SIGNAL_TYPES = new Set(Object.values(SIGNAL_TYPES));

function parseListFilters(query) {
  const filters = {};
  if (query.signalType && VALID_SIGNAL_TYPES.has(query.signalType)) {
    filters.signalType = query.signalType;
  }
  if (query.severity && SEVERITIES.includes(query.severity)) {
    filters.severity = query.severity;
  }
  if (query.status && SIGNAL_STATUSES.includes(query.status)) {
    filters.status = query.status;
  }
  if (query.entityType) filters.entityType = String(query.entityType);
  if (query.entityId) filters.entityId = String(query.entityId);
  if (query.from) filters.from = query.from;
  if (query.to) filters.to = query.to;
  if (query.page) filters.page = query.page;
  if (query.limit) filters.limit = query.limit;
  return filters;
}

function serializeSignal(signal) {
  const row = signal.toJSON ? signal.toJSON() : signal;
  return {
    id: row.id,
    signalType: row.signalType,
    severity: row.severity,
    entityType: row.entityType,
    entityId: row.entityId,
    actorUserId: row.actorUserId,
    subjectUserId: row.subjectUserId,
    metadata: row.metadata || {},
    score: Number(row.score) || 0,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/* ------------------------------- signals -------------------------------- */

export async function listSignals(req, res, next) {
  try {
    await requireAdmin(req);
    const result = await safetySignalsRepository.listSignals(
      parseListFilters(req.query || {}),
    );
    res.status(200).json({
      data: result.data.map(serializeSignal),
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
}

export async function unreadCount(req, res, next) {
  try {
    await requireAdmin(req);
    const count = await safetySignalsRepository.countByStatus(
      ACTIVE_SIGNAL_STATUSES,
    );
    res.status(200).json({ count });
  } catch (error) {
    next(error);
  }
}

export async function updateSignalStatus(req, res, next) {
  try {
    const admin = await requireAdmin(req);
    const { status } = req.body || {};
    const signal = await safetyAlertsService.setSignalStatus(
      req.params.id,
      status,
      { adminUserId: admin.id },
    );
    res.status(200).json({ data: serializeSignal(signal) });
  } catch (error) {
    next(error);
  }
}

/* ---------------------------- risk dashboard ---------------------------- */

async function select(sql, replacements) {
  return sequelize.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
  });
}

async function enrichProviders(rows) {
  const ids = rows
    .map((row) => Number(row.entityId))
    .filter(Number.isFinite);
  if (!ids.length) return rows;
  const providers = await db.ServiceProvider.findAll({
    attributes: ["id", "name", "isVerified"],
    where: { id: { [Op.in]: ids } },
    raw: true,
  });
  const byId = new Map(providers.map((p) => [Number(p.id), p]));
  return rows.map((row) => ({
    ...row,
    name: byId.get(Number(row.entityId))?.name || null,
    isVerified: byId.get(Number(row.entityId))?.isVerified ?? null,
  }));
}

async function enrichUsers(rows) {
  const ids = rows
    .map((row) => Number(row.entityId))
    .filter(Number.isFinite);
  if (!ids.length) return rows;
  const users = await db.User.findAll({
    attributes: ["id", "firstName", "lastName", "email"],
    where: { id: { [Op.in]: ids } },
    raw: true,
  });
  const byId = new Map(users.map((u) => [Number(u.id), u]));
  return rows.map((row) => {
    const user = byId.get(Number(row.entityId));
    return {
      ...row,
      name: user
        ? [user.firstName, user.lastName].filter(Boolean).join(" ") || null
        : null,
      email: user?.email || null,
    };
  });
}

export async function riskOverview(req, res, next) {
  try {
    await requireAdmin(req);
    const since30d = new Date(Date.now() - 30 * DAY_MS);
    const since24h = new Date(Date.now() - DAY_MS);

    const [topProviderRows, topUserRows, volumeTrend, typeDistribution] =
      await Promise.all([
        db.SafetyRiskScore.findAll({
          where: { entityType: "service_provider" },
          order: [["score", "DESC"]],
          limit: 10,
          raw: true,
        }),
        db.SafetyRiskScore.findAll({
          where: { entityType: "user" },
          order: [["score", "DESC"]],
          limit: 10,
          raw: true,
        }),
        safetySignalsRepository.countPerDay({ since: since30d }),
        safetySignalsRepository.countGroupedByType({ since: since30d }),
      ]);

    // Cancellation rate leaderboard (min 5 orders in 30 days).
    const cancellationRows = await select(
      `SELECT service_provider_id AS "providerId",
              COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled
         FROM orders
        WHERE created_at >= :since AND deleted_at IS NULL
        GROUP BY service_provider_id
       HAVING COUNT(*) >= 5
        ORDER BY (COUNT(*) FILTER (WHERE status = 'cancelled'))::float / COUNT(*) DESC
        LIMIT 10`,
      { since: since30d },
    );

    // Review velocity anomalies: providers with the most reviews in 24h.
    const reviewVelocityRows = await select(
      `SELECT s.service_provider_id AS "providerId", COUNT(r.id)::int AS reviews
         FROM reviews r
         JOIN services s ON s.id = r.service_id
        WHERE r.created_at >= :since AND r.deleted_at IS NULL
        GROUP BY s.service_provider_id
        ORDER BY COUNT(r.id) DESC
        LIMIT 10`,
      { since: since24h },
    );

    const [topProviders, topUsers, cancellationLeaderboard, reviewVelocity] =
      await Promise.all([
        enrichProviders(
          topProviderRows.map((row) => ({
            entityId: row.entityId,
            score: Number(row.score),
            signalCount: Number(row.signalCount),
            breakdown: row.breakdown || {},
          })),
        ),
        enrichUsers(
          topUserRows.map((row) => ({
            entityId: row.entityId,
            score: Number(row.score),
            signalCount: Number(row.signalCount),
            breakdown: row.breakdown || {},
          })),
        ),
        enrichProviders(
          cancellationRows.map((row) => ({
            entityId: row.providerId,
            total: Number(row.total),
            cancelled: Number(row.cancelled),
            rate:
              Number(row.total) > 0
                ? Math.round((Number(row.cancelled) / Number(row.total)) * 10000) / 100
                : 0,
          })),
        ),
        enrichProviders(
          reviewVelocityRows.map((row) => ({
            entityId: row.providerId,
            reviews: Number(row.reviews),
          })),
        ),
      ]);

    const openCount = await safetySignalsRepository.countByStatus(
      ACTIVE_SIGNAL_STATUSES,
    );

    res.status(200).json({
      data: {
        openCount,
        topProviders,
        topUsers,
        volumeTrend,
        typeDistribution,
        cancellationLeaderboard,
        reviewVelocity,
      },
    });
  } catch (error) {
    next(error);
  }
}

/* --------------------------- provider risk profile ----------------------- */

export async function providerRisk(req, res, next) {
  try {
    await requireAdmin(req);
    const providerId = Number(req.params.id);
    if (!Number.isFinite(providerId)) {
      return res.status(422).json({ message: "Invalid provider id" });
    }
    const provider = await db.ServiceProvider.findByPk(providerId, {
      attributes: ["id", "name", "email", "isVerified", "rating", "totalReviews"],
      raw: true,
    });
    if (!provider) {
      return res.status(404).json({ message: "Provider not found" });
    }

    const since30d = new Date(Date.now() - 30 * DAY_MS);
    const [riskScore, providerSignals, orderStats, platformStats, reviewByDay] =
      await Promise.all([
        db.SafetyRiskScore.findOne({
          where: { entityType: "service_provider", entityId: String(providerId) },
          raw: true,
        }),
        // Signals targeting the provider directly or via its orders.
        select(
          `SELECT DISTINCT sig.*
             FROM safety_signals sig
             LEFT JOIN orders o
               ON sig.entity_type = 'order'
              AND sig.entity_id = o.id::text
            WHERE (sig.entity_type = 'service_provider' AND sig.entity_id = :pidText)
               OR (sig.entity_type = 'order' AND o.service_provider_id = :pid)
            ORDER BY sig.created_at DESC
            LIMIT 50`,
          { pid: providerId, pidText: String(providerId) },
        ),
        select(
          `SELECT COUNT(*)::int AS total,
                  COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled,
                  COUNT(*) FILTER (WHERE status = 'cancelled' AND cancelled_by = 'provider')::int AS "providerCancelled"
             FROM orders
            WHERE service_provider_id = :pid
              AND created_at >= :since
              AND deleted_at IS NULL`,
          { pid: providerId, since: since30d },
        ),
        select(
          `SELECT COUNT(*)::int AS total,
                  COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled
             FROM orders
            WHERE created_at >= :since AND deleted_at IS NULL`,
          { since: since30d },
        ),
        select(
          `SELECT TO_CHAR(date_trunc('day', r.created_at), 'YYYY-MM-DD') AS day,
                  COUNT(r.id)::int AS count
             FROM reviews r
             JOIN services s ON s.id = r.service_id
            WHERE s.service_provider_id = :pid
              AND r.created_at >= :since
              AND r.deleted_at IS NULL
            GROUP BY date_trunc('day', r.created_at)
            ORDER BY day ASC`,
          { pid: providerId, since: new Date(Date.now() - 14 * DAY_MS) },
        ),
      ]);

    const stats = orderStats?.[0] || { total: 0, cancelled: 0, providerCancelled: 0 };
    const platform = platformStats?.[0] || { total: 0, cancelled: 0 };
    const providerRate =
      Number(stats.total) > 0
        ? Math.round((Number(stats.cancelled) / Number(stats.total)) * 10000) / 100
        : 0;
    const platformRate =
      Number(platform.total) > 0
        ? Math.round((Number(platform.cancelled) / Number(platform.total)) * 10000) / 100
        : 0;

    // Chat-to-cancellation correlation from recorded signal metadata.
    const chatCancellationSignals = (providerSignals || []).filter(
      (row) => row.signal_type === "cancellation_after_chat",
    );

    // Linked accounts: other users flagged together with this provider's
    // root account in multi_account signals.
    const providerUsers = await db.UserRole.findAll({
      attributes: ["userId"],
      where: {
        relatedId: providerId,
        role: { [Op.in]: ["service_provider_root", "service_provider_rep"] },
        isActive: true,
      },
      raw: true,
    });
    const providerUserIds = providerUsers.map((row) => Number(row.userId));
    let linkedAccounts = [];
    if (providerUserIds.length) {
      const multiSignals = await db.SafetySignal.findAll({
        where: {
          signalType: "multi_account",
          subjectUserId: { [Op.in]: providerUserIds },
        },
        order: [["createdAt", "DESC"]],
        limit: 20,
        raw: true,
      });
      linkedAccounts = multiSignals.map((row) => ({
        signalId: row.id,
        userId: row.subjectUserId,
        accountCount: row.metadata?.accountCount ?? null,
        sharedKey: row.metadata?.sharedKey ?? null,
        createdAt: row.createdAt,
      }));
    }

    res.status(200).json({
      data: {
        provider: {
          id: provider.id,
          name: provider.name,
          email: provider.email,
          isVerified: provider.isVerified,
          rating: provider.rating,
          totalReviews: provider.totalReviews,
          publicId: hashIdUtil.hashIdEncode(provider.id),
        },
        riskScore: riskScore
          ? {
              score: Number(riskScore.score),
              signalCount: Number(riskScore.signalCount),
              breakdown: riskScore.breakdown || {},
              computedAt: riskScore.computedAt,
            }
          : null,
        cancellation: {
          providerRate,
          platformRate,
          total: Number(stats.total),
          cancelled: Number(stats.cancelled),
          providerCancelled: Number(stats.providerCancelled ?? 0),
        },
        reviewVelocity: reviewByDay.map((row) => ({
          day: row.day,
          count: Number(row.count),
        })),
        chatCancellations: chatCancellationSignals.map((row) => ({
          id: row.id,
          orderId: row.metadata?.orderId ?? null,
          hoursSinceLastMessage: row.metadata?.hoursSinceLastMessage ?? null,
          status: row.status,
          createdAt: row.created_at,
        })),
        linkedAccounts,
        signals: (providerSignals || []).map((row) => ({
          id: row.id,
          signalType: row.signal_type,
          severity: row.severity,
          entityType: row.entity_type,
          entityId: row.entity_id,
          score: Number(row.score) || 0,
          status: row.status,
          metadata: row.metadata || {},
          createdAt: row.created_at,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
}

/* ------------------------------ alert rules ----------------------------- */

export async function listRules(req, res, next) {
  try {
    await requireAdmin(req);
    res.status(200).json({ data: await safetyAlertsService.listRules() });
  } catch (error) {
    next(error);
  }
}

export async function updateRule(req, res, next) {
  try {
    await requireAdmin(req);
    const rule = await safetyAlertsService.updateRule(
      req.params.key,
      req.body || {},
    );
    res.status(200).json({ data: rule });
  } catch (error) {
    next(error);
  }
}

const safetyController = {
  listSignals,
  unreadCount,
  updateSignalStatus,
  riskOverview,
  providerRisk,
  listRules,
  updateRule,
};

export default safetyController;
