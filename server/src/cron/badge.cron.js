import cron from "node-cron";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import badgeService from "../services/badge.service.js";

/**
 * Daily badge maintenance. Expiry is applied every run; performance badges are
 * recomputed daily so the monthly/quarterly validity windows stay truthful.
 */
const badgeCron = cron.schedule("0 3 * * *", async () => {
  try {
    const evaluated = await badgeService.evaluateAllProviders();
    infoLogger(`Badge cron evaluated ${evaluated} provider(s)`);
  } catch (error) {
    errorLogger("Badge cron failed:", error);
  }
});

badgeCron.start();

export default badgeCron;
