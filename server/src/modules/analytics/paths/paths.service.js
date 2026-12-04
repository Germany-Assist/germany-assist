import { Op } from "sequelize";
import db from "../../../database/index.js";
import { AppError } from "../../../utils/error.class.js";

/**
 * Server mirror of guided-path progress.
 *
 * The client keeps localStorage as an offline cache and pushes changes here.
 * `completed` is a map of stepId -> ISO timestamp; that shape is part of the
 * client contract and must not change.
 */

const MAX_PATH_ID_LENGTH = 120;
const MAX_STEP_ID_LENGTH = 120;
const MAX_STEPS = 500;
const MAX_XP = 10_000_000;
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULT_RANGE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const invalid = (message) => new AppError(422, message, true, message);

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

/* ------------------------------- validation ------------------------------ */

const normalizeUserId = (userId) => {
  const value = Number(userId);
  if (!Number.isInteger(value) || value <= 0) {
    throw invalid("Invalid user id");
  }
  return value;
};

export const normalizePathId = (pathId) => {
  if (typeof pathId !== "string") throw invalid("Invalid path id");
  const value = pathId.trim();
  if (
    !value ||
    value.length > MAX_PATH_ID_LENGTH ||
    !ID_PATTERN.test(value)
  ) {
    throw invalid("Invalid path id");
  }
  return value;
};

const normalizeDate = (value, field) => {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw invalid(`Invalid ${field}`);
  return date;
};

const normalizeText = (value, maxLength, { uppercase = false } = {}) => {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string" && typeof value !== "number") return null;
  let text = String(value).trim();
  if (!text) return null;
  if (uppercase) text = text.toUpperCase();
  return text.slice(0, maxLength);
};

const normalizeCountry = (value) => {
  const text = normalizeText(value, 8, { uppercase: true });
  return text && /^[A-Z]{2}$/.test(text) ? text : null;
};

const normalizeXp = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(Math.max(Math.trunc(number), 0), MAX_XP);
};

/**
 * Sanitises the completed map instead of rejecting the whole sync: a single
 * malformed legacy entry must not stop a user's good progress from reaching
 * the server. Invalid step ids and non-ISO values are dropped.
 */
const sanitizeCompleted = (completed) => {
  if (completed === undefined || completed === null) return undefined;
  if (typeof completed !== "object" || Array.isArray(completed)) {
    throw invalid("Invalid completed map");
  }

  const result = {};
  let count = 0;
  for (const [rawStepId, rawValue] of Object.entries(completed)) {
    if (count >= MAX_STEPS) break;
    if (typeof rawValue !== "string") continue;

    const stepId = String(rawStepId).trim();
    if (
      !stepId ||
      stepId.length > MAX_STEP_ID_LENGTH ||
      !ID_PATTERN.test(stepId)
    ) {
      continue;
    }

    const date = new Date(rawValue);
    if (Number.isNaN(date.getTime())) continue;

    result[stepId] = date.toISOString();
    count += 1;
  }
  return result;
};

/* --------------------------------- shapes -------------------------------- */

export const publicProgress = (row) => ({
  pathId: row.pathId,
  completed: row.completed || {},
  startedAt: row.startedAt,
  updatedAt: row.updatedAt,
  completedAt: row.completedAt,
  level: row.level,
  xp: row.xp,
  profession: row.profession,
  goal: row.goal,
  nationality: row.nationality,
  countryOfResidence: row.countryOfResidence,
});

/* ------------------------------- read/write ------------------------------ */

export async function listProgress(userId) {
  const uid = normalizeUserId(userId);
  const rows = await db.PathProgress.findAll({
    where: { userId: uid },
    order: [["updatedAt", "DESC"]],
  });
  return rows.map(publicProgress);
}

export async function saveProgress(userId, pathId, payload = {}) {
  const uid = normalizeUserId(userId);
  const id = normalizePathId(pathId);

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw invalid("Invalid progress payload");
  }

  const existing = await db.PathProgress.findOne({
    where: { userId: uid, pathId: id },
  });

  const incomingUpdatedAt = hasOwn(payload, "updatedAt")
    ? normalizeDate(payload.updatedAt, "updatedAt")
    : null;

  // Never let a stale client overwrite newer server state. The client resolves
  // this the same way (server wins when its updatedAt is newer).
  if (existing && incomingUpdatedAt && existing.updatedAt) {
    const existingTime = new Date(existing.updatedAt).getTime();
    if (Number.isFinite(existingTime) && existingTime > incomingUpdatedAt.getTime()) {
      return publicProgress(existing);
    }
  }

  const completed = hasOwn(payload, "completed")
    ? sanitizeCompleted(payload.completed) || {}
    : existing?.completed || {};

  const values = {
    userId: uid,
    pathId: id,
    completed,
    startedAt: hasOwn(payload, "startedAt")
      ? normalizeDate(payload.startedAt, "startedAt")
      : existing?.startedAt ?? null,
    updatedAt: incomingUpdatedAt || new Date(),
    completedAt: hasOwn(payload, "completedAt")
      ? normalizeDate(payload.completedAt, "completedAt")
      : existing?.completedAt ?? null,
    level: hasOwn(payload, "level")
      ? normalizeText(payload.level, 40)
      : existing?.level ?? null,
    xp: hasOwn(payload, "xp") ? normalizeXp(payload.xp) : existing?.xp ?? 0,
    profession: hasOwn(payload, "profession")
      ? normalizeText(payload.profession, 80)
      : existing?.profession ?? null,
    goal: hasOwn(payload, "goal")
      ? normalizeText(payload.goal, 80)
      : existing?.goal ?? null,
    nationality: hasOwn(payload, "nationality")
      ? normalizeCountry(payload.nationality)
      : existing?.nationality ?? null,
    countryOfResidence: hasOwn(payload, "countryOfResidence")
      ? normalizeCountry(payload.countryOfResidence)
      : existing?.countryOfResidence ?? null,
  };

  const [row] = await db.PathProgress.upsert(values);
  return publicProgress(row);
}

