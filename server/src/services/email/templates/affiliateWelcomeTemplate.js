import baseLayout from "./baseEmailLayout.js";
import { FRONTEND_URL } from "../../../configs/serverConfig.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

const frontendUrl = () => String(FRONTEND_URL || "").replace(/\/$/, "");

/**
 * Welcome email sent when an affiliate verifies their email (ADR 0014 D8).
 * Contains the referral link, the commission rate and the payout threshold
 * rule so the affiliate is informed upfront.
 */
export default function affiliateWelcomeTemplate({
  recipientName,
  referralUrl,
  commissionPercent = "1",
  payoutMinimumEur = 50,
}) {
  const safeName = escapeHtml(recipientName || "there");
  const safeUrl = escapeHtml(referralUrl || `${frontendUrl()}/dashboard`);
  const content = `
    <p>Hello ${safeName},</p>
    <p>Welcome to the Germany Assist affiliate program. Your account is ready.</p>
    <p>Your personal referral link:</p>
    <p><a href="${safeUrl}">${safeUrl}</a></p>
    <p>When a client signs up through your link and their order completes, you earn ${escapeHtml(
      commissionPercent,
    )}% of the order amount. Commissions accumulate and are paid out at the beginning of the following month.</p>
    <p><strong>How attribution works:</strong> your link stores a 30-day first-touch cookie in the visitor's browser — the first link clicked wins and is never overwritten. An order completes after the 14-day review window passes with no dispute, and only then does your commission arise.</p>
    <p><strong>Payout rule:</strong> no money is sent until your balance reaches €${escapeHtml(
      payoutMinimumEur,
    )}. Below that threshold your earnings roll over automatically to the next month. Payouts require a SEPA-zone IBAN — add your bank details in the affiliate portal under Payouts.</p>
    <p><a href="${frontendUrl()}/dashboard">Open your affiliate dashboard</a></p>
  `;
  return baseLayout({ title: "Welcome to the Germany Assist affiliate program", content });
}
