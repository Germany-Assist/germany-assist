import baseLayout from "./baseEmailLayout.js";
import { FRONTEND_URL } from "../../../configs/serverConfig.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

const frontendUrl = () => String(FRONTEND_URL || "").replace(/\/$/, "");

/**
 * Monthly earnings summary (ADR 0014 D8), sent after the monthly batch
 * generation on the 1st of each month.
 */
export default function affiliateMonthlySummaryTemplate({
  recipientName,
  periodLabel,
  referralsCount = 0,
  earnedEur = "0.00",
  payoutEur = null,
  payoutStatus = null,
}) {
  const safeName = escapeHtml(recipientName || "there");
  const safePeriod = escapeHtml(periodLabel || "");
  const payoutLine = payoutEur
    ? `<p>Your payout for this period: <strong>€${escapeHtml(payoutEur)}</strong> (${escapeHtml(payoutStatus || "pending")}). The transfer is initiated by our team after admin approval.</p>`
    : `<p>No payout was generated this month. Your balance rolls over automatically until it reaches the payout threshold.</p>`;
  const content = `
    <p>Hello ${safeName},</p>
    <p>Here is your affiliate summary for ${safePeriod}:</p>
    <ul>
      <li>Referred clients: ${escapeHtml(referralsCount)}</li>
      <li>Commissions earned: €${escapeHtml(earnedEur)}</li>
    </ul>
    ${payoutLine}
    <p><a href="${frontendUrl()}/dashboard">Open your affiliate dashboard</a></p>
  `;
  return baseLayout({ title: `Your affiliate summary for ${periodLabel || "this month"}`, content });
}
