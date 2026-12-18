import socketNotificationServices from "../../../../sockets/services/notificationService.js";
import emailQueue from "../../../../jobs/queues/email.queue.js";
import affiliatePayoutHoldTemplate from "../../../../services/email/templates/affiliatePayoutHoldTemplate.js";
import { createAffiliateNotification, loadBatchContext } from "./helpers.js";

/**
 * affiliate.payout_hold — the threshold was reached but no payout method is
 * on file; the cron created a skipped batch.
 */
async function handleAffiliatePayoutHold({ batchId }) {
  if (!batchId) throw new Error("batchId is required");
  const { batch, user, amountEur } = await loadBatchContext(batchId);
  const message = `Your payout of €${amountEur} for ${batch.periodMonth} is on hold — add your bank details to receive it.`;
  const notification = await createAffiliateNotification(user.id, {
    title: "Payout on hold — bank details needed",
    message,
    url: "/dashboard/payouts",
    type: "warning",
    metadata: {
      batchId: batch.id,
      templateKey: "affiliate.payout_hold",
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
  await emailQueue.add("sendEmail", {
    to: user.email,
    subject: "Your affiliate payout is on hold — add your bank details",
    html: affiliatePayoutHoldTemplate({
      recipientName: user.firstName,
      amountEur,
      periodLabel: batch.periodMonth,
    }),
  });
  return { success: true };
}

export default handleAffiliatePayoutHold;
