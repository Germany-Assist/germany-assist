import cron from "node-cron";
import db from "../database/index.js";
import { Op } from "sequelize";
import { sequelize } from "../configs/database.js";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import { ESCROW_HOLD_DAYS } from "../configs/serverConfig.js";
import escrowService from "../services/escrow.service.js";

/**
 * Fallback release for orders the client never confirms. Provider delivery
 * moves an order to pending_completion; after the escrow window it is released
 * automatically unless a dispute is open.
 */
const payoutCron = cron.schedule("0 * * * * *", async () => {
  const cutoff = new Date(
    Date.now() - Math.max(ESCROW_HOLD_DAYS, 0) * 24 * 60 * 60 * 1000,
  );
  try {
    const orders = await db.Order.findAll({
      where: {
        status: "pending_completion",
        [Op.or]: [
          { reviewEndsAt: { [Op.lte]: new Date() } },
          {
            reviewEndsAt: null,
            updatedAt: { [Op.lte]: cutoff },
          },
        ],
        id: {
          [Op.notIn]: sequelize.literal(`(
            SELECT "order_id"
            FROM "disputes"
            WHERE status != 'resolved'
          )`),
        },
      },
      attributes: ["id"],
    });

    if (orders.length === 0) {
      infoLogger("No closed Order ready to move");
      return;
    }

    let released = 0;
    for (const order of orders) {
      try {
        const result = await escrowService.releaseOrderToPayout({
          orderId: order.id,
          reason: `Order was completed after the ${ESCROW_HOLD_DAYS}-day escrow window`,
        });
        if (!result.alreadyReleased) released += 1;
      } catch (error) {
        errorLogger(`Failed to release order ${order.id}:`, error);
      }
    }
    infoLogger(`Released ${released} order(s) from escrow`);
  } catch (err) {
    errorLogger(err);
  }
});
payoutCron.start();

export default payoutCron;
