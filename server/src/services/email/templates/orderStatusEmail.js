import baseLayout from "./baseEmailLayout.js";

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
    <p>Hello ${recipientName},</p>

    <p>${mainMessage}</p>

    <table style="margin-top:15px; font-size:14px;">
      <tr>
        <td><strong>Order ID:</strong></td>
        <td>${orderId}</td>
      </tr>
      <tr>
        <td><strong>Service:</strong></td>
        <td>${serviceTitle}</td>
      </tr>
      ${
        deadline
          ? `
        <tr>
          <td><strong>Deadline:</strong></td>
          <td>${deadline}</td>
        </tr>
      `
          : ""
      }
      ${
        relatedUserEmail
          ? `
        <tr>
          <td><strong>User:</strong></td>
          <td>${relatedUserEmail}</td>
        </tr>
      `
          : ""
      }
      ${
        relatedProviderName
          ? `
        <tr>
          <td><strong>Service Provider:</strong></td>
          <td>${relatedProviderName}</td>
        </tr>
      `
          : ""
      }
    </table>

    ${
      actionUrl
        ? `
      <p style="margin-top:20px;">
        <a href="${actionUrl}"
           style="display:inline-block; padding:11px 20px; background:#024CEE; color:#ffffff; text-decoration:none; border-radius:8px; font-weight:600;">
          ${actionLabel || "Open"}
        </a>
      </p>
      <p style="font-size:12px; color:#6b7280; word-break:break-all;">
        ${actionUrl}
      </p>
    `
        : ""
    }

    ${
      includeSystemLog
        ? `
      <hr />
      <p style="font-size:12px; color:#888;">
        System Log: ${systemMessage}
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
