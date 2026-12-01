import { errorLogger, infoLogger } from "../../utils/loggers.js";
import {
  EMAIL_HOST,
  EMAIL_PASS,
  EMAIL_SMTP_PORT,
  EMAIL_USER,
  EMAIL_FROM,
  SEND_EMAILS,
} from "../../configs/email.config.js";
import { NODE_ENV } from "../../configs/serverConfig.js";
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
    const recipients = (Array.isArray(to) ? to : [to])
      .map((email) => String(email || "").trim())
      .filter(Boolean);
    if (recipients.length === 0) {
      return { sent: false, skipped: true, error: { message: "No recipients" } };
    }
    try {
      const { data, error } = await getResend().emails.send({
        from: EMAIL_FROM,
        to: recipients,
        subject: subject,
        html: html,
        ...(replyTo ? { replyTo } : {}),
      });

      if (error) {
        errorLogger(
          `📧 Resend rejected email to ${recipients.join(", ")} for ${subject}: ${
            error.statusCode || error.name || "error"
          } - ${error.message || JSON.stringify(error)}`,
        );
        if (NODE_ENV !== "production") throw error;
        return { sent: false, error };
      }

      infoLogger(`📧 Email sent to ${recipients.join(", ")} for ${subject}`);
      return { sent: true, id: data?.id };
    } catch (err) {
      errorLogger(
        `📧 Failed to send email to ${recipients.join(", ")} for ${subject}: ${
          err?.message || err
        }`,
      );
      if (NODE_ENV !== "production") throw err;
      return { sent: false, error: err };
    }
  }
}

export default new EmailService();
