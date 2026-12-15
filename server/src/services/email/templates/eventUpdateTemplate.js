import baseLayout from "./baseEmailLayout.js";

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default function eventUpdateTemplate({
  name,
  eventTitle,
  eventDate,
  startTime,
  endTime,
  timezone,
  eventLink,
  notes,
  eventPageUrl,
  calendarUrl,
}) {
  const timeLabel = endTime ? `${startTime}–${endTime}` : startTime;
  const content = `
    <p>Hi ${escapeHtml(name)},</p>
    <p>The details for <strong>${escapeHtml(eventTitle)}</strong> have been updated.</p>
    <table cellpadding="0" cellspacing="0" style="margin:16px 0; font-size:14px;">
      <tr><td style="padding:3px 12px 3px 0; color:#6b7280;">Date</td><td><strong>${escapeHtml(eventDate)}</strong></td></tr>
      <tr><td style="padding:3px 12px 3px 0; color:#6b7280;">Time</td><td><strong>${escapeHtml(timeLabel)} (${escapeHtml(timezone)})</strong></td></tr>
    </table>
    <p>Use your session join link below when the event starts:</p>
    <p style="margin:18px 0;">
      <a href="${escapeHtml(eventLink)}"
         style="display:inline-block; padding:11px 20px; background:#024CEE; color:#ffffff; text-decoration:none; border-radius:8px; font-weight:600;">
        Join the session
      </a>
    </p>
    ${notes ? `<p style="font-size:13px;"><strong>Notes:</strong> ${escapeHtml(notes)}</p>` : ""}
    ${
      calendarUrl
        ? `<p style="margin:16px 0;"><a href="${escapeHtml(calendarUrl)}" style="color:#024CEE;">Update your calendar (.ics)</a></p>`
        : ""
    }
    ${
      eventPageUrl
        ? `<p style="font-size:13px; color:#6b7280;">Event details: <a href="${escapeHtml(eventPageUrl)}">${escapeHtml(eventPageUrl)}</a></p>`
        : ""
    }
  `;
  return baseLayout({
    title: "Event details updated",
    content,
  });
}
