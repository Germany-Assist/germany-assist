import baseLayout from "./baseEmailLayout.js";
import { FRONTEND_URL } from "../../../configs/serverConfig.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

const frontendUrl = () => String(FRONTEND_URL || "").replace(/\/$/, "");

/**
 * Payout-hold email, sent when the monthly cron reaches the threshold but
 * the affiliate has no payout method on file (ADR 0014 D5/D8).
 */
export default function affiliatePayoutHoldTemplate({
  recipientName,
  amountEur,
  periodLabel,
}) {
  const safeName = escapeHtml(recipientName || "there");
  const content = `
    <p>Hello ${safeName},</p>
    <p>Your affiliate balance of <strong>€${escapeHtml(amountEur)}</strong> for ${escapeHtml(
      periodLabel || "this period",
    )} is ready, but your payout is on hold because no bank details are on file.</p>
    <p>Add a SEPA-zone IBAN in your payout settings to receive it. Your balance stays reserved and rolls into the next payout once your details are saved.</p>
    <p><a href="${frontendUrl()}/dashboard/payouts">Add your bank details</a></p>
  `;
  return baseLayout({ title: "Your affiliate payout is on hold", content });
}
