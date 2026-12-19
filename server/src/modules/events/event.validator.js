import { body, query } from "express-validator";
import {
  defaultEndTime,
  isValidTimeRange,
  isValidTimeZone,
} from "./eventTime.util.js";
import { MAX_EVENT_ATTENDEES } from "./event.constants.js";

const END_TIME_RANGE_MESSAGE =
  "End time must be after the start time and cannot cross midnight";

/**
 * The provider and admin event forms submit every input, including untouched
 * optional ones, as empty strings. Without this normalisation an empty
 * recording URL or thumbnail reached `isURL()` and failed with
 * express-validator's default "Invalid value" message.
 */
const emptyToUndefined = (value) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

// Optional inputs are clearable: an empty string must reach the service as
// null so clearing a thumbnail, notes or recording URL removes the stored value.
const emptyToNull = (value) =>
  typeof value === "string" && value.trim() === "" ? null : value;

const optionalField = (field) => body(field).customSanitizer(emptyToNull);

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

const endTimeValidator = () =>
  body("endTime")
    .custom((value) => {
      if (value === undefined || value === null || value === "") return true;
      return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value));
    })
    .withMessage("End time must be a valid 24-hour time (HH:MM)")
    .bail()
    .custom((value, { req }) => {
      const startTime = req.body?.startTime;
      if (!startTime) return true;
      // An omitted end time derives start + 60 minutes; it still has to stay
      // inside the same day, so 23:59 cannot silently become a zero-length or
      // next-day session.
      const endTime = value || defaultEndTime(startTime);
      return isValidTimeRange(startTime, endTime);
    })
    .withMessage(END_TIME_RANGE_MESSAGE);

const capacityValidator = (optional = false) => {
  const chain = body("capacity");
  return (optional ? chain.optional() : chain)
    .isInt({ min: 1, max: MAX_EVENT_ATTENDEES })
    .withMessage(
      `Capacity must be a whole number between 1 and ${MAX_EVENT_ATTENDEES}`,
    );
};

const urlValidator = (field, message, { optional = false } = {}) => {
  const chain = optional ? optionalField(field) : body(field);
  return (optional ? chain.optional({ nullable: true }) : chain)
    .isURL()
    .withMessage(message);
};

// ADR-ENG-EVENTS-RECORDING-01 D3: recording links are external HTTPS URLs
// only. A generic isURL() also accepts http://, ftp:// and bare domains, so
// the recording URL gets its own strict check: the value must parse as a URL,
// use the https: scheme and carry a fully-qualified hostname.
const isHttpsUrl = (value) => {
  try {
    const url = new URL(String(value));
    return (
      url.protocol === "https:" &&
      Boolean(url.hostname) &&
      url.hostname.includes(".")
    );
  } catch {
    return false;
  }
};

const httpsUrlValidator = (field, message, { optional = false } = {}) => {
  const chain = optional ? optionalField(field) : body(field);
  return (optional ? chain.optional({ nullable: true }) : chain)
    .custom(
      (value) => value === undefined || value === null || isHttpsUrl(value),
    )
    .withMessage(message);
};

const RECORDING_URL_MESSAGE =
  "Recording link must be a valid HTTPS URL starting with https://";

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

const timezoneValidator = (optional) => {
  const chain = optional ? optionalField("timezone") : body("timezone");
  return (optional ? chain.optional({ nullable: true }) : chain)
    .isString()
    .withMessage("Timezone must be a text value")
    .bail()
    .isLength({ max: 64 })
    .withMessage("Timezone cannot be longer than 64 characters")
    .bail()
    .custom((value) =>
      value === undefined || value === null || isValidTimeZone(value),
    )
    .withMessage(
      "Timezone must be a valid IANA timezone (for example Europe/Berlin)",
    );
};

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
  endTimeValidator(),
  dateValidator("registrationDeadline", "Registration deadline"),
  eventLinkValidator(),
  capacityValidator(),
  timezoneValidator(true),
  notesValidator(true),
  urlValidator("thumbnail", "Thumbnail must be a valid URL", {
    optional: true,
  }),
  isRecordedValidator(),
  httpsUrlValidator("recordingUrl", RECORDING_URL_MESSAGE, {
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
  endTimeValidator(),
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
  capacityValidator(true),
  timezoneValidator(true),
  notesValidator(true),
  urlValidator("thumbnail", "Thumbnail must be a valid URL", {
    optional: true,
  }),
  isRecordedValidator(),
  httpsUrlValidator("recordingUrl", RECORDING_URL_MESSAGE, {
    optional: true,
  }),
];

export const eventStatusValidator = [
  body("action")
    .isIn(["cancel", "archive", "complete", "activate"])
    .withMessage("Action must be cancel, archive, complete or activate"),
];

export const listEventsQueryValidator = [
  query("when")
    .optional()
    .isIn(["upcoming", "past"])
    .withMessage("when must be upcoming or past"),
  query("host")
    .optional()
    .isIn(["platform", "provider"])
    .withMessage("host must be platform or provider"),
  query("needsAttention")
    .optional()
    .isIn(["true", "false"])
    .withMessage("needsAttention must be true or false"),
  query("recordingsPending")
    .optional()
    .isIn(["true", "false"])
    .withMessage("recordingsPending must be true or false"),
  query("status")
    .optional()
    .isIn(["all", "active", "completed", "cancelled", "archived"])
    .withMessage(
      "status must be all, active, completed, cancelled or archived",
    ),
  query("recorded")
    .optional()
    .isIn(["true", "false"])
    .withMessage("recorded must be true or false"),
];
