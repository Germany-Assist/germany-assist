import baseLayout from "./baseEmailLayout.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

export function orderStatusEmail({
  title,
  recipientName,
  mainMessage,
  orderId,
  serviceTitle,
  deadline = null,
  relatedUserEmail,
  relatedProviderName,
  includeSystemLog = false,
  actionUrl = null,
  actionLabel = null,
}) {
  const systemMessage = `Order ${orderId} for service ${serviceTitle}`;

  const content = `
    <p>Hello ${escapeHtml(recipientName)},</p>

    <p>${escapeHtml(mainMessage)}</p>

    <table style="margin-top:15px; font-size:14px;">
      <tr>
        <td><strong>Order ID:</strong></td>
        <td>${escapeHtml(orderId)}</td>
      </tr>
      <tr>
        <td><strong>Service:</strong></td>
        <td>${escapeHtml(serviceTitle)}</td>
      </tr>
      ${
        deadline
          ? `
        <tr>
          <td><strong>Deadline:</strong></td>
          <td>${escapeHtml(deadline)}</td>
        </tr>
      `
          : ""
      }
      ${
        relatedUserEmail
          ? `
        <tr>
          <td><strong>User:</strong></td>
          <td>${escapeHtml(relatedUserEmail)}</td>
        </tr>
      `
          : ""
      }
      ${
        relatedProviderName
          ? `
        <tr>
          <td><strong>Service Provider:</strong></td>
          <td>${escapeHtml(relatedProviderName)}</td>
        </tr>
      `
          : ""
      }
    </table>

    ${
      actionUrl
        ? `
      <p style="margin-top:20px;">
        <a href="${escapeHtml(actionUrl)}"
           style="display:inline-block; padding:11px 20px; background:#024CEE; color:#ffffff; text-decoration:none; border-radius:8px; font-weight:600;">
          ${escapeHtml(actionLabel || "Open")}
        </a>
      </p>
      <p style="font-size:12px; color:#6b7280; word-break:break-all;">
        ${escapeHtml(actionUrl)}
      </p>
    `
        : ""
    }

    ${
      includeSystemLog
        ? `
      <hr />
      <p style="font-size:12px; color:#888;">
        System Log: ${escapeHtml(systemMessage)}
      </p>
    `
        : ""
    }
  `;

  return baseLayout({
    title,
    content,
  });
}
