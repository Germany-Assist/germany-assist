import cron from "node-cron";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import {
  getRetentionConfig,
  SENSITIVE_CATEGORY_NAMES,
} from "../modules/retention/retention.config.js";
import { runRetentionSweep } from "../modules/retention/retention.service.js";

/**
 * Daily retention sweep (03:30 Europe/Berlin by default).
 *
 * Counts only are logged, never row contents. Legal-sensitive categories are
 * executed destructively only when RETENTION_SENSITIVE_ENABLED=true; otherwise
 * they run in dry-run mode and report pending counts. A failure in one category
 * is logged and does not block the remaining categories.
 */
export async function runRetentionCronSweep(options = {}) {
  const env = options.env || process.env;
  const config = options.config || getRetentionConfig(env);
  const result = await runRetentionSweep({
    now: options.now,
    dryRun: options.dryRun === undefined ? config.dryRun : options.dryRun,
    categories: options.categories,
    models: options.models,
    config,
    deleteObject: options.deleteObject,
  });
  const summary = Object.entries(result)
    .map(
      ([name, counts]) =>
        `${name}${SENSITIVE_CATEGORY_NAMES.includes(name) ? "(sensitive)" : ""}: found=${counts.found} deleted=${counts.deleted} anonymized=${counts.anonymized} skipped=${counts.skipped} dryRun=${counts.dryRun}`,
    )
    .join("; ");
  infoLogger(`retention sweep: ${summary}`);
  return result;
}

const initialConfig = getRetentionConfig();
const task = initialConfig.cronEnabled
  ? cron.schedule(
      initialConfig.cronSchedule,
      () => {
        runRetentionCronSweep().catch((error) =>
          errorLogger("retention cron failed", error),
        );
      },
      { timezone: initialConfig.cronTimezone },
    )
  : null;

if (process.env.NODE_ENV === "test" && task) {
  task.stop();
}

export function stop() {
  if (task) task.stop();
}

export { runRetentionSweep };

const retentionCron = { stop, task, run: runRetentionCronSweep };

export default retentionCron;
