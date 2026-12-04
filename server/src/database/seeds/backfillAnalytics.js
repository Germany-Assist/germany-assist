import { sequelize } from "../../configs/database.js";
import { infoLogger, errorLogger } from "../../utils/loggers.js";
import rollupsService from "../../modules/analytics/rollups/rollups.service.js";

/**
 * Backfill daily analytics rollups from the historical transactional tables.
 *
 * Usage:
 *   npm run analytics:backfill --prefix server            # last 90 days
 *   npm run analytics:backfill --prefix server -- 365     # last 365 days
 *   npm run analytics:backfill --prefix server -- 2026-01-01 2026-03-31
 *
 * Safe to re-run: every (day, metric, dimension) row is upserted.
 */
const args = process.argv.slice(2);
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));

async function main() {
  let from;
  let to;

  if (isDate(args[0]) && isDate(args[1])) {
    from = args[0];
    to = args[1];
  } else {
    const days = Number(args[0] || 90);
    const end = new Date();
    const start = new Date();
    start.setUTCDate(start.getUTCDate() - (Number.isFinite(days) && days > 0 ? days : 90));
    from = start.toISOString().slice(0, 10);
    to = end.toISOString().slice(0, 10);
  }

  infoLogger(`analytics backfill: ${from} -> ${to}`);
  const result = await rollupsService.computeRange(from, to);
  infoLogger(
    `analytics backfill complete: ${result?.days ?? 0} day(s), ${result?.written ?? 0} row(s)`,
  );
}

main()
  .catch((error) => {
    errorLogger("analytics backfill failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await sequelize.close();
  });
