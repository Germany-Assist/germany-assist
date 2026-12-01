import db from "../../database/index.js";
import emailService from "../../services/email/email.service.js";
import {
  SUPPORT_REPORT_CATEGORIES,
  SUPPORT_REPORT_RECIPIENTS,
} from "../../configs/support.config.js";
import { supportReportEmail } from "../../services/email/templates/supportReportTemplate.js";
import { AppError } from "../../utils/error.class.js";

const roleLabel = (role = "") =>
  String(role)
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const singleLine = (value = "") =>
  String(value)
    .replace(/\s+/g, " ")
    .trim();

async function loadReporter(auth) {
  const user = await db.User.findByPk(auth.id, {
    attributes: ["id", "email", "firstName", "lastName"],
  });
  if (!user) {
    throw new AppError(401, "Reporter not found", true, "Reporter not found");
  }

  let provider = null;
  if (
    String(auth.role || "").startsWith("service_provider") &&
    auth.relatedId
  ) {
    provider = await db.ServiceProvider.findByPk(auth.relatedId, {
      attributes: ["id", "name", "email"],
    });
  }

  const userName = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return {
    name: provider?.name || userName || user.email,
    email: user.email,
    role: roleLabel(auth.role),
    providerName: provider?.name || "",
  };
}

export async function submitReport(auth, payload) {
  const reporter = await loadReporter(auth);

  const category = SUPPORT_REPORT_CATEGORIES[payload.category]
    ? payload.category
    : "other";
  const categoryLabel = SUPPORT_REPORT_CATEGORIES[category];
  const subject = singleLine(payload.subject).slice(0, 150);
  const message = String(payload.message || "").trim();
  const pageUrl = singleLine(payload.pageUrl || "").slice(0, 300);

  const html = supportReportEmail({
    categoryLabel,
    subject,
    message,
    reporterName: reporter.name,
    reporterEmail: reporter.email,
    reporterRole: reporter.role,
    providerName: reporter.providerName,
    pageUrl,
    submittedAt: new Date().toISOString(),
  });

  const result = await emailService.sendEmail({
    to: SUPPORT_REPORT_RECIPIENTS,
    replyTo: reporter.email,
    subject: `[Report] ${categoryLabel} - ${subject}`,
    html,
  });

  if (result?.sent === false && !result.skipped) {
    throw new AppError(
      502,
      "Support report email delivery failed",
      true,
      `We could not deliver your report by email. Please contact the team directly at ${SUPPORT_REPORT_RECIPIENTS.join(
        " or ",
      )}.`,
    );
  }

  return { success: true };
}

export default { submitReport };
