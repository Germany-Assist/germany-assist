import { sequelize } from "../../configs/database.js";
import { errorLogger, infoLogger } from "../../utils/loggers.js";
import analyticsCron, {
  sendAnalyticsDigestNow,
} from "../../cron/analytics.cron.js";

/**
 * Send the daily analytics digest immediately.
 *
 * Usage (inside the app container, where env vars are injected):
 *   node src/database/seeds/sendAnalyticsDigest.js
 *
 * The daily cron still runs at 08:00 Europe/Berlin. This script exists for
 * "send now" / verification and stops the cron tasks it imports.
 */
try {
  const result = await sendAnalyticsDigestNow();
  infoLogger(
    `analytics digest sent: ${result.delivered}/${result.recipients.length} to ${result.recipients.join(", ")}`,
  );
  console.log(JSON.stringify(result));
} catch (error) {
  errorLogger("analytics digest send failed", error);
  process.exitCode = 1;
} finally {
  analyticsCron.stop();
  await sequelize.close();
}
