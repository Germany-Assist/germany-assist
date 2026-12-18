import cron from "node-cron";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import affiliatesServices from "../modules/affiliates/affiliates.services.js";

/**
 * Monthly affiliate payout batch generation (ADR 0014 D5).
 *
 * Runs 09:00 UTC on the 1st of each month. For every active affiliate the
 * pending commission balance is summed: below the €50 threshold the balance
 * rolls over (no batch, no email); at/above the threshold a batch is created
 * — pending when a SEPA payout method is on file, skipped otherwise (the
 * affiliate gets a payout-hold email). Monthly summary emails are queued
 * after batch generation. Admins approve/mark paid from /dashboard/affiliates.
 */
const affiliatePayoutCron = cron.schedule("0 9 1 * *", async () => {
  // periodMonth = the month that just ended, e.g. "2026-12" on 2027-01-01.
  const now = new Date();
  const period = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const periodMonth = `${period.getUTCFullYear()}-${String(
    period.getUTCMonth() + 1,
  ).padStart(2, "0")}`;
  try {
    infoLogger(`Generating affiliate payout batches for ${periodMonth}`);
    await affiliatesServices.generateMonthlyPayoutBatches(periodMonth);
    await affiliatesServices.queueMonthlySummaries(periodMonth);
  } catch (error) {
    errorLogger("Affiliate payout cron failed:", error);
  }
});
affiliatePayoutCron.start();

export default affiliatePayoutCron;
