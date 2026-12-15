const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const providerTeamInviteTemplate = ({
  inviteLink,
  providerName,
  inviterName,
  accessLabel,
  expiresAt,
}) => {
  const expires = expiresAt
    ? new Date(expiresAt).toISOString().slice(0, 10)
    : "in 7 days";
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>You're invited to join ${escapeHtml(providerName)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f7f5;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7f5;padding:32px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #b9d1c2;border-radius:12px;padding:32px;">
          <tr>
            <td>
              <h1 style="margin:0 0 16px;color:#1b2a22;font-size:24px;">You're invited to join ${escapeHtml(providerName)}</h1>
              <p style="margin:0 0 12px;color:#4b5c53;font-size:15px;line-height:1.6;">
                ${escapeHtml(inviterName || "The account owner")} invited you to help manage ${escapeHtml(providerName)} on Germany Assist as <strong>${escapeHtml(accessLabel)}</strong>.
              </p>
              <p style="margin:0 0 12px;color:#4b5c53;font-size:15px;line-height:1.6;">
                Team members manage services, timelines, messages, orders and disputes. Financial access is only included when it is part of the invitation.
              </p>
              <p style="margin:24px 0;">
                <a href="${escapeHtml(inviteLink)}" style="display:inline-block;background:#1f5c3f;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:600;">
                  Accept invitation
                </a>
              </p>
              <p style="margin:0 0 8px;color:#6b7a72;font-size:13px;line-height:1.5;">
                This invitation expires on ${escapeHtml(expires)}. If the button does not work, copy this link into your browser:
              </p>
              <p style="margin:0 0 16px;word-break:break-all;font-size:13px;">
                <a href="${escapeHtml(inviteLink)}" style="color:#1f5c3f;">${escapeHtml(inviteLink)}</a>
              </p>
              <p style="margin:0;color:#8a9690;font-size:12px;">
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

export default providerTeamInviteTemplate;
