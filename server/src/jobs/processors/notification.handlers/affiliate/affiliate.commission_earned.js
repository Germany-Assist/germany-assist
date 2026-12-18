import db from "../../../../database/index.js";
import socketNotificationServices from "../../../../sockets/services/notificationService.js";
import emailQueue from "../../../../jobs/queues/email.queue.js";
import { FRONTEND_URL } from "../../../../configs/serverConfig.js";
import affiliateCommissionTemplate from "../../../../services/email/templates/affiliateCommissionTemplate.js";

const frontendUrl = () => String(FRONTEND_URL || "").replace(/\/$/, "");

/**
 * affiliate.commission_earned — a referred client's order completed and the
 * 1% commission was created. No client PII is included (ADR 0014 §4.1).
 */
async function handleAffiliateCommissionEarned({ commissionId }) {
  if (!commissionId) throw new Error("commissionId is required");
  const commission = await db.AffiliateCommission.findByPk(commissionId, {
    include: [
      {
        model: db.AffiliateProfile,
        as: "affiliateProfile",
        include: [{ model: db.User, as: "user", attributes: ["id", "email", "firstName"] }],
      },
      {
        model: db.Order,
        as: "order",
        attributes: ["id"],
        include: [{ model: db.Service, attributes: ["id", "title"] }],
      },
    ],
  });
  const affiliateUser = commission?.affiliateProfile?.user;
  if (!commission || !affiliateUser) {
    throw new Error(`Affiliate commission ${commissionId} or its affiliate not found`);
  }
  const amountEur = (Number(commission.amountCents) / 100).toFixed(2);
  const serviceTitle = commission.order?.Service?.title || null;
  const message = `You earned €${amountEur} in commission from a completed order${serviceTitle ? ` for “${serviceTitle}”` : ""}.`;
  const notification = await db.Notification.create({
    userId: affiliateUser.id,
    title: "Affiliate commission earned",
    message,
    url: "/dashboard/commissions",
    type: "info",
    category: "finance",
    metadata: {
      commissionId: commission.id,
      templateKey: "affiliate.commission_earned",
      templateParams: {
        amount: Number(commission.amountCents) / 100,
        currency: commission.currency || "eur",
        serviceTitle: serviceTitle || "",
      },
    },
  });
  socketNotificationServices.sendSocketNotification(affiliateUser.id, {
    id: notification.id,
    message,
  });
  await emailQueue.add("sendEmail", {
    to: affiliateUser.email,
    subject: `You earned €${amountEur} in affiliate commission`,
    html: affiliateCommissionTemplate({
      recipientName: affiliateUser.firstName,
      amountEur,
      serviceTitle,
    }),
  });
  return { success: true };
}

export default handleAffiliateCommissionEarned;
