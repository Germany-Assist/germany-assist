const DEFAULT_REPORT_RECIPIENTS = [
  "amer@germany-assist.de",
  "amr@germany-assist.de",
];

const configuredRecipients = (process.env.SUPPORT_REPORT_EMAILS || "")
  .split(",")
  .map((email) => email.trim())
  .filter(Boolean);

export const SUPPORT_REPORT_RECIPIENTS =
  configuredRecipients.length > 0
    ? configuredRecipients
    : DEFAULT_REPORT_RECIPIENTS;

export const SUPPORT_CONTACT_EMAIL =
  (process.env.SUPPORT_CONTACT_EMAIL || "").trim() ||
  "support@germany-assist.com";

export const SUPPORT_REPORT_CATEGORIES = {
  account: "Account or login",
  payment: "Payment or payout",
  order: "Order or service",
  technical: "Technical problem",
  abuse: "Abuse or safety",
  other: "Something else",
};

export default {
  contactEmail: SUPPORT_CONTACT_EMAIL,
  recipients: SUPPORT_REPORT_RECIPIENTS,
  categories: SUPPORT_REPORT_CATEGORIES,
};
