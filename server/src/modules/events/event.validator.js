import { body } from "express-validator";

/**
 * The provider and admin event forms submit every input, including untouched
 * optional ones, as empty strings. Without this normalisation an empty
 * recording URL or thumbnail reached `isURL()` and failed with
 * express-validator's default "Invalid value" message.
 */
const emptyToUndefined = (value) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalField = (field) => body(field).customSanitizer(emptyToUndefined);

const titleValidator = () =>
  body("title")
    .trim()
    .isLength({ min: 3, max: 80 })
    .withMessage("Event title must be between 3 and 80 characters");

const descriptionValidator = () =>
  body("description")
    .trim()
    .isLength({ min: 100, max: 2000 })
    .withMessage("Event description must be between 100 and 2000 characters");

const dateValidator = (field, label) =>
  body(field)
    .isISO8601({ strict: true })
    .withMessage(`${label} must be a valid date (YYYY-MM-DD)`);

const startTimeValidator = () =>
  body("startTime")
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage("Start time must be a valid 24-hour time (HH:MM)");

const capacityValidator = () =>
  body("capacity")
    .isInt({ min: 1, max: 1000 })
    .withMessage("Capacity must be a whole number between 1 and 1000");

const urlValidator = (field, message, { optional = false } = {}) => {
  const chain = optional ? optionalField(field) : body(field);
  return (optional ? chain.optional({ nullable: true }) : chain)
    .isURL()
    .withMessage(message);
};

const textValidator = (
  field,
  { optional = false, typeMessage, max, maxMessage } = {},
) => {
  const chain = optional ? optionalField(field) : body(field);
  let next = (optional ? chain.optional({ nullable: true }) : chain)
    .isString()
    .withMessage(typeMessage);
  if (max) next = next.isLength({ max }).withMessage(maxMessage);
  return next;
};

const eventLinkValidator = () =>
  body("eventLink")
    .customSanitizer(emptyToUndefined)
    .notEmpty()
    .withMessage("Join link is required")
    .bail()
    .isURL()
    .withMessage(
      "Join link must be a valid URL starting with http:// or https://",
    );

const isRecordedValidator = () =>
  body("isRecorded")
    .optional()
    .isBoolean()
    .withMessage("Recording preference must be true or false")
    .toBoolean();

const timezoneValidator = (optional) =>
  textValidator("timezone", {
    optional,
    typeMessage: "Timezone must be a text value",
    max: 64,
    maxMessage: "Timezone cannot be longer than 64 characters",
  });

const notesValidator = (optional) =>
  textValidator("notes", {
    optional,
    typeMessage: "Notes must be text",
    max: 500,
    maxMessage: "Notes cannot be longer than 500 characters",
  });

export const createEventValidator = [
  titleValidator(),
  descriptionValidator(),
  dateValidator("eventDate", "Event date"),
  startTimeValidator(),
  dateValidator("registrationDeadline", "Registration deadline"),
  eventLinkValidator(),
  capacityValidator(),
  timezoneValidator(true),
  notesValidator(true),
  urlValidator("thumbnail", "Thumbnail must be a valid URL", {
    optional: true,
  }),
  isRecordedValidator(),
  urlValidator("recordingUrl", "Recording link must be a valid URL", {
    optional: true,
  }),
];

export const updateEventValidator = [
  body("title")
    .optional()
    .trim()
    .isLength({ min: 3, max: 80 })
    .withMessage("Event title must be between 3 and 80 characters"),
  body("description")
    .optional()
    .trim()
    .isLength({ min: 100, max: 2000 })
    .withMessage("Event description must be between 100 and 2000 characters"),
  body("eventDate")
    .optional()
    .isISO8601({ strict: true })
    .withMessage("Event date must be a valid date (YYYY-MM-DD)"),
  body("startTime")
    .optional()
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage("Start time must be a valid 24-hour time (HH:MM)"),
  body("registrationDeadline")
    .optional()
    .isISO8601({ strict: true })
    .withMessage("Registration deadline must be a valid date (YYYY-MM-DD)"),
  body("eventLink")
    .optional()
    .notEmpty()
    .withMessage("Join link cannot be empty")
    .bail()
    .isURL()
    .withMessage(
      "Join link must be a valid URL starting with http:// or https://",
    ),
  body("capacity")
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage("Capacity must be a whole number between 1 and 1000"),
  timezoneValidator(true),
  notesValidator(true),
  urlValidator("thumbnail", "Thumbnail must be a valid URL", {
    optional: true,
  }),
  isRecordedValidator(),
  urlValidator("recordingUrl", "Recording link must be a valid URL", {
    optional: true,
  }),
];

export const eventStatusValidator = [
  body("action")
    .isIn(["cancel", "archive", "complete", "activate"])
    .withMessage("Action must be cancel, archive, complete or activate"),
];
