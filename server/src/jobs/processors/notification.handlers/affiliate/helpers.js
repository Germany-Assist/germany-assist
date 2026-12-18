import db from "../../../../database/index.js";

/**
 * Shared loader for affiliate payout-batch handlers: the batch, its affiliate
 * profile and the affiliate's user account.
 */
export async function loadBatchContext(batchId) {
  const batch = await db.AffiliatePayoutBatch.findByPk(batchId, {
    include: [
      {
        model: db.AffiliateProfile,
        as: "affiliateProfile",
        include: [
          { model: db.User, as: "user", attributes: ["id", "email", "firstName"] },
        ],
      },
    ],
  });
  if (!batch || !batch.affiliateProfile?.user) {
    throw new Error(`Affiliate payout batch ${batchId} or its affiliate not found`);
  }
  return {
    batch,
    profile: batch.affiliateProfile,
    user: batch.affiliateProfile.user,
    amountEur: (Number(batch.amountCents) / 100).toFixed(2),
  };
}

export async function createAffiliateNotification(userId, { title, message, url, type = "info", metadata = {} }) {
  const notification = await db.Notification.create({
    userId,
    title,
    message,
    url,
    type,
    category: "finance",
    metadata,
  });
  return notification;
}