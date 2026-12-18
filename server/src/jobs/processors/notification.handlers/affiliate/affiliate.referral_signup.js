import db from "../../../../database/index.js";
import socketNotificationServices from "../../../../sockets/services/notificationService.js";
import emailQueue from "../../../../jobs/queues/email.queue.js";
import { FRONTEND_URL } from "../../../../configs/serverConfig.js";
import affiliateReferralSignupTemplate from "../../../../services/email/templates/affiliateReferralSignupTemplate.js";

const frontendUrl = () => String(FRONTEND_URL || "").replace(/\/$/, "");

/**
 * affiliate.referral_signup — a client created an account through the
 * affiliate's referral link (ADR 0018 D3). No client PII is included
 * (ADR 0014 §4.1): the affiliate learns that a signup occurred, never who.
 */
async function handleAffiliateReferralSignup({ affiliateProfileId }) {
  if (!affiliateProfileId) throw new Error("affiliateProfileId is required");
  const profile = await db.AffiliateProfile.findByPk(affiliateProfileId, {
    include: [
      {
        model: db.User,
        as: "user",
        attributes: ["id", "email", "firstName"],
      },
    ],
  });
  const affiliateUser = profile?.user;
  if (!profile || !affiliateUser) {
    throw new Error(`Affiliate profile ${affiliateProfileId} or its user not found`);
  }
  const commissionPercent = String(
    Math.round(Number(profile.commissionRate) * 10000) / 100,
  );
  const message = "Someone joined Germany Assist through your referral link.";
  const notification = await db.Notification.create({
    userId: affiliateUser.id,
    title: "New referral signup",
    message,
    url: "/dashboard/referrals",
    type: "info",
    category: "referral",
    metadata: {
      affiliateProfileId: profile.id,
      templateKey: "affiliate.referral_signup",
      templateParams: { commissionPercent },
    },
  });
  socketNotificationServices.sendSocketNotification(affiliateUser.id, {
    id: notification.id,
    message,
  });
  await emailQueue.add("sendEmail", {
    to: affiliateUser.email,
    subject: "Someone joined Germany Assist through your link",
    html: affiliateReferralSignupTemplate({
      recipientName: affiliateUser.firstName,
      commissionPercent,
    }),
  });
  return { success: true };
}

export default handleAffiliateReferralSignup;
