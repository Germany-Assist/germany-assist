import { body, param } from "express-validator";
import hashIdUtil from "../../utils/hashId.util.js";
import { SERVICE_TYPES } from "../../configs/constants.js";
import { buildTimelinesValidator } from "../timeline/timeline.validator.js";
import { buildVariantsValidator } from "../variant/variant.validator.js";

const parseJsonField = (value) => {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

/**
 * Individual session calendar for a one-time service. Entries are
 * { date: "YYYY-MM-DD", start: "HH:mm", end: "HH:mm" } and an optional static
 * meeting link is shared by every session.
 */
export const buildSessionsValidator = (condition = null) => {
  const field = (path) => {
    const chain = body(path);
    if (condition) chain.if((value, { req }) => condition(req));
    return chain;
  };

  return [
    field("sessions")
      .customSanitizer(parseJsonField)
      .custom((value) => {
        if (value === undefined || value === null || value === "") return true;
        if (!Array.isArray(value)) {
          throw new Error("Sessions must be an array");
        }
        if (value.length > 500) {
          throw new Error("A service can have at most 500 sessions");
        }
        const seenDates = new Set();
        value.forEach((session, index) => {
          const label = `Session ${index + 1}`;
          const parsedDate =
            typeof session?.date === "string"
              ? new Date(`${session.date}T00:00:00Z`)
              : null;
          if (
            typeof session?.date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(session.date) ||
            Number.isNaN(parsedDate?.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== session.date
          ) {
            throw new Error(`${label} must use a valid date (YYYY-MM-DD)`);
          }
          if (seenDates.has(session.date)) {
            throw new Error(
              `${label} repeats a date; only one session per day is allowed`,
            );
          }
          seenDates.add(session.date);
          const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;
          if (
            typeof session.start !== "string" ||
            !timePattern.test(session.start)
          ) {
            throw new Error(`${label} start time must use HH:mm`);
          }
          if (
            typeof session.end !== "string" ||
            !timePattern.test(session.end)
          ) {
            throw new Error(`${label} end time must use HH:mm`);
          }
          if (session.end <= session.start) {
            throw new Error(`${label} end time must be after the start time`);
          }
        });
        return true;
      }),
    field("meetingLink")
      .optional({ values: "falsy" })
      .isString()
      .withMessage("Meeting link must be a string")
      .isURL({ protocols: ["http", "https"], require_protocol: true })
      .withMessage("Meeting link must be a full http:// or https:// URL"),
  ];
};

export const sessionsValidator = buildSessionsValidator();

// Validation for creating a new service
export const createServiceValidator = [
  body("title")
    .isString()
    .withMessage("Title must be a string")
    .isLength({ min: 3, max: 80 })
    .withMessage("Title must be between 3 and 80 characters"),
  body("description")
    .isString()
    .withMessage("Description must be a string")
    .isLength({ min: 10, max: 5000 })
    .withMessage("Description must be between 10 and 5000 characters"),
  body("type")
    .isIn([SERVICE_TYPES.oneTime, SERVICE_TYPES.timeline])
    .withMessage("Type must be either one time or timeline"),
  body("subcategoryId")
    .notEmpty()
    .withMessage("Subcategory ID is required")
    .custom((i) => {
      const unHashed = hashIdUtil.hashIdDecode(i);
      if (!unHashed) throw new Error("Subcategory ID is invalid");
      return true;
    }),
  body("deliveryMode")
    .customSanitizer((value) => (value === "" ? undefined : value))
    .optional()
    .isIn(["online", "inPerson", "hybrid"])
    .withMessage("Delivery mode must be online, inPerson or hybrid"),
  ...buildTimelinesValidator(
    (req) => req.body.type === SERVICE_TYPES.timeline,
  ),
  ...buildVariantsValidator(
    (req) => req.body.type === SERVICE_TYPES.oneTime,
  ),
  ...buildSessionsValidator(
    (req) => req.body.type === SERVICE_TYPES.oneTime,
  ),
];

// Validation for updating a service
export const updateServiceValidator = [
  param("id")
    .notEmpty()
    .withMessage("Service ID param is required")
    .custom((i) => {
      const unHashed = hashIdUtil.hashIdDecode(i);
      if (!unHashed) throw new Error("Service ID is invalid");
      return true;
    }),
  body("title")
    .optional()
    .isString()
    .withMessage("Title must be a string")
    .isLength({ min: 3, max: 80 })
    .withMessage("Title must be between 3 and 80 characters"),
  body("description")
    .optional()
    .isString()
    .withMessage("Description must be a string")
    .isLength({ min: 10, max: 5000 })
    .withMessage("Description must be between 10 and 5000 characters"),
  body("deliveryMode")
    .customSanitizer((value) => (value === "" ? undefined : value))
    .optional()
    .isIn(["online", "inPerson", "hybrid"])
    .withMessage("Delivery mode must be online, inPerson or hybrid"),
  body("image")
    .customSanitizer((value) => (value === "" ? undefined : value))
    .optional()
    .isURL()
    .withMessage("Image must be a valid URL"),
  ...buildTimelinesValidator(
    (req) => req.body.type === SERVICE_TYPES.timeline,
  ),
  ...buildVariantsValidator(
    (req) => req.body.type === SERVICE_TYPES.oneTime,
  ),
  ...buildSessionsValidator(
    (req) => req.body.type === SERVICE_TYPES.oneTime,
  ),
];

export const createInquiryValidator = [
  body("id")
    .notEmpty()
    .withMessage("Inquiry ID is required")
    .custom((i) => {
      const unHashed = hashIdUtil.hashIdDecode(i);
      if (!unHashed) throw new Error("Service ID is invalid");
      return true;
    }),
  body("message")
    .optional()
    .isString()
    .withMessage("Description must be a string")
    .trim()
    .isLength({ min: 0, max: 5000 })
    .withMessage("Description must be between 10 and 5000 characters"),
];

export const pauseResumeServiceValidator = [
  param("id")
    .notEmpty()
    .withMessage("Service ID param is required")
    .custom((i) => {
      const unHashed = hashIdUtil.hashIdDecode(i);
      if (!unHashed) throw new Error("Service ID is invalid");
      return true;
    }),
  body("action")
    .notEmpty()
    .withMessage("Action is required")
    .isString()
    .withMessage("Action must be a string")
    .custom((a) => {
      if (!["pause", "resume"].includes(a))
        throw new Error("Action must be pause or resume");
      return true;
    }),
];

export const approveRejectServiceValidator = [
  param("id")
    .notEmpty()
    .withMessage("Service ID param is required")
    .custom((i) => {
      const unHashed = hashIdUtil.hashIdDecode(i);
      if (!unHashed) throw new Error("Service ID is invalid");
      return true;
    }),
  body("action")
    .notEmpty()
    .withMessage("Action is required")
    .isString()
    .withMessage("Action must be a string")
    .custom((a) => {
      if (!["approve", "reject"].includes(a))
        throw new Error("Action must be approve or reject");
      return true;
    }),
  body("rejection_reason")
    .optional()
    .isString()
    .withMessage("rejection reason must be a string")
    .trim()
    .isLength({ min: 0, max: 5000 })
    .withMessage("rejection reason must be between 10 and 5000 characters"),
];
