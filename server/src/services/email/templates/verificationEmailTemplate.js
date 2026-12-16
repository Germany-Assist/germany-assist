import { escapeHtml } from "../../../utils/escapeHtml.util.js";

const verificationEmailTemplate = (verificationLink, token) => {
  const safeLink = escapeHtml(verificationLink);
  const safeToken = escapeHtml(token);
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify your email</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f7f5;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f7f5;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #e5e7eb;border-radius:8px;">
          <tr>
            <td style="padding:32px 28px;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
              <h1 style="margin:0 0 20px;font-size:24px;line-height:1.3;color:#166534;">Verify your email</h1>
              <p style="margin:0 0 12px;font-size:16px;line-height:1.5;color:#1f2937;">Thanks for signing up for Germany Assist. Click the button below to verify your email address.</p>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
                <tr>
                  <td align="center" bgcolor="#166534" style="border-radius:6px;">
                    <a href="${safeLink}" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;line-height:1.2;color:#ffffff;background-color:#166534;border-radius:6px;text-decoration:none;">Verify email</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 4px;font-size:16px;line-height:1.5;color:#1f2937;">Or paste this code:</p>
              <p style="margin:0 0 20px;font-size:16px;line-height:1.5;color:#166534;"><strong style="font-family:'Courier New',Courier,monospace;font-size:16px;letter-spacing:1px;word-break:break-all;">${safeToken}</strong></p>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#374151;">This verification link and code expire in 24 hours.</p>
              <p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:#374151;">If the button doesn’t work, copy and paste this link into your browser:</p>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.5;word-break:break-all;"><a href="${safeLink}" style="color:#166534;text-decoration:underline;">${safeLink}</a></p>
              <p style="margin:0;font-size:12px;line-height:1.5;color:#6b7280;">If you didn’t create an account, you can safely ignore this email.</p>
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

export default verificationEmailTemplate;
