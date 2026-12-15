import baseLayout from "./baseEmailLayout.js";

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function scheduleRow(label, value) {
  return `<tr><td style="padding:3px 12px 3px 0; color:#6b7280;">${label}</td><td><strong>${escapeHtml(value)}</strong></td></tr>`;
}

export default function eventRegistrationTemplate({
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
    <p>You are registered for <strong>${escapeHtml(eventTitle)}</strong>.</p>
    <table cellpadding="0" cellspacing="0" style="margin:16px 0; font-size:14px;">
      ${scheduleRow("Date", eventDate)}
      ${scheduleRow("Time", `${timeLabel} (${timezone})`)}
    </table>
    <p>Use your session join link below when the event starts:</p>
    <p style="margin:18px 0;">
      <a href="${escapeHtml(eventLink)}"
         style="display:inline-block; padding:11px 20px; background:#024CEE; color:#ffffff; text-decoration:none; border-radius:8px; font-weight:600;">
        Join the session
      </a>
    </p>
    <p style="font-size:12px; color:#6b7280; word-break:break-all;">
      ${escapeHtml(eventLink)}
    </p>
    ${
      calendarUrl
        ? `<p style="margin:16px 0;"><a href="${escapeHtml(calendarUrl)}" style="color:#024CEE;">Add this session to your calendar (.ics)</a></p>`
        : ""
    }
    ${notes ? `<p style="font-size:13px;"><strong>Notes:</strong> ${escapeHtml(notes)}</p>` : ""}
    ${
      eventPageUrl
        ? `<p style="font-size:13px; color:#6b7280;">Event details: <a href="${escapeHtml(eventPageUrl)}">${escapeHtml(eventPageUrl)}</a></p>`
        : ""
    }
    <p style="font-size:13px; color:#6b7280;">
      After the session, the recording will be available on the event page if it is published.
    </p>
  `;
  return baseLayout({
    title: "You're registered 🎉",
    content,
  });
}
