import cron from "node-cron";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import { runEventReminders } from "../modules/events/eventReminder.service.js";

const eventRemindersCron = cron.schedule("*/5 * * * *", async () => {
  try {
    const summary = await runEventReminders();
    if (summary.reminders24 || summary.reminders1) {
      infoLogger(
        `Event reminders sent: ${summary.reminders24} 24h, ${summary.reminders1} 1h`,
      );
    }
  } catch (error) {
    errorLogger("event reminders cron failed:", error);
  }
});
eventRemindersCron.start();

export default eventRemindersCron;
