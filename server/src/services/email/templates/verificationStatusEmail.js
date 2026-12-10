import baseLayout from "./baseEmailLayout.js";
import { FRONTEND_URL } from "../../../configs/serverConfig.js";

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const STATUS_COPY = {
  approved: {
    title: "Verification approved",
    intro: "Good news — your verification has been approved.",
    label: "Approved",
    tone: "#047857",
  },
  rejected: {
    title: "Verification declined",
    intro: "We reviewed your documents and could not approve this verification.",
    label: "Declined",
    tone: "#b91c1c",
  },
  adminRequest: {
    title: "More information needed",
    intro:
      "We need a little more information before we can finish reviewing your verification.",
    label: "Changes requested",
    tone: "#b45309",
  },
};

function verificationStatusEmail({
  status,
  recipientName,
  typeLabel = "identity",
  note,
}) {
  const copy = STATUS_COPY[status] || STATUS_COPY.approved;
  const verificationUrl = `${String(FRONTEND_URL || "").replace(/\/$/, "")}/dashboard/verification`;
  const safeName = escapeHtml(recipientName || "there");
  const safeType = escapeHtml(typeLabel);
  const safeNote = note ? escapeHtml(note) : "";

  const content = `
    <p>Hello ${safeName},</p>

    <p>${copy.intro}</p>

    <table style="margin-top:15px; font-size:14px; border-collapse:collapse;">
      <tr>
        <td style="padding:4px 12px 4px 0;"><strong>Verification:</strong></td>
        <td style="padding:4px 0;">${safeType}</td>
      </tr>
      <tr>
        <td style="padding:4px 12px 4px 0;"><strong>Status:</strong></td>
        <td style="padding:4px 0; color:${copy.tone}; font-weight:600;">${copy.label}</td>
      </tr>
    </table>

    ${
      safeNote
        ? `<div style="margin-top:16px; padding:12px 14px; background:#f6f6f7; border-left:3px solid #2f2c57;">
             <p style="margin:0; font-size:13px; color:#555;"><strong>Reviewer note</strong></p>
             <p style="margin:6px 0 0; font-size:14px; color:#333;">${safeNote}</p>
           </div>`
        : ""
    }

    <p style="margin-top:24px;">
      <a href="${verificationUrl}" style="display:inline-block; padding:12px 22px; background:#2f2c57; color:#ffffff; text-decoration:none; border-radius:6px; font-size:14px;">
        Open the Verification Centre
      </a>
    </p>
    <p style="font-size:13px; color:#666;">
      Or copy this link into your browser:<br />
      <a href="${verificationUrl}" style="color:#2f2c57;">${verificationUrl}</a>
    </p>
  `;

  return baseLayout({ title: copy.title, content });
}

export default verificationStatusEmail;
