export const EMAIL_HOST = process.env.EMAIL_HOST;
export const EMAIL_USER = process.env.EMAIL_USER;
export const EMAIL_PASS = process.env.EMAIL_PASS;
export const EMAIL_SMTP_PORT = process.env.EMAIL_SMTP_PORT;
export const EMAIL_FROM =
  process.env.EMAIL_FROM || "Germany Assist <no-reply@germany-assist.com>";
export const EMAIL_ALLOWLIST = process.env.EMAIL_ALLOWLIST || "";
export const SEND_EMAILS = process.env.SEND_EMAILS === "true";
