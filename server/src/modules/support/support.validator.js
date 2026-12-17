import { body } from "express-validator";
import { SUPPORT_REPORT_CATEGORIES } from "../../configs/support.config.js";

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;
const CONTROL_CHARS_MULTILINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const LOCALES = ["en", "de", "ar"];
const THEMES = ["light", "dark"];
const STATUSES = ["received", "in_review", "resolved"];
const MAX_INTERNAL_PATH = 300;
const MAX_SHORT_ID = 64;
const MAX_BUILD = 64;
const MAX_NOTE = 5000;

const isPlainObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isStringValue = (value) => typeof value === "string";

const trimmed = (value) => (typeof value === "string" ? value.trim() : value);

const isValidInternalPath = (value) => {
  if (value === null) return true;
  if (typeof value !== "string") return false;
  const candidate = value.trim();
  if (!candidate) return true;
  if (candidate.length > MAX_INTERNAL_PATH) return false;
  if (CONTROL_CHARS.test(candidate)) return false;
  if (candidate.includes("\\")) return false;
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return false;
  return true;
};

const isValidShortId = (value) => {
  if (value === null) return true;
  if (typeof value !== "string") return false;
  const candidate = value.trim();
  if (candidate.length > MAX_SHORT_ID) return false;
  if (CONTROL_CHARS.test(candidate)) return false;
  return true;
};

const isValidBuild = (value) => {
  if (value === null || value === undefined) return true;
  if (typeof value !== "string") return false;
  const candidate = value.trim();
  if (candidate.length > MAX_BUILD) return false;
  if (CONTROL_CHARS.test(candidate)) return false;
  return true;
};

const isValidLocale = (value) =>
  value === null ||
  value === undefined ||
  (typeof value === "string" &&
    (value.trim() === "" || LOCALES.includes(value.trim())));

const isValidTheme = (value) =>
  value === null ||
  value === undefined ||
  (typeof value === "string" &&
    (value.trim() === "" || THEMES.includes(value.trim())));

const isValidContextObject = (value) => {
  if (value === null) return true;
  if (!isPlainObject(value)) return false;
  const allowed = new Set(["locale", "theme", "build"]);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) return false;
    const field = value[key];
    if (field !== null && field !== undefined && typeof field !== "string") {
      return false;
    }
  }
  if (
    Object.prototype.hasOwnProperty.call(value, "locale") &&
    !isValidLocale(value.locale)
  ) {
    return false;
  }
  if (
    Object.prototype.hasOwnProperty.call(value, "theme") &&
    !isValidTheme(value.theme)
  ) {
    return false;
  }
  if (
    Object.prototype.hasOwnProperty.call(value, "build") &&
    !isValidBuild(value.build)
  ) {
    return false;
  }
  return true;
};

export const createReportValidator = [
  body("category")
    .custom((value) => {
      if (typeof value !== "string" || CONTROL_CHARS.test(value)) return false;
      return Boolean(SUPPORT_REPORT_CATEGORIES[value.trim()]);
    })
    .withMessage("Invalid report category"),

  body("subject")
    .custom(
      (value) =>
        typeof value === "string" &&
        !CONTROL_CHARS.test(value) &&
        value.trim().length >= 3 &&
        value.trim().length <= 150,
    )
    .withMessage("Subject must be between 3 and 150 characters"),

  body("message")
    .custom(
      (value) =>
        typeof value === "string" &&
        !CONTROL_CHARS_MULTILINE.test(value) &&
        value.trim().length >= 10 &&
        value.trim().length <= 5000,
    )
    .withMessage("Details must be between 10 and 5000 characters"),

  body("sourcePath")
    .optional({ nullable: true })
    .custom(isValidInternalPath)
    .withMessage("Source path must be an internal path"),

  body("pageUrl")
    .optional({ nullable: true })
    .custom(isValidInternalPath)
    .withMessage("Page URL must be an internal path"),

  body("orderId")
    .optional({ nullable: true })
    .custom(isValidShortId)
    .withMessage("Order reference is invalid"),

  body("serviceId")
    .optional({ nullable: true })
    .custom(isValidShortId)
    .withMessage("Service reference is invalid"),

  body("locale")
    .optional({ nullable: true })
    .custom(isValidLocale)
    .withMessage("Invalid locale"),

  body("theme")
    .optional({ nullable: true })
    .custom(isValidTheme)
    .withMessage("Invalid theme"),

  body("build")
    .optional({ nullable: true })
    .custom(isValidBuild)
    .withMessage("Invalid build identifier"),

  body("clientContext")
    .optional({ nullable: true })
    .custom(isValidContextObject)
    .withMessage("Invalid client context"),
];

export const updateReportValidator = [
  body("status")
    .optional({ nullable: true })
    .custom(
      (value) =>
        value === null ||
        (typeof value === "string" &&
          !CONTROL_CHARS.test(value) &&
          STATUSES.includes(value.trim())),
    )
    .withMessage("Invalid report status"),

  body("internalNote")
    .optional({ nullable: true })
    .custom(
      (value) =>
        value === null ||
        value === undefined ||
        (typeof value === "string" &&
          !CONTROL_CHARS_MULTILINE.test(value) &&
          value.trim().length <= MAX_NOTE),
    )
    .withMessage("Internal note must be 5000 characters or fewer"),
];

export default { createReportValidator, updateReportValidator };
