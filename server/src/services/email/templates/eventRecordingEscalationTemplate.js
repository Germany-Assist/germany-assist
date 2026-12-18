import baseLayout from "./baseEmailLayout.js";

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Escalation email sent to admins when an event recording remains missing
 * after all creator reminders have been sent (ADR-ENG-EVENTS-RECORDING-01 D2).
 */
export default function eventRecordingEscalationTemplate({
  eventTitle,
  eventDate,
  creatorName,
  daysOverdue,
  adminEventUrl,
}) {
  const content = `
    <p>Hi admin,</p>
    <p>A recorded event is still missing its recording after multiple reminders:</p>
    <table style="width:100%; border-collapse:collapse; margin:16px 0; font-size:14px;">
      <tr>
        <td style="padding:8px 0; color:#6b7280; width:140px;">Event</td>
        <td style="padding:8px 0; font-weight:600;">${escapeHtml(eventTitle)}</td>
      </tr>
      <tr>
        <td style="padding:8px 0; color:#6b7280;">Date</td>
        <td style="padding:8px 0;">${escapeHtml(eventDate)}</td>
      </tr>
      <tr>
        <td style="padding:8px 0; color:#6b7280;">Creator</td>
        <td style="padding:8px 0;">${escapeHtml(creatorName)}</td>
      </tr>
      <tr>
        <td style="padding:8px 0; color:#6b7280;">Days overdue</td>
        <td style="padding:8px 0; color:#8A4E0E; font-weight:600;">${escapeHtml(daysOverdue)}</td>
      </tr>
    </table>
    <p>The creator has been reminded twice. Please follow up directly or add the recording on their behalf.</p>
    <p style="margin:18px 0;">
      <a href="${escapeHtml(adminEventUrl)}"
         style="display:inline-block; padding:11px 20px; background:#14532D; color:#ffffff; text-decoration:none; border-radius:8px; font-weight:600;">
        Review event in admin dashboard
      </a>
    </p>
  `;
  return baseLayout({
    title: "Recording missing: escalation",
    content,
  });
}