export async function resetProgress(userId, pathId) {
  const uid = normalizeUserId(userId);
  const id = normalizePathId(pathId);

  await db.PathProgress.destroy({ where: { userId: uid, pathId: id } });
  return { reset: true };
}

/* ------------------------------- analytics ------------------------------- */

const startOfDay = (date) => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};

const endOfDay = (date) => {
  const value = new Date(date);
  value.setHours(23, 59, 59, 999);
  return value;
};

const normalizeRange = (from, to) => {
  const now = new Date();
  const toDate =
    to === undefined || to === null || to === ""
      ? now
      : normalizeDate(to, "to");
  const fromDate =
    from === undefined || from === null || from === ""
      ? new Date(toDate.getTime() - DEFAULT_RANGE_DAYS * DAY_MS)
      : normalizeDate(from, "from");

  if (!fromDate || !toDate) throw invalid("Invalid date range");

  const resolvedFrom =
    typeof from === "string" && DAY_PATTERN.test(from.trim())
      ? startOfDay(fromDate)
      : fromDate;
  const resolvedTo =
    typeof to === "string" && DAY_PATTERN.test(to.trim())
      ? endOfDay(toDate)
      : toDate;

  if (resolvedFrom.getTime() > resolvedTo.getTime()) {
    throw invalid("Invalid date range");
  }

  return { from: resolvedFrom, to: resolvedTo };
};

const isInRange = (value, from, to) => {
  if (!value) return false;
  const time = new Date(value).getTime();
  return (
    Number.isFinite(time) &&
    time >= from.getTime() &&
    time <= to.getTime()
  );
};

const rate = (completed, starts) =>
  starts > 0 ? Math.round((completed / starts) * 10000) / 10000 : 0;

const groupRows = (rows, keyFor, isStart, isComplete) => {
  const groups = new Map();

  for (const row of rows) {
    const key = keyFor(row) || "unknown";
    if (!groups.has(key)) {
      groups.set(key, { starts: 0, completed: 0 });
    }
    const group = groups.get(key);
    if (isStart(row)) group.starts += 1;
    if (isComplete(row)) group.completed += 1;
  }

  return [...groups.entries()]
    .map(([key, group]) => ({
      key,
      starts: group.starts,
      completed: group.completed,
      completionRate: rate(group.completed, group.starts),
    }))
    .sort(
      (a, b) => b.starts - a.starts || a.key.localeCompare(b.key),
    );
};

/**
 * Aggregates PathProgress rows for a period. Consumed by the super-admin
 * `/analytics/paths` aggregation layer.
 *
 * - starts: rows whose path was started inside the window (rows without a
 *   recorded start are counted in the window they first appear).
 * - completed: rows whose completedAt falls inside the window.
 * - steps: how often each step id appears across the selected rows.
 */
export async function pathStats(from, to) {
  const range = normalizeRange(from, to);

  const inWindow = { [Op.between]: [range.from, range.to] };
  const rows = await db.PathProgress.findAll({
    where: {
      [Op.or]: [
        { updatedAt: inWindow },
        { startedAt: inWindow },
        { completedAt: inWindow },
      ],
    },
    raw: true,
  });

  const isStart = (row) =>
    !row.startedAt || isInRange(row.startedAt, range.from, range.to);
  const isComplete = (row) =>
    isInRange(row.completedAt, range.from, range.to);

  const starts = rows.filter(isStart).length;
  const completed = rows.filter(isComplete).length;

  const byPath = groupRows(
    rows,
    (row) => row.pathId,
    isStart,
    isComplete,
  );
  const byCountry = groupRows(
    rows,
    (row) =>
      row.countryOfResidence || row.nationality
        ? String(row.countryOfResidence || row.nationality).toUpperCase()
        : "unknown",
    isStart,
    isComplete,
  );

  const stepCounts = new Map();
  for (const row of rows) {
    const completedMap =
      row.completed && typeof row.completed === "object"
        ? row.completed
        : {};
    for (const stepId of Object.keys(completedMap)) {
      stepCounts.set(stepId, (stepCounts.get(stepId) || 0) + 1);
    }
  }

  const steps = [...stepCounts.entries()]
    .map(([stepId, count]) => ({ stepId, count }))
    .sort((a, b) => b.count - a.count || a.stepId.localeCompare(b.stepId));

  return {
    starts,
    completed,
    completionRate: rate(completed, starts),
    byPath: byPath.map(({ key, ...rest }) => ({ pathId: key, ...rest })),
    byCountry: byCountry.map(({ key, ...rest }) => ({
      country: key,
      ...rest,
    })),
    steps,
  };
}

export default {
  listProgress,
  saveProgress,
  resetProgress,
  pathStats,
  publicProgress,
  normalizePathId,
};
