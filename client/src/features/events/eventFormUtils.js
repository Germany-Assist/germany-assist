import { addMinutesTime, defaultEndTime } from "./eventUtils";

export const MAX_EVENT_CAPACITY = 500;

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

export function emptyEventForm() {
  return {
    title: "",
    description: "",
    thumbnail: "",
    eventDate: "",
    startTime: "18:00",
    endTime: "19:00",
    timezone: "Europe/Berlin",
    registrationDeadline: "",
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
  const startTime = form.startTime;
  const payload = {
    title: String(form.title || "").trim(),
    description: String(form.description || "").trim(),
    eventDate: form.eventDate,
    startTime,
    endTime: form.endTime || defaultEndTime(startTime),
    registrationDeadline: form.registrationDeadline,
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
