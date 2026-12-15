import baseLayout from "./baseEmailLayout.js";

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default function eventCancellationTemplate({
  name,
  eventTitle,
  eventDate,
  startTime,
  endTime,
  timezone,
  eventPageUrl,
}) {
  const timeLabel = endTime ? `${startTime}–${endTime}` : startTime;
  const content = `
    <p>Hi ${escapeHtml(name)},</p>
    <p><strong>${escapeHtml(eventTitle)}</strong> has been cancelled.</p>
    <p style="font-size:13px; color:#6b7280;">
      Scheduled for ${escapeHtml(eventDate)} at ${escapeHtml(timeLabel)} (${escapeHtml(timezone)}).
      No action is needed from you.
    </p>
    ${
      eventPageUrl
        ? `<p style="font-size:13px; color:#6b7280;">See event updates at <a href="${escapeHtml(eventPageUrl)}">${escapeHtml(eventPageUrl)}</a>.</p>`
        : ""
    }
  `;
  return baseLayout({
    title: "Event cancelled",
    content,
  });
}
