import cron from "node-cron";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import { runRecordingReminders } from "../modules/events/eventRecordingReminder.service.js";

// Run every hour — the service itself handles cadence logic (24h/72h/7d).
// Hourly is frequent enough for timely reminders without being wasteful.
const eventRecordingRemindersCron = cron.schedule("0 * * * *", async () => {
  try {
    const summary = await runRecordingReminders();
    if (summary.remindersSent || summary.escalationsSent) {
      infoLogger(
        `Event recording reminders: ${summary.remindersSent} sent, ${summary.escalationsSent} escalations`,
      );
    }
  } catch (error) {
    errorLogger("event recording reminders cron failed:", error);
  }
});
eventRecordingRemindersCron.start();

export default eventRecordingRemindersCron;
