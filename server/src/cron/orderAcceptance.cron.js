import cron from "node-cron";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import orderService from "../modules/order/order.services.js";

/**
 * Cancels and refunds orders the provider never accepted within the 3-day
 * window. Runs every minute; the service locks each order before acting so a
 * late acceptance cannot race the expiry.
 */
const orderAcceptanceCron = cron.schedule("0 * * * * *", async () => {
  try {
    const expired = await orderService.expirePendingAcceptances();
    if (expired > 0) {
      infoLogger(`Expired ${expired} unanswered order(s)`);
    }
  } catch (error) {
    errorLogger("Order acceptance expiry failed:", error);
  }
});

orderAcceptanceCron.start();

export default orderAcceptanceCron;
