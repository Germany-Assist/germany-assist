import baseLayout from "./baseEmailLayout.js";
import { FRONTEND_URL } from "../../../configs/serverConfig.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

const frontendUrl = () => String(FRONTEND_URL || "").replace(/\/$/, "");

/**
 * Payout confirmation email, sent when an admin marks a batch as paid
 * (ADR 0014 D8).
 */
export default function affiliatePayoutTemplate({
  recipientName,
  amountEur,
  reference,
  periodLabel,
}) {
  const safeName = escapeHtml(recipientName || "there");
  const content = `
    <p>Hello ${safeName},</p>
    <p>Your affiliate payout of <strong>€${escapeHtml(amountEur)}</strong> for ${escapeHtml(
      periodLabel || "this period",
    )} has been sent.</p>
    <p>Bank transfer reference: <strong>${escapeHtml(reference || "—")}</strong></p>
    <p>Depending on your bank, the transfer can take 1–3 business days to arrive.</p>
    <p><a href="${frontendUrl()}/dashboard/payouts">View your payout history</a></p>
  `;
  return baseLayout({ title: "Your affiliate payout has been sent", content });
}
