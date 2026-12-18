import db from "../../../../database/index.js";
import socketNotificationServices from "../../../../sockets/services/notificationService.js";

/**
 * affiliate.commission_clawed_back — the order behind a commission was
 * refunded; the commission was reversed. In-app notification only.
 */
async function handleAffiliateCommissionClawedBack({ commissionId }) {
  if (!commissionId) throw new Error("commissionId is required");
  const commission = await db.AffiliateCommission.findByPk(commissionId, {
    include: [
      {
        model: db.AffiliateProfile,
        as: "affiliateProfile",
        include: [{ model: db.User, as: "user", attributes: ["id"] }],
      },
    ],
  });
  const affiliateUser = commission?.affiliateProfile?.user;
  if (!commission || !affiliateUser) {
    throw new Error(`Affiliate commission ${commissionId} or its affiliate not found`);
  }
  const amountEur = (Number(commission.amountCents) / 100).toFixed(2);
  const message = `A commission of €${amountEur} was reversed because the underlying order was refunded.`;
  const notification = await db.Notification.create({
    userId: affiliateUser.id,
    title: "Affiliate commission reversed",
    message,
    url: "/dashboard/commissions",
    type: "warning",
    category: "finance",
    metadata: {
      commissionId: commission.id,
      templateKey: "affiliate.commission_clawed_back",
      templateParams: {
        amount: Number(commission.amountCents) / 100,
        currency: commission.currency || "eur",
      },
    },
  });
  socketNotificationServices.sendSocketNotification(affiliateUser.id, {
    id: notification.id,
    message,
  });
  return { success: true };
}

export default handleAffiliateCommissionClawedBack;
