import { errorLogger, infoLogger } from "../../utils/loggers.js";
import {
  EMAIL_HOST,
  EMAIL_PASS,
  EMAIL_SMTP_PORT,
  EMAIL_USER,
  EMAIL_FROM,
  EMAIL_ALLOWLIST,
  SEND_EMAILS,
} from "../../configs/email.config.js";
import { filterAllowlistedRecipients } from "./emailAllowlist.js";
import { Resend } from "resend";

let resend = null;
function getResend() {
  if (!resend) resend = new Resend(process.env.RESEND_API_KEY);
  return resend;
}
class EmailService {
  constructor() {}
  async sendEmail({ to, subject, html, text, replyTo }) {
    if (!SEND_EMAILS) return { sent: false, skipped: true };
    const allRecipients = (Array.isArray(to) ? to : [to])
      .map((email) => String(email || "").trim())
      .filter(Boolean);
    if (allRecipients.length === 0) {
      return { sent: false, skipped: true, error: { message: "No recipients" } };
    }
    const safeSubject = String(subject ?? "")
      .replace(/[\r\n]+/g, " ")
      .trim();
    const recipients = filterAllowlistedRecipients(
      allRecipients,
      EMAIL_ALLOWLIST,
    );
    if (recipients.length === 0) {
      infoLogger(
        `📧 Email skipped: recipient not in EMAIL_ALLOWLIST for ${safeSubject}`,
      );
      return { sent: false, skipped: true, reason: "not-allowlisted" };
    }
    try {
      const { data, error } = await getResend().emails.send({
        from: EMAIL_FROM,
        to: recipients,
        subject: safeSubject,
        html: html,
        ...(replyTo ? { replyTo } : {}),
      });

      if (error) {
        errorLogger(
          `📧 Resend rejected email to ${recipients.join(", ")} for ${safeSubject}: ${
            error.statusCode || error.name || "error"
          } - ${error.message || JSON.stringify(error)}`,
        );
        return { sent: false, error };
      }

      infoLogger(`📧 Email sent to ${recipients.join(", ")} for ${safeSubject}`);
      return { sent: true, id: data?.id };
    } catch (err) {
      errorLogger(
        `📧 Failed to send email to ${recipients.join(", ")} for ${safeSubject}: ${
          err?.message || err
        }`,
      );
      return { sent: false, error: err };
    }
  }
}

export default new EmailService();
