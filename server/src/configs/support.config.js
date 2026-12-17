// Operations inboxes for support reports come from SUPPORT_REPORT_EMAILS as a
// comma-separated list. There is no hardcoded staff address in source; when
// unset the list is empty and the email service skips the operations copy
// gracefully while the report is still stored in the admin dashboard.
const configuredRecipients = (process.env.SUPPORT_REPORT_EMAILS || "")
  .split(",")
  .map((email) => email.trim())
  .filter(Boolean);

export const SUPPORT_REPORT_RECIPIENTS = configuredRecipients;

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
