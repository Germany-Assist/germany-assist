import db from "../../../../database/index.js";
import emailQueue from "../../../../jobs/queues/email.queue.js";
import affiliateMonthlySummaryTemplate from "../../../../services/email/templates/affiliateMonthlySummaryTemplate.js";

/**
 * affiliate.monthly_summary — queued by the monthly cron after batch
 * generation. Email only; the dashboard already carries the live numbers.
 */
async function handleAffiliateMonthlySummary({ affiliateProfileId, periodMonth }) {
  if (!affiliateProfileId || !periodMonth) {
    throw new Error("affiliateProfileId and periodMonth are required");
  }
  const profile = await db.AffiliateProfile.findByPk(affiliateProfileId, {
    include: [{ model: db.User, as: "user", attributes: ["id", "email", "firstName"] }],
  });
  if (!profile?.user) {
    throw new Error(`Affiliate profile ${affiliateProfileId} not found`);
  }
  const [referralsCount, earnedCents, batch] = await Promise.all([
    db.User.count({ where: { referredByAffiliateId: profile.id } }),
    db.AffiliateCommission.sum("amountCents", {
      where: { affiliateProfileId: profile.id, status: ["pending", "payable", "paid"] },
    }),
    db.AffiliatePayoutBatch.findOne({
      where: { affiliateProfileId: profile.id, periodMonth },
    }),
  ]);
  await emailQueue.add("sendEmail", {
    to: profile.user.email,
    subject: `Your affiliate summary for ${periodMonth}`,
    html: affiliateMonthlySummaryTemplate({
      recipientName: profile.user.firstName,
      periodLabel: periodMonth,
      referralsCount,
      earnedEur: ((Number(earnedCents) || 0) / 100).toFixed(2),
      payoutEur: batch ? (Number(batch.amountCents) / 100).toFixed(2) : null,
      payoutStatus: batch?.status || null,
    }),
    // Email-only event (ADR 0014 D8): the template key identifies the
    // producing template for the notification contract test.
    metadata: {
      templateKey: "affiliate.monthly_summary",
      templateParams: { periodMonth },
    },
  });
  return { success: true };
}

export default handleAffiliateMonthlySummary;
