import baseLayout from "./baseEmailLayout.js";
import { FRONTEND_URL } from "../../../configs/serverConfig.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

const frontendUrl = () => String(FRONTEND_URL || "").replace(/\/$/, "");

/**
 * Referral signup email (ADR 0018 D3). Sent when a client creates an account
 * through the affiliate's referral link. Deliberately contains no client
 * name or email — affiliates never see customer PII (ADR 0014 §4.1).
 */
export default function affiliateReferralSignupTemplate({
  recipientName,
  commissionPercent = "1",
}) {
  const safeName = escapeHtml(recipientName || "there");
  const safeRate = escapeHtml(commissionPercent);
  const content = `
    <p>Hello ${safeName},</p>
    <p>Great news — someone just joined Germany Assist through your referral link.</p>
    <p>You'll earn <strong>${safeRate}%</strong> of every completed order they place, for as long as they remain your referral. Commissions are created when an order completes after the 14-day review window.</p>
    <p><a href="${frontendUrl()}/dashboard/referrals">View your referrals</a></p>
  `;
  return baseLayout({ title: "Someone joined through your referral link", content });
}
