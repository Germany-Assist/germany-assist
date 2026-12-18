import { infoLogger } from "../utils/loggers.js";
import payoutCron from "./payout.cron.js";
import timelinesClosingCron from "./timelines.cron.js";
import analyticsCron from "./analytics.cron.js";
import orderAcceptanceCron from "./orderAcceptance.cron.js";
import badgeCron from "./badge.cron.js";
import eventRemindersCron from "./eventReminders.cron.js";
import eventRecordingRemindersCron from "./eventRecordingReminders.cron.js";
import orderDeadlineCron from "./orderDeadline.cron.js";
import accountDeletionCron from "./accountDeletion.cron.js";
import retentionCron from "./retention.cron.js";
import affiliatePayoutCron from "./affiliatePayout.cron.js";
import safetyCron from "./safety.cron.js";

export async function shutdownCron() {
  infoLogger("shuting down the cron jobs");
  await payoutCron.stop();
  await timelinesClosingCron.stop();
  await analyticsCron.stop();
  await orderAcceptanceCron.stop();
  await badgeCron.stop();
  await eventRemindersCron.stop();
  await eventRecordingRemindersCron.stop();
  await orderDeadlineCron.stop();
  await accountDeletionCron.stop();
  await retentionCron.stop();
  await affiliatePayoutCron.stop();
  await safetyCron.stop();
}
