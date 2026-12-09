import { body } from "express-validator";

export const createEventValidator = [
  body("title").trim().isLength({ min: 3, max: 80 }),
  body("description").trim().isLength({ min: 100, max: 2000 }),
  body("eventDate").isISO8601({ strict: true }),
  body("startTime").matches(/^([01]\d|2[0-3]):[0-5]\d$/),
  body("registrationDeadline").isISO8601({ strict: true }),
  body("eventLink").isURL(),
  body("capacity").isInt({ min: 1, max: 1000 }),
  body("timezone").optional().isString(),
  body("notes").optional({ nullable: true }).isLength({ max: 500 }),
  body("thumbnail").optional({ nullable: true }).isString(),
  body("isRecorded").optional().isBoolean(),
  body("recordingUrl").optional({ nullable: true }).isURL(),
];

export const updateEventValidator = [
  body("title").optional().trim().isLength({ min: 3, max: 80 }),
  body("description").optional().trim().isLength({ min: 100, max: 2000 }),
  body("eventDate").optional().isISO8601({ strict: true }),
  body("startTime").optional().matches(/^([01]\d|2[0-3]):[0-5]\d$/),
  body("registrationDeadline").optional().isISO8601({ strict: true }),
  body("eventLink").optional().isURL(),
  body("capacity").optional().isInt({ min: 1, max: 1000 }),
  body("timezone").optional().isString(),
  body("notes").optional({ nullable: true }).isLength({ max: 500 }),
  body("isRecorded").optional().isBoolean(),
  body("recordingUrl").optional({ nullable: true }).isURL(),
];

export const eventStatusValidator = [
  body("action").isIn(["cancel", "archive", "complete", "activate"]),
];
