import baseLayout from "./baseEmailLayout.js";

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export function supportReportEmail({
  categoryLabel,
  subject,
  message,
  reporterName,
  reporterEmail,
  reporterRole,
  providerName,
  pageUrl,
  submittedAt,
}) {
  const providerRow = providerName
    ? `<strong>Service provider:</strong> ${escapeHtml(providerName)}<br/>`
    : "";

  const content = `
    <p>A new problem report was submitted from the dashboard.</p>

    <table cellpadding="0" cellspacing="0" style="margin:16px 0; font-size:14px;">
      <tr>
        <td style="padding:2px 12px 2px 0; color:#777;">Category</td>
        <td style="padding:2px 0;"><strong>${escapeHtml(categoryLabel)}</strong></td>
      </tr>
      <tr>
        <td style="padding:2px 12px 2px 0; color:#777;">Subject</td>
        <td style="padding:2px 0;"><strong>${escapeHtml(subject)}</strong></td>
      </tr>
      <tr>
        <td style="padding:2px 12px 2px 0; color:#777;">Reporter</td>
        <td style="padding:2px 0;">
          ${escapeHtml(reporterName)}<br/>
          ${escapeHtml(reporterEmail)}<br/>
          <span style="color:#777;">${escapeHtml(reporterRole)}</span>
        </td>
      </tr>
      ${
        providerRow
          ? `<tr>
        <td style="padding:2px 12px 2px 0; color:#777;">Provider</td>
        <td style="padding:2px 0;">${escapeHtml(providerName)}</td>
      </tr>`
          : ""
      }
      ${
        pageUrl
          ? `<tr>
        <td style="padding:2px 12px 2px 0; color:#777;">Page</td>
        <td style="padding:2px 0;">${escapeHtml(pageUrl)}</td>
      </tr>`
          : ""
      }
      <tr>
        <td style="padding:2px 12px 2px 0; color:#777;">Submitted</td>
        <td style="padding:2px 0;">${escapeHtml(submittedAt)}</td>
      </tr>
    </table>

    <div style="border-left:3px solid #0a0a0a; padding:8px 12px; background:#fafafa; white-space:pre-wrap;">${escapeHtml(
      message,
    )}</div>

    <p style="margin-top:18px; font-size:13px; color:#777;">
      Reply directly to this email to answer ${escapeHtml(reporterEmail)}.
    </p>
  `;

  return baseLayout({
    title: "New report from the dashboard",
    content,
  });
}

export default supportReportEmail;
