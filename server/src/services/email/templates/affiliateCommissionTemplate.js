import baseLayout from "./baseEmailLayout.js";
import { FRONTEND_URL } from "../../../configs/serverConfig.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

const frontendUrl = () => String(FRONTEND_URL || "").replace(/\/$/, "");

/**
 * Commission-earned email (ADR 0014 D8). Deliberately contains no client
 * name or email — affiliates never see customer PII (§4.1).
 */
export default function affiliateCommissionTemplate({
  recipientName,
  amountEur,
  serviceTitle,
}) {
  const safeName = escapeHtml(recipientName || "there");
  const safeAmount = escapeHtml(amountEur);
  const safeService = escapeHtml(serviceTitle || "a completed order");
  const content = `
    <p>Hello ${safeName},</p>
    <p>You earned <strong>€${safeAmount}</strong> in commission from a completed order${safeService ? ` for “${safeService}”` : ""}.</p>
    <p>The amount has been added to your balance. Commissions are paid out at the beginning of the following month once your balance reaches the payout threshold.</p>
    <p><a href="${frontendUrl()}/dashboard/commissions">View your commissions</a></p>
  `;
  return baseLayout({ title: "You earned an affiliate commission", content });
}
