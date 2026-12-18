import socketNotificationServices from "../../../../sockets/services/notificationService.js";
import emailQueue from "../../../../jobs/queues/email.queue.js";
import affiliatePayoutTemplate from "../../../../services/email/templates/affiliatePayoutTemplate.js";
import { createAffiliateNotification, loadBatchContext } from "./helpers.js";

/**
 * affiliate.payout_paid — an admin marked the monthly batch as paid.
 */
async function handleAffiliatePayoutPaid({ batchId }) {
  if (!batchId) throw new Error("batchId is required");
  const { batch, user, amountEur } = await loadBatchContext(batchId);
  const message = `Your payout of €${amountEur} for ${batch.periodMonth} has been sent${batch.reference ? ` (reference ${batch.reference})` : ""}.`;
  const notification = await createAffiliateNotification(user.id, {
    title: "Affiliate payout sent",
    message,
    url: "/dashboard/payouts",
    metadata: {
      batchId: batch.id,
      templateKey: "affiliate.payout_paid",
      templateParams: {
        amount: Number(batch.amountCents) / 100,
        currency: batch.currency || "eur",
        periodMonth: batch.periodMonth,
        reference: batch.reference || "",
      },
    },
  });
  socketNotificationServices.sendSocketNotification(user.id, {
    id: notification.id,
    message,
  });
  await emailQueue.add("sendEmail", {
    to: user.email,
    subject: `Your affiliate payout of €${amountEur} has been sent`,
    html: affiliatePayoutTemplate({
      recipientName: user.firstName,
      amountEur,
      reference: batch.reference,
      periodLabel: batch.periodMonth,
    }),
  });
  return { success: true };
}

export default handleAffiliatePayoutPaid;
