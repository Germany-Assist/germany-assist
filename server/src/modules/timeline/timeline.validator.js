import { body, param } from "express-validator";
import hashIdUtil from "../../utils/hashId.util.js";

const SESSION_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SESSION_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MAX_SESSIONS_PER_COHORT = 500;

const toDateKey = (value) => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
};

/** JSON array sent either as one JSON string or as repeated form fields. */
const parseSessionsField = (value) => {
  if (value === undefined || value === null || value === "") return [];
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (trimmed === "") return [];
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
};

const validateSessions = (value, { req, path }) => {
  const index = Number(String(path).match(/\d+/)?.[0]);
  const timeline = Array.isArray(req.body.timelines)
    ? req.body.timelines[index]
    : req.body;
  const startKey = toDateKey(timeline?.startDate);
  const endKey = toDateKey(timeline?.endDate);
  const sessions = value ?? [];

  if (!Array.isArray(sessions)) {
    throw new Error(
      "Sessions must be a list of dates with start and end times",
    );
  }
  if (sessions.length > MAX_SESSIONS_PER_COHORT) {
    throw new Error(
      `A cohort can have at most ${MAX_SESSIONS_PER_COHORT} sessions`,
    );
  }

  const seenDates = new Set();
  sessions.forEach((session, sessionIndex) => {
    const label = `Session ${sessionIndex + 1}`;
    const parsedDate =
      typeof session?.date === "string"
        ? new Date(`${session.date}T00:00:00Z`)
        : null;
    if (
      typeof session?.date !== "string" ||
      !SESSION_DATE_PATTERN.test(session.date) ||
      Number.isNaN(parsedDate?.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== session.date
    ) {
      throw new Error(`${label} must use a valid date (YYYY-MM-DD)`);
    }
    if (seenDates.has(session.date)) {
      throw new Error(`${label} repeats a date; only one session per day is allowed`);
    }
    seenDates.add(session.date);
    if (
      typeof session?.start !== "string" ||
      !SESSION_TIME_PATTERN.test(session.start)
    ) {
      throw new Error(`${label} start time must use 24-hour HH:MM`);
    }
    if (
      typeof session?.end !== "string" ||
      !SESSION_TIME_PATTERN.test(session.end)
    ) {
      throw new Error(`${label} end time must use 24-hour HH:MM`);
    }
    if (session.end <= session.start) {
      throw new Error(`${label} must end after it starts`);
    }
    if (startKey && session.date < startKey) {
      throw new Error(`${label} is before the cohort start date`);
    }
    if (endKey && session.date > endKey) {
      throw new Error(`${label} is after the cohort end date`);
    }
  });

  return true;
};

const sessionsRules = (path, condition = null) => {
  const chain = body(path);
  if (condition) chain.if((value, { req }) => condition(req));
  return [
    chain
      .optional({ values: "falsy" })
      .customSanitizer(parseSessionsField)
      .custom(validateSessions),
  ];
};

export const timelineValidator = [
  body("label")
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("Label must be 3-100 characters"),

  body("price").isFloat({ min: 1 }).withMessage("Price must be at least 1"),

  body("maxParticipants")
    .isInt({ min: 1 })
    .withMessage("Must allow at least 1 participant"),

  body("deadlineDate")
    .isISO8601()
    .withMessage("Invalid deadline date")
    .toDate(),

  body("startDate")
    .isISO8601()
    .withMessage("Invalid start date")
    .toDate()
    .custom((startDate, { req }) => {
      const deadline = new Date(req.body.deadlineDate);

      // Do not pile a comparison error on top of an invalid/missing date.
      const startTime = startDate?.getTime?.();
      const deadlineTime = deadline?.getTime?.();
      if (
        Number.isFinite(startTime) &&
        Number.isFinite(deadlineTime) &&
        startTime <= deadlineTime
      ) {
        throw new Error("Start date must be after the registration deadline");
      }
      return true;
    }),

  body("endDate")
    .isISO8601()
    .withMessage("Invalid end date")
    .toDate()
    .custom((endDate, { req }) => {
      const start = new Date(req.body.startDate);

      const endTime = endDate?.getTime?.();
      const startTime = start?.getTime?.();
      if (
        Number.isFinite(endTime) &&
        Number.isFinite(startTime) &&
        endTime <= startTime
      ) {
        throw new Error("End date must be after the start date");
      }
      return true;
    }),

  ...sessionsRules("sessions"),
];

/**
 * Build the cohort-list rules. When a condition is supplied (for example
 * "only when the service type is timeline"), every rule is skipped for other
 * service types so a one-time service is never validated against cohort
 * fields and vice versa.
 */
export const buildTimelinesValidator = (condition = null) => {
  // `.if()` must be attached before the validators/sanitizers so the whole
  // chain is skipped for the other service type.
  const field = (path) => {
    const chain = body(path);
    if (condition) chain.if((value, { req }) => condition(req));
    return chain;
  };

  return [
    field("timelines")
      .customSanitizer((v) => {
        if (v === "" || v === null) return undefined;
        try {
          return typeof v === "string" ? JSON.parse(v) : v;
        } catch {
          return null;
        }
      })
      .custom((value) => {
        if (!Array.isArray(value)) {
          throw new Error("Add at least one cohort to the course");
        }
        if (value.length === 0) {
          throw new Error("Add at least one cohort to the course");
        }
        return true;
      }),

    // Basic Fields
    field("timelines.*.label")
      .trim()
      .isLength({ min: 3, max: 100 })
      .withMessage("Cohort name must be 3-100 characters"),

    field("timelines.*.price")
      .isFloat({ min: 1 })
      .withMessage("Cohort price must be at least 1"),

    field("timelines.*.maxParticipants")
      .isInt({ min: 1 })
      .withMessage("Allow at least 1 participant per cohort"),

    // 1. Registration Deadline (The earliest date)
    field("timelines.*.deadlineDate")
      .isISO8601()
      .withMessage("Enter a valid registration deadline")
      .toDate(),

    // 2. Start Date (Must be AFTER the registration deadline)
    field("timelines.*.startDate")
      .isISO8601()
      .withMessage("Enter a valid cohort start date")
      .toDate()
      .custom((startDate, { req, path }) => {
        const index = Number(String(path).match(/\d+/)?.[0]);
        const deadline = new Date(req.body.timelines?.[index]?.deadlineDate);
        const startTime = startDate?.getTime?.();
        const deadlineTime = deadline?.getTime?.();

        if (
          Number.isFinite(startTime) &&
          Number.isFinite(deadlineTime) &&
          startTime <= deadlineTime
        ) {
          throw new Error(
            "Cohort start date must be after the registration deadline",
          );
        }
        return true;
      }),

    // 3. End Date (Must be AFTER the start date)
    field("timelines.*.endDate")
      .isISO8601()
      .withMessage("Enter a valid cohort end date")
      .toDate()
      .custom((endDate, { req, path }) => {
        const index = Number(String(path).match(/\d+/)?.[0]);
        const start = new Date(req.body.timelines?.[index]?.startDate);
        const endTime = endDate?.getTime?.();
        const startTime = start?.getTime?.();

        if (
          Number.isFinite(endTime) &&
          Number.isFinite(startTime) &&
          endTime <= startTime
        ) {
          throw new Error("Cohort end date must be after the start date");
        }
        return true;
      }),

    ...sessionsRules("timelines.*.sessions", condition),
  ];
};

export const timelinesValidator = buildTimelinesValidator();
