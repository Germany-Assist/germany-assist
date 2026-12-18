import socketNotificationServices from "../../../../sockets/services/notificationService.js";
import { createAffiliateNotification, loadBatchContext } from "./helpers.js";

/**
 * affiliate.payout_failed — an admin marked the batch as failed; the
 * commissions returned to pending and roll into the next batch.
 */
async function handleAffiliatePayoutFailed({ batchId }) {
  if (!batchId) throw new Error("batchId is required");
  const { batch, user, amountEur } = await loadBatchContext(batchId);
  const message = `Your payout of €${amountEur} for ${batch.periodMonth} could not be completed. The amount stays in your balance and rolls into the next payout.`;
  const notification = await createAffiliateNotification(user.id, {
    title: "Affiliate payout delayed",
    message,
    url: "/dashboard/payouts",
    type: "warning",
    metadata: {
      batchId: batch.id,
      templateKey: "affiliate.payout_failed",
      templateParams: {
        amount: Number(batch.amountCents) / 100,
        currency: batch.currency || "eur",
        periodMonth: batch.periodMonth,
      },
    },
  });
  socketNotificationServices.sendSocketNotification(user.id, {
    id: notification.id,
    message,
  });
  return { success: true };
}

export default handleAffiliatePayoutFailed;
