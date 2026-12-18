import { Op } from "sequelize";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import {
  ACTIVE_SIGNAL_STATUSES,
  SIGNAL_DEDUPE_HOURS,
} from "./safety.constants.js";

/**
 * CRUD and analytics queries for `SafetySignal` records (ADR 0013 Layer 1/2).
 */

async function createSignal(data, transaction = null) {
  return db.SafetySignal.create(data, { transaction });
}

/**
 * Find an existing active signal of the same type for the same entity created
 * inside the dedupe window, so repeated emissions (every chat message with a
 * phone number, every review in a burst) do not flood the feed.
 */
async function findRecentDuplicate(
  { signalType, entityType, entityId },
  { withinHours = SIGNAL_DEDUPE_HOURS, transaction = null } = {},
) {
  const since = new Date(Date.now() - withinHours * 60 * 60 * 1000);
  return db.SafetySignal.findOne({
    where: {
      signalType,
      entityType,
      entityId: String(entityId),
      status: { [Op.in]: ACTIVE_SIGNAL_STATUSES },
      createdAt: { [Op.gte]: since },
    },
    order: [["createdAt", "DESC"]],
    transaction,
  });
}

async function findById(id, transaction = null) {
  return db.SafetySignal.findByPk(id, { transaction });
}

/**
 * Paginated, filterable signal feed for the admin panel.
 */
async function listSignals(filters = {}) {
  const {
    signalType,
    severity,
    status,
    entityType,
    entityId,
    from,
    to,
    page = 1,
    limit = 20,
  } = filters;
  const where = {};
  if (signalType) where.signalType = signalType;
  if (severity) where.severity = severity;
  if (status) where.status = status;
  if (entityType) where.entityType = entityType;
  if (entityId) where.entityId = String(entityId);
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt[Op.gte] = new Date(from);
    if (to) where.createdAt[Op.lte] = new Date(to);
  }
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const { rows, count } = await db.SafetySignal.findAndCountAll({
    where,
    order: [["createdAt", "DESC"]],
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit,
  });
  return {
    data: rows,
    meta: {
      page: safePage,
      limit: safeLimit,
      total: count,
      totalPages: Math.max(Math.ceil(count / safeLimit), 1),
    },
  };
}

async function countByStatus(statuses = ACTIVE_SIGNAL_STATUSES) {
  return db.SafetySignal.count({
    where: { status: { [Op.in]: statuses } },
  });
}

async function updateStatus(id, status, transaction = null) {
  const signal = await db.SafetySignal.findByPk(id, { transaction });
  if (!signal) return null;
  await signal.update({ status }, { transaction });
  return signal;
}

/**
 * Signals grouped by type for the risk dashboard distribution chart.
 */
async function countGroupedByType({ since = null, statuses = null } = {}) {
  const where = {};
  if (since) where.createdAt = { [Op.gte]: since };
  if (statuses) where.status = { [Op.in]: statuses };
  const rows = await db.SafetySignal.findAll({
    attributes: [
      "signalType",
      [sequelize.fn("COUNT", sequelize.col("id")), "count"],
    ],
    where,
    group: ["signalType"],
    raw: true,
  });
  return rows.map((row) => ({
    signalType: row.signalType,
    count: Number(row.count),
  }));
}

/**
 * Signal volume per day for the trend chart.
 */
async function countPerDay({ since, statuses = null }) {
  const where = { createdAt: { [Op.gte]: since } };
  if (statuses) where.status = { [Op.in]: statuses };
  const rows = await db.SafetySignal.findAll({
    attributes: [
      [
        sequelize.fn(
          "TO_CHAR",
          sequelize.fn("DATE_TRUNC", "day", sequelize.col("created_at")),
          "YYYY-MM-DD",
        ),
        "day",
      ],
      [sequelize.fn("COUNT", sequelize.col("id")), "count"],
    ],
    where,
    group: [sequelize.fn("DATE_TRUNC", "day", sequelize.col("created_at"))],
    order: [[sequelize.fn("DATE_TRUNC", "day", sequelize.col("created_at")), "ASC"]],
    raw: true,
  });
  return rows.map((row) => ({ day: row.day, count: Number(row.count) }));
}

/**
 * Active (non-dismissed) signals for one entity — used by detection jobs and
 * the provider risk profile.
 */
async function findActiveForEntity(entityType, entityId, { since = null } = {}) {
  const where = {
    entityType,
    entityId: String(entityId),
    status: { [Op.in]: ACTIVE_SIGNAL_STATUSES },
  };
  if (since) where.createdAt = { [Op.gte]: since };
  return db.SafetySignal.findAll({
    where,
    order: [["createdAt", "DESC"]],
  });
}

/**
 * Aggregate active signals per subject/actor for risk score computation.
 * Returns rows of { userId, signalType, severity, count }.
 */
async function aggregateActiveByUser({ since } = {}) {
  const where = { status: { [Op.in]: ACTIVE_SIGNAL_STATUSES } };
  if (since) where.createdAt = { [Op.gte]: since };
  const rows = await db.SafetySignal.findAll({
    attributes: [
      "subjectUserId",
      "actorUserId",
      "signalType",
      "severity",
      [sequelize.fn("COUNT", sequelize.col("id")), "count"],
    ],
    where,
    group: ["subjectUserId", "actorUserId", "signalType", "severity"],
    raw: true,
  });
  return rows.map((row) => ({
    subjectUserId: row.subjectUserId,
    actorUserId: row.actorUserId,
    signalType: row.signalType,
    severity: row.severity,
    count: Number(row.count),
  }));
}

/**
 * Delete raw signals older than the retention window, keeping confirmed and
 * escalated cases indefinitely (ADR 0013 retention policy).
 */
async function purgeOldSignals({ olderThan, keepStatuses }) {
  return db.SafetySignal.destroy({
    where: {
      createdAt: { [Op.lt]: olderThan },
      status: { [Op.notIn]: keepStatuses },
    },
  });
}

const safetySignalsRepository = {
  createSignal,
  findRecentDuplicate,
  findById,
  listSignals,
  countByStatus,
  updateStatus,
  countGroupedByType,
  countPerDay,
  findActiveForEntity,
  aggregateActiveByUser,
  purgeOldSignals,
};

export default safetySignalsRepository;
