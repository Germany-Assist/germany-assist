import { Op } from "sequelize";
import { pathToFileURL } from "node:url";
import db from "../../../database/index.js";
import {
  sanitizeAnalyticsPath,
  pathNeedsScrub,
} from "../pathSanitizer.js";

/**
 * Non-printing maintenance audit for already-stored analytics paths.
 *
 * Finds rows in `analytics_events.path` and
 * `analytics_sessions.entry_path` / `exit_path` that still contain query
 * strings, fragments, encoded markers or token-bearing route segments, and
 * normalises them to the sanitised pathname (or clears unparseable values).
 *
 * Privacy guarantees:
 * - Nothing in this module ever logs or returns a raw stored path.
 * - `dryRun` defaults to true; pass `{ dryRun: false }` to apply updates.
 * - Counts only are returned, so a report can be stored as compliance
 *   evidence without exposing tokens or search terms.
 */

const CANDIDATE_PATTERNS = Object.freeze([
  "%?%",
  "%#%",
  "%3f%",
  "%23%",
  "%/join/team/%",
  "%/join/%",
  "%token%",
]);

function buildCandidateWhere(fields) {
  const clauses = [];
  for (const field of fields) {
    for (const pattern of CANDIDATE_PATTERNS) {
      clauses.push({ [field]: { [Op.like]: pattern } });
    }
  }
  return clauses.length > 0 ? { [Op.or]: clauses } : {};
}

function resolveNow(now) {
  const value = now instanceof Date ? now : new Date(now ?? Date.now());
  return Number.isNaN(value.getTime()) ? new Date() : value;
}

export async function auditStoredAnalyticsPaths({
  dryRun = true,
  now = new Date(),
  db: injectedDb,
} = {}) {
  const modelDb = injectedDb || db;
  const auditedAt = resolveNow(now).toISOString();
  const report = {
    dryRun: dryRun !== false,
    auditedAt,
    events: {
      candidates: 0,
      affected: 0,
      updated: 0,
    },
    sessions: {
      candidates: 0,
      affected: 0,
      updated: 0,
      entryPaths: 0,
      exitPaths: 0,
    },
    totalAffected: 0,
  };

  const eventRows = await modelDb.AnalyticsEvent.findAll({
    where: buildCandidateWhere(["path"]),
    attributes: ["id", "path"],
    raw: true,
  });

  report.events.candidates = eventRows.length;

  for (const row of eventRows) {
    if (!pathNeedsScrub(row.path)) continue;
    const sanitized = sanitizeAnalyticsPath(row.path);
    if (sanitized === row.path) continue;
    report.events.affected += 1;
    if (!report.dryRun) {
      await modelDb.AnalyticsEvent.update(
        { path: sanitized },
        { where: { id: row.id } },
      );
      report.events.updated += 1;
    }
  }

  const sessionRows = await modelDb.AnalyticsSession.findAll({
    where: buildCandidateWhere(["entryPath", "exitPath"]),
    attributes: ["id", "entryPath", "exitPath"],
    raw: true,
  });

  report.sessions.candidates = sessionRows.length;

  for (const row of sessionRows) {
    const updates = {};
    if (pathNeedsScrub(row.entryPath)) {
      const sanitizedEntry = sanitizeAnalyticsPath(row.entryPath);
      if (sanitizedEntry !== row.entryPath) {
        updates.entryPath = sanitizedEntry;
        report.sessions.entryPaths += 1;
      }
    }
    if (pathNeedsScrub(row.exitPath)) {
      const sanitizedExit = sanitizeAnalyticsPath(row.exitPath);
      if (sanitizedExit !== row.exitPath) {
        updates.exitPath = sanitizedExit;
        report.sessions.exitPaths += 1;
      }
    }
    if (Object.keys(updates).length === 0) continue;
    report.sessions.affected += 1;
    if (!report.dryRun) {
      await modelDb.AnalyticsSession.update(updates, {
        where: { id: row.id },
      });
      report.sessions.updated += 1;
    }
  }

  report.totalAffected =
    report.events.affected + report.sessions.affected;
  return report;
}

export default auditStoredAnalyticsPaths;

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const dryRun = !process.argv.includes("--apply");
  auditStoredAnalyticsPaths({ dryRun })
    .then((report) => {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    })
    .catch((error) => {
      // Never print stored values; message only.
      process.stderr.write(
        `analytics path audit failed: ${error?.message || "unknown error"}\n`,
      );
      process.exitCode = 1;
    });
}
