import cron from "node-cron";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import { runOrderDeadlineReminders } from "../modules/order/orderDeadline.service.js";

const orderDeadlineCron = cron.schedule("*/10 * * * *", async () => {
  try {
    const summary = await runOrderDeadlineReminders();
    if (summary.remindersCompletion || summary.remindersAcceptance) {
      infoLogger(
        `Order deadline reminders sent: ${summary.remindersCompletion} completion, ${summary.remindersAcceptance} acceptance`,
      );
    }
  } catch (error) {
    errorLogger("Order deadline reminder cron failed:", error);
  }
});

orderDeadlineCron.start();

export default orderDeadlineCron;
