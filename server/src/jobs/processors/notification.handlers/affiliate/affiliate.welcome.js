import db from "../../../../database/index.js";
import socketNotificationServices from "../../../../sockets/services/notificationService.js";
import emailQueue from "../../../../jobs/queues/email.queue.js";
import { errorLogger } from "../../../../utils/loggers.js";
import { FRONTEND_URL } from "../../../../configs/serverConfig.js";
import affiliateWelcomeTemplate from "../../../../services/email/templates/affiliateWelcomeTemplate.js";

const frontendUrl = () => String(FRONTEND_URL || "").replace(/\/$/, "");

/**
 * affiliate.welcome — sent once the affiliate's email is verified (or
 * immediately for Google signups, which are verified at creation).
 */
async function handleAffiliateWelcome({ userId }) {
  if (!userId) throw new Error("userId is required");
  const user = await db.User.findByPk(userId, {
    attributes: ["id", "email", "firstName"],
  });
  const profile = await db.AffiliateProfile.findOne({ where: { userId } });
  if (!user || !profile) {
    throw new Error(`Affiliate user ${userId} or profile not found`);
  }
  const referralUrl = `${frontendUrl()}/r/${profile.referralCode}`;
  const message = `Welcome to the affiliate program. Your referral link is ${referralUrl} — you earn ${Number(profile.commissionRate) * 100}% of every completed order from clients who sign up through it.`;
  const notification = await db.Notification.create({
    userId: user.id,
    title: "Welcome to the affiliate program",
    message,
    url: "/dashboard",
    type: "info",
    category: "account",
    metadata: {
      templateKey: "affiliate.welcome",
      templateParams: { referralUrl },
    },
  });
  socketNotificationServices.sendSocketNotification(user.id, {
    id: notification.id,
    message,
  });
  await emailQueue.add("sendEmail", {
    to: user.email,
    subject: "Welcome to the Germany Assist affiliate program",
    html: affiliateWelcomeTemplate({
      recipientName: user.firstName,
      referralUrl,
      commissionPercent: String(Math.round(Number(profile.commissionRate) * 10000) / 100),
    }),
  });
  return { success: true };
}

export default handleAffiliateWelcome;
