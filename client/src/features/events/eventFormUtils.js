import {
  addMinutesTime,
  defaultEndTime,
  isHttpsRecordingUrl,
  parseDateOnly,
  todayDateString,
} from "./eventUtils";

export const MAX_EVENT_CAPACITY = 500;

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

function dateFromToday(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isHttpUrl(value) {
  const raw = String(value || "").trim();
  if (!/^https?:\/\//i.test(raw)) return false;
  try {
    const url = new URL(raw);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      Boolean(url.hostname) &&
      url.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

export function validateEventScheduleAndCapacity(
  form,
  { endTime, capacity } = {},
) {
  const errors = {};
  if (
    form?.startTime &&
    form?.endTime &&
    String(form.endTime) <= String(form.startTime)
  ) {
    errors.endTime = endTime;
  }
  const capacityValue = Number(form?.capacity);
  if (
    !Number.isInteger(capacityValue) ||
    capacityValue < 1 ||
    capacityValue > MAX_EVENT_CAPACITY
  ) {
    errors.capacity = capacity;
  }
  return errors;
}

/**
 * Shared create/edit validation contract used by provider and admin forms
 * (ADR-DESIGN-EVENTS-01 D6.1). Errors are keyed by server field paths.
 */
export function validateEventForm(
  form,
  mode,
  t,
  { isAdmin = false } = {},
) {
  const errors = {};
  const prefix = `${isAdmin ? "admin" : "provider"}.events.validation.`;
  const msg = (key, fallback) =>
    typeof t === "function" ? t(`${prefix}${key}`, fallback) : fallback;

  const title = String(form?.title || "").trim();
  if (title.length < 3 || title.length > 80) {
    errors.title = msg("title", "Enter a title between 3 and 80 characters.");
  }

  const description = String(form?.description || "").trim();
  if (description.length < 100 || description.length > 2000) {
    errors.description = msg(
      "description",
      "Description must be between 100 and 2000 characters.",
    );
  }

  const eventDateValue = String(form?.eventDate || "").trim();
  const eventDateValid =
    DATE_ONLY_PATTERN.test(eventDateValue) &&
    Boolean(parseDateOnly(eventDateValue));
  if (!eventDateValid) {
    errors.eventDate = msg("date", "Choose the event date.");
  } else if (
    mode === "create" &&
    eventDateValue < todayDateString()
  ) {
    errors.eventDate = msg(
      "datePast",
      "Choose today or a future date for a new event.",
    );
  }

  const startTime = String(form?.startTime || "").trim();
  const endTime = String(form?.endTime || "").trim();
  const startValid = TIME_PATTERN.test(startTime);
  const endValid = TIME_PATTERN.test(endTime);
  if (!startValid) {
    errors.startTime = msg("startTime", "Choose the start time.");
  }
  if (!endValid || (startValid && endValid && endTime <= startTime)) {
    errors.endTime = msg(
      "endTime",
      "End time must be after the start time and cannot cross midnight.",
    );
  }

  const deadlineValue = String(form?.registrationDeadline || "").trim();
  const deadlineValid =
    DATE_ONLY_PATTERN.test(deadlineValue) &&
    Boolean(parseDateOnly(deadlineValue));
  if (!deadlineValid) {
    errors.registrationDeadline = msg(
      "deadline",
      "Choose the registration deadline.",
    );
  } else if (eventDateValid && deadlineValue > eventDateValue) {
    errors.registrationDeadline = msg(
      "deadlineAfterDate",
      "The deadline must be on or before the event date.",
    );
  }

  const capacityValue = Number(form?.capacity);
  if (
    !Number.isInteger(capacityValue) ||
    capacityValue < 1 ||
    capacityValue > MAX_EVENT_CAPACITY
  ) {
    errors.capacity = msg(
      "capacity",
      "Capacity must be a whole number between 1 and 500.",
    );
  }

  const eventLink = String(form?.eventLink || "").trim();
  if (!eventLink || !isHttpUrl(eventLink)) {
    errors.eventLink = msg("link", "Enter a valid event link (https://…).");
  }

  const thumbnail = String(form?.thumbnail || "").trim();
  if (thumbnail && !isHttpUrl(thumbnail)) {
    errors.thumbnail = msg(
      "thumbnail",
      "Upload a JPG, PNG or WebP image (max 5 MB).",
    );
  }

  // ADR-ENG-EVENTS-RECORDING-01 D3: recording links are HTTPS-only, unlike
  // the join link and thumbnail which still allow plain http://.
  const recordingUrl = String(form?.recordingUrl || "").trim();
  if (recordingUrl && !isHttpsRecordingUrl(recordingUrl)) {
    errors.recordingUrl = msg(
      "recording",
      "Recording link must be a valid https:// URL.",
    );
  }

  return errors;
}

export function emptyEventForm() {
  const eventDate = dateFromToday(14);
  return {
    title: "",
    description: "",
    thumbnail: "",
    eventDate,
    startTime: "18:00",
    endTime: "19:00",
    timezone: "Europe/Berlin",
    registrationDeadline: dateFromToday(12),
    eventLink: "",
    capacity: 50,
    notes: "",
    recordingUrl: "",
  };
}

export function eventToForm(event) {
  const startTime = event?.startTime || "18:00";
  return {
    title: event?.title || "",
    description: event?.description || "",
    thumbnail: event?.thumbnail || "",
    eventDate: event?.eventDate || "",
    startTime,
    endTime: event?.endTime || addMinutesTime(startTime, 60) || "19:00",
    timezone: event?.timezone || "Europe/Berlin",
    registrationDeadline: event?.registrationDeadline || "",
    eventLink: event?.eventLink || "",
    capacity: event?.capacity || 1,
    notes: event?.notes || "",
    recordingUrl: event?.recordingUrl || "",
  };
}

const OPTIONAL_FIELDS = ["thumbnail", "notes", "recordingUrl", "timezone"];

export function eventToPayload(form, { isEdit = false } = {}) {
  const startTime = String(form.startTime || "").trim();
  const payload = {
    title: String(form.title || "").trim(),
    description: String(form.description || "").trim(),
    eventDate: String(form.eventDate || "").trim(),
    startTime,
    endTime: String(form.endTime || "").trim() || defaultEndTime(startTime),
    registrationDeadline: String(form.registrationDeadline || "").trim(),
    capacity: Number(form.capacity) || 1,
  };
  if (isEdit) {
    payload.eventLink = String(form.eventLink || "").trim();
    payload.thumbnail = String(form.thumbnail || "").trim() || null;
    payload.notes = String(form.notes || "").trim() || null;
    payload.recordingUrl = String(form.recordingUrl || "").trim() || null;
    payload.timezone = String(form.timezone || "").trim() || "Europe/Berlin";
    return payload;
  }
  payload.eventLink = String(form.eventLink || "").trim();
  OPTIONAL_FIELDS.forEach((field) => {
    const value = String(form[field] || "").trim();
    if (value) payload[field] = value;
  });
  return payload;
}

export function extractFieldErrors(error) {
  const message = error?.response?.data?.message;
  const errors = Array.isArray(message?.errors) ? message.errors : [];
  const fieldErrors = {};
  errors.forEach((item) => {
    if (item?.path && item?.msg && !fieldErrors[item.path]) {
      fieldErrors[item.path] = item.msg;
    }
  });
  return fieldErrors;
}
