import baseLayout from "./baseEmailLayout.js";

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default function eventRegistrationTemplate({
  name,
  eventTitle,
  eventDate,
  startTime,
  timezone,
  eventLink,
  notes,
}) {
  const content = `
    <p>Hi ${escapeHtml(name)},</p>
    <p>You are registered for <strong>${escapeHtml(eventTitle)}</strong>.</p>
    <table cellpadding="0" cellspacing="0" style="margin:16px 0; font-size:14px;">
      <tr><td style="padding:3px 12px 3px 0; color:#6b7280;">Date</td><td><strong>${escapeHtml(eventDate)}</strong></td></tr>
      <tr><td style="padding:3px 12px 3px 0; color:#6b7280;">Time</td><td><strong>${escapeHtml(startTime)} (${escapeHtml(timezone)})</strong></td></tr>
    </table>
    <p>Join the session using your Google Meet link below:</p>
    <p style="margin:18px 0;">
      <a href="${escapeHtml(eventLink)}"
         style="display:inline-block; padding:11px 20px; background:#024CEE; color:#ffffff; text-decoration:none; border-radius:8px; font-weight:600;">
        Join the event
      </a>
    </p>
    <p style="font-size:12px; color:#6b7280; word-break:break-all;">
      ${escapeHtml(eventLink)}
    </p>
    ${notes ? `<p style="font-size:13px;"><strong>Notes:</strong> ${escapeHtml(notes)}</p>` : ""}
    <p style="font-size:13px; color:#6b7280;">
      This event is always recorded. If you cannot attend live, the recording will be available in your event library.
    </p>
  `;
  return baseLayout({
    title: "You're registered 🎉",
    content,
  });
}
