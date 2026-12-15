import baseLayout from "./baseEmailLayout.js";

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default function eventRecordingTemplate({
  name,
  eventTitle,
  eventDate,
  recordingUrl,
  eventPageUrl,
}) {
  const content = `
    <p>Hi ${escapeHtml(name)},</p>
    <p>The recording for <strong>${escapeHtml(eventTitle)}</strong> (${escapeHtml(eventDate)}) is now available.</p>
    <p style="margin:18px 0;">
      <a href="${escapeHtml(recordingUrl)}"
         style="display:inline-block; padding:11px 20px; background:#024CEE; color:#ffffff; text-decoration:none; border-radius:8px; font-weight:600;">
        Watch the recording
      </a>
    </p>
    ${
      eventPageUrl
        ? `<p style="font-size:13px; color:#6b7280;">Event page: <a href="${escapeHtml(eventPageUrl)}">${escapeHtml(eventPageUrl)}</a></p>`
        : ""
    }
  `;
  return baseLayout({
    title: "Recording available",
    content,
  });
}
