import { escapeHtml } from "../../../utils/escapeHtml.util.js";

const verificationEmailTemplate = (verificationLink, token) => {
  const safeLink = escapeHtml(verificationLink);
  const safeToken = escapeHtml(token);
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Verify Your Email</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      background-color: #f4f4f4;
      margin: 0;
      padding: 0;
    }
    .container {
      max-width: 600px;
      margin: 50px auto;
      background-color: #ffffff;
      padding: 30px;
      border-radius: 10px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    h1 {
      color: #2f2c57;
    }
    p {
      font-size: 16px;
      line-height: 1.5;
      color: #333333;
    }
    .button {
      display: inline-block;
      margin-top: 20px;
      padding: 12px 25px;
      font-size: 16px;
      color: #ffffff;
      background-color: #2f2c57;
      text-decoration: none;
      border-radius: 5px;
    }
    .footer {
      margin-top: 30px;
      font-size: 12px;
      color: #999999;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>Verify Your Email</h1>
    <p>Thanks for registering! Please click the button below to verify your email address:</p>
    <p style="font-size:0.7rem;color:#9CA3AF;margin-bottom:2px;">use code <b style="color:var(--blue);">${safeToken}</b></p>
    <a href="${safeLink}" class="button">Verify Email</a>
    <p>If the button doesn’t work, copy and paste this link into your browser:</p>
    <p><a href="${safeLink}">${safeLink}</a></p>
    <div class="footer">
      <p>If you didn’t create an account, you can safely ignore this email.</p>
    </div>
  </div>
</body>
</html>
`;
};

export default verificationEmailTemplate;
