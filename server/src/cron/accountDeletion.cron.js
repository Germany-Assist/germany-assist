import cron from "node-cron";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import {
  processDueDeletions,
  sendDeletionReminders,
  anonymizeAccount,
  computeBlockers,
} from "../modules/accountDeletion/accountDeletion.service.js";

/**
 * Account deletion worker: runs hourly.
 * - Sends the 48h reminder for requests entering the final 48 hours.
 * - Executes due scheduled requests inside transactions after re-checking all
 *   preconditions (ADR-0007 §5).
 *
 * Logs contain counts only, never personal data.
 */
export async function runAccountDeletionSweep({ now = new Date() } = {}) {
  const reminderSummary = await sendDeletionReminders({ now });
  const dueSummary = await processDueDeletions({ now });
  const summary = {
    remindersSent: Number(reminderSummary?.remindersSent) || 0,
    processed: Number(dueSummary?.processed) || 0,
    completed: Number(dueSummary?.completed) || 0,
    blocked: Number(dueSummary?.blocked) || 0,
    skipped: Number(dueSummary?.skipped) || 0,
    errors: Number(dueSummary?.errors) || 0,
  };
  if (summary.remindersSent || summary.processed || summary.errors) {
    infoLogger(
      `Account deletion worker: ${summary.remindersSent} reminder(s), ${summary.completed} completed, ${summary.blocked} blocked, ${summary.errors} error(s)`,
    );
  }
  return summary;
}

export const runSweep = runAccountDeletionSweep;

const accountDeletionCron = cron.schedule("0 0 * * * *", async () => {
  try {
    await runAccountDeletionSweep();
  } catch (error) {
    errorLogger("account deletion cron failed", {
      errorName: error?.name || "Error",
    });
  }
});

accountDeletionCron.start();

export function stop() {
  return accountDeletionCron.stop();
}

export {
  processDueDeletions,
  sendDeletionReminders,
  anonymizeAccount,
  computeBlockers,
};

export default accountDeletionCron;
