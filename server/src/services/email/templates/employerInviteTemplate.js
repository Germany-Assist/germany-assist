const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/**
 * Invite-only employer signup email (ADR 0015). Sent when an admin invites a
 * new employer (employer_root) or an employer_root invites a team member
 * (employer_rep). The raw token is embedded once in the join link; only its
 * SHA-256 hash is stored.
 */
const employerInviteTemplate = ({
  inviteLink,
  companyName,
  inviterName,
  roleLabel,
  expiresAt,
  personalisedMessage = null,
}) => {
  const expires = expiresAt
    ? new Date(expiresAt).toISOString().slice(0, 10)
    : "in 7 days";
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>You're invited to hire on Germany Assist</title>
</head>
<body style="margin:0;padding:0;background:#f4f7f5;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7f5;padding:32px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #b9d1c2;border-radius:12px;padding:32px;">
          <tr>
            <td>
              <h1 style="margin:0 0 16px;color:#1b2a22;font-size:24px;">You're invited to hire on Germany Assist</h1>
              <p style="margin:0 0 12px;color:#4b5c53;font-size:15px;line-height:1.6;">
                ${escapeHtml(inviterName || "The Germany Assist team")} invited you to join <strong>${escapeHtml(companyName)}</strong> on Germany Assist as <strong>${escapeHtml(roleLabel)}</strong>.
              </p>
              ${
                personalisedMessage
                  ? `<p style="margin:0 0 12px;color:#4b5c53;font-size:15px;line-height:1.6;border-left:3px solid #b9d1c2;padding-left:12px;">${escapeHtml(personalisedMessage)}</p>`
                  : ""
              }
              <p style="margin:0 0 12px;color:#4b5c53;font-size:15px;line-height:1.6;">
                Employer accounts are invitation-only. Once you accept, you can post jobs, search candidates who have opted in to be visible, and manage introductions — all communication stays on the platform.
              </p>
              <p style="margin:24px 0;">
                <a href="${escapeHtml(inviteLink)}" style="display:inline-block;background:#14532d;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:15px;font-weight:bold;">Accept your invitation</a>
              </p>
              <p style="margin:0 0 12px;color:#4b5c53;font-size:13px;line-height:1.6;">
                This invitation expires on ${escapeHtml(expires)}. If the button does not work, copy this link into your browser:<br>
                <a href="${escapeHtml(inviteLink)}" style="color:#155a36;word-break:break-all;">${escapeHtml(inviteLink)}</a>
              </p>
              <p style="margin:16px 0 0;color:#8ca792;font-size:12px;line-height:1.6;">
                If you were not expecting this invitation, you can ignore this email.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
};

export default employerInviteTemplate;
