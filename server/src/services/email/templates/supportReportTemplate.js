import baseLayout from "./baseEmailLayout.js";
import { escapeHtml } from "../../../utils/escapeHtml.util.js";

const row = (label, valueHtml) =>
  valueHtml
    ? `<tr>
        <td style="padding:2px 12px 2px 0; color:#777;">${escapeHtml(label)}</td>
        <td style="padding:2px 0;">${valueHtml}</td>
      </tr>`
    : "";

export function supportReportEmail({
  reference,
  categoryLabel,
  subject,
  message,
  reporterName,
  reporterEmail,
  reporterRole,
  providerName,
  sourcePath,
  pageUrl,
  orderId,
  serviceId,
  context,
  submittedAt,
  adminDetailUrl,
}) {
  const location = sourcePath || pageUrl || "";
  const contextBits = [];
  if (context?.locale) contextBits.push(`Locale: ${context.locale}`);
  if (context?.theme) contextBits.push(`Theme: ${context.theme}`);
  if (context?.build) contextBits.push(`Build: ${context.build}`);

  const rows = [
    row(
      "Reference",
      reference ? `<strong>${escapeHtml(reference)}</strong>` : "",
    ),
    row("Category", `<strong>${escapeHtml(categoryLabel || "")}</strong>`),
    row("Subject", `<strong>${escapeHtml(subject || "")}</strong>`),
    row(
      "Reporter",
      `${escapeHtml(reporterName || "")}<br/>
       ${escapeHtml(reporterEmail || "")}<br/>
       <span style="color:#777;">${escapeHtml(reporterRole || "")}</span>`,
    ),
    row("Provider", providerName ? escapeHtml(providerName) : ""),
    row(
      "Where they came from",
      location ? escapeHtml(location) : "",
    ),
    row("Related order", orderId ? escapeHtml(orderId) : ""),
    row("Related service", serviceId ? escapeHtml(serviceId) : ""),
    row(
      "Context",
      contextBits.length ? escapeHtml(contextBits.join(" · ")) : "",
    ),
    row("Submitted", escapeHtml(submittedAt || "")),
  ].join("");

  const detailLink = adminDetailUrl
    ? `<p style="margin-top:18px; font-size:13px;">
         <a href="${escapeHtml(adminDetailUrl)}" style="color:#1d4ed8;">
           Open in Support reports
         </a>
       </p>`
    : "";

  const content = `
    <p>A new problem report was submitted from the dashboard.</p>

    <table cellpadding="0" cellspacing="0" style="margin:16px 0; font-size:14px;">
      ${rows}
    </table>

    <div style="border-left:3px solid #0a0a0a; padding:8px 12px; background:#fafafa; white-space:pre-wrap;">${escapeHtml(
      message || "",
    )}</div>

    ${detailLink}

    <p style="margin-top:18px; font-size:13px; color:#777;">
      Reply directly to this email to answer ${escapeHtml(reporterEmail || "")}.
    </p>
  `;

  return baseLayout({
    title: reference
      ? `New report ${reference} from the dashboard`
      : "New report from the dashboard",
    content,
  });
}

export default supportReportEmail;
