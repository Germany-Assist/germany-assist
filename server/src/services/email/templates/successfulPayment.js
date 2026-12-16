import baseLayout from "./baseEmailLayout.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

export function successfulPaymentEmail({
  providerName,
  userEmail,
  relatedType,
  relatedHashId,
  serviceTitle,
  amount,
}) {
  const systemMessage = `Successful payment from user ${userEmail} for ${relatedType} ${relatedHashId} of service ${serviceTitle}`;

  const content = `
    <p>${escapeHtml(providerName)}</p>

    <p>Great news! 🎉</p>

    <p>
      A payment has been successfully processed for the service.
    </p>

    <table style="margin-top:15px; font-size:14px;">
      <tr>
        <td><strong>Service:</strong></td>
        <td>${escapeHtml(serviceTitle)}</td>
      </tr>
      <tr>
        <td><strong>Paid By:</strong></td>
        <td>${escapeHtml(userEmail)}</td>
      </tr>
      <tr>
        <td><strong>Reference:</strong></td>
        <td>${escapeHtml(relatedType)} ${escapeHtml(relatedHashId)}</td>
      </tr>
      ${
        amount
          ? `
      <tr>
        <td><strong>Amount:</strong></td>
        <td>$${escapeHtml(amount)}</td>
      </tr>`
          : ""
      }
    </table>

    <p style="margin-top:20px;">
      You can now start working on the order.
    </p>

    <hr />
    <p style="font-size:12px; color:#888;">
      System Log: ${escapeHtml(systemMessage)}
    </p>
  `;

  return baseLayout({
    title: "Order Activated – Payment Successful",
    content,
  });
}
