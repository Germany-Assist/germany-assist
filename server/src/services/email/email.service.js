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
    if (!SEND_EMAILS) return;
    const recipients = (Array.isArray(to) ? to : [to])
      .map((email) => String(email || "").trim())
      .filter(Boolean);
    if (recipients.length === 0) return;
    try {
      const { data, error } = await getResend().emails.send({
        from: EMAIL_FROM,
        to: recipients,
        subject: subject,
        html: html,
        ...(replyTo ? { replyTo } : {}),
      });
      infoLogger(`📧 Email sent to ${recipients.join(", ")} for ${subject}`);
      if (error) {
        infoLogger(
          `📧 Error sending email to ${recipients.join(", ")} for ${subject}`,
        );
        errorLogger(error);
      }
    } catch (err) {
      errorLogger(err);
      if (NODE_ENV !== "production") throw err;
      return;
    }
  }
}

export default new EmailService();
