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
 * Reminder email sent to the event creator when a recorded event has ended
 * but no recording URL has been published yet (ADR-ENG-EVENTS-RECORDING-01 D1).
 */
export default function eventRecordingReminderTemplate({
  creatorName,
  eventTitle,
  eventDate,
  eventPageUrl,
  dashboardUrl,
  reminderNumber,
  isFinalReminder,
}) {
  const urgencyNote = isFinalReminder
    ? `<p style="color:#8A4E0E; font-weight:600;">This is your final reminder. If the recording is not added within 7 days, our admin team will be notified.</p>`
    : "";

  const content = `
    <p>Hi ${escapeHtml(creatorName)},</p>
    <p>Your event <strong>${escapeHtml(eventTitle)}</strong> (${escapeHtml(eventDate)}) has ended, and it was marked as recorded — but no recording link has been added yet.</p>
    <p>Attendees who registered are expecting to watch the session. Please add the recording URL from your event dashboard so they can access it.</p>
    ${urgencyNote}
    <p style="margin:18px 0;">
      <a href="${escapeHtml(dashboardUrl)}"
         style="display:inline-block; padding:11px 20px; background:#14532D; color:#ffffff; text-decoration:none; border-radius:8px; font-weight:600;">
        Add recording now
      </a>
    </p>
    <p style="font-size:13px; color:#6b7280;">
      Tip: make sure the recording link's sharing permissions allow anyone with the link to view it (e.g. Zoom cloud recording, Google Drive "anyone with the link").
    </p>
    ${
      eventPageUrl
        ? `<p style="font-size:13px; color:#6b7280;">Event page: <a href="${escapeHtml(eventPageUrl)}">${escapeHtml(eventPageUrl)}</a></p>`
        : ""
    }
  `;
  return baseLayout({
    title: isFinalReminder
      ? "Final reminder: add your event recording"
      : "Reminder: add your event recording",
    content,
  });
}
