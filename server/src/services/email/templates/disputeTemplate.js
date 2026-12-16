import baseLayout from "./baseEmailLayout.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

export function disputeEmail({
  title,
  recipientName,
  message,
  disputeId,
  orderId,
}) {
  const content = `
    <p>Hello ${escapeHtml(recipientName)},</p>

    <p>${escapeHtml(message)}</p>

    <p style="margin-top:15px; font-size:14px;">
      <strong>Dispute ID:</strong> ${escapeHtml(disputeId)}<br/>
      <strong>Order ID:</strong> ${escapeHtml(orderId)}
    </p>
  `;

  return baseLayout({
    title,
    content,
  });
}
