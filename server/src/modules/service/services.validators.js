import { body, param } from "express-validator";
import hashIdUtil from "../../utils/hashId.util.js";
import { SERVICE_TYPES } from "../../configs/constants.js";
import { buildTimelinesValidator } from "../timeline/timeline.validator.js";
import { buildVariantsValidator } from "../variant/variant.validator.js";

/**
 * Validation for creating a new service.
 *
 * One-time services are package based and have no session calendar. Course
 * cohorts carry their own timetable, validated by the timeline rules below.
 */
const optionalHashedId = (message) =>
  body("subcategoryId")
    .customSanitizer((value) => (value === "" ? undefined : value))
    .optional()
    .custom((value) => {
      if (!hashIdUtil.hashIdDecode(value)) throw new Error(message);
      return true;
    });

// Validation for creating a new service
export const createServiceValidator = [
  body("serviceId")
    .not()
    .exists()
    .withMessage("serviceId cannot be provided on service payloads"),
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
  body("serviceId")
    .not()
    .exists()
    .withMessage("serviceId cannot be changed on service updates"),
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
  body("type")
    .optional()
    .isIn([SERVICE_TYPES.oneTime, SERVICE_TYPES.timeline])
    .withMessage("Type must be either one time or timeline"),
  optionalHashedId("Subcategory ID is invalid"),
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
  body("variants")
    .if((value, { req }) => value !== undefined && req.body.type === undefined)
    .custom(() => {
      throw new Error("Service type is required when updating packages");
    }),
  body("timelines")
    .if((value, { req }) => value !== undefined && req.body.type === undefined)
    .custom(() => {
      throw new Error("Service type is required when updating cohorts");
    }),
  ...buildTimelinesValidator(
    (req) => req.body.type === SERVICE_TYPES.timeline,
  ),
  ...buildVariantsValidator(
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
