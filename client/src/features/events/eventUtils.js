import { API_URL } from "../../config/api";
import {
  formatDate,
  formatDateTime,
  formatDateOnly,
  parseDateOnly,
} from "../updatedDashboard/ui";

export const PLATFORM_HOST_NAME = "Germany Assist";

export function normalizeHostName(name) {
  if (!name || /^Germany Assists?$/i.test(String(name).trim())) {
    return PLATFORM_HOST_NAME;
  }
  return name;
}

export function eventHostName(event) {
  return normalizeHostName(event?.hostName || event?.host?.name);
}

export function formatEventDate(value) {
  return formatDateOnly(value);
}

export function addMinutesTime(timeStr, minutes) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(timeStr || ""));
  if (!match) return "";
  const total = Number(match[1]) * 60 + Number(match[2]) + minutes;
  const clamped = Math.max(0, Math.min(total, 23 * 60 + 59));
  return `${String(Math.floor(clamped / 60)).padStart(2, "0")}:${String(
    clamped % 60,
  ).padStart(2, "0")}`;
}

export function defaultEndTime(startTime) {
  return addMinutesTime(startTime, 60) || "19:00";
}

export function eventTimeRange(event) {
  const start = event?.startTime || "";
  if (!start) return "";
  const end = event?.endTime || defaultEndTime(start);
  return end && end !== start ? `${start}–${end}` : start;
}

export function eventTimeLabel(event) {
  const range = eventTimeRange(event);
  if (!range) return "";
  return event?.timezone ? `${range} ${event.timezone}` : range;
}

export function eventDateLabel(event) {
  return formatEventDate(event?.eventDate);
}

export function todayDateString(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function eventStartMs(event) {
  if (!event) return NaN;
  if (event.eventStartAt) {
    const parsed = Date.parse(event.eventStartAt);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const date = parseDateOnly(event.eventDate);
  if (!date || !event.startTime) return NaN;
  const [hours, minutes] = String(event.startTime).split(":").map(Number);
  date.setHours(hours || 0, minutes || 0, 0, 0);
  return date.getTime();
}

export function eventEndMs(event) {
  if (!event) return NaN;
  if (event.eventEndAt) {
    const parsed = Date.parse(event.eventEndAt);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const start = eventStartMs(event);
  if (Number.isNaN(start)) return NaN;
  return start + 60 * 60 * 1000;
}

export function isLiveSoon(event, now = Date.now()) {
  if (!event || event.status !== "active") return false;
  const start = eventStartMs(event);
  if (Number.isNaN(start)) return false;
  const end = eventEndMs(event);
  return start - now <= 24 * 60 * 60 * 1000 && now <= end;
}

export function eventHasRecording(event) {
  return Boolean(event?.recordingUrl);
}

export function eventClosedReason(event) {
  if (!event) return null;
  if (event.registrationClosedReason) return event.registrationClosedReason;
  if (event.status && event.status !== "active") return event.status;
  if (event.registrationOpen !== false) return null;
  if (Number(event.spotsLeft) === 0 && Number(event.capacity) > 0) {
    return "full";
  }
  if (event.registrationClosesAt) {
    const closes = Date.parse(event.registrationClosesAt);
    if (!Number.isNaN(closes) && closes < Date.now()) return "deadline";
  }
  return "deadline";
}

export function eventIsPubliclyVisible(event) {
  if (!event) return false;
  return (
    event.status === "active" ||
    (event.status === "completed" && Boolean(event.recordingUrl))
  );
}

/**
 * Shared event lifecycle state derived from status plus date/time/recording
 * fields (ADR-DESIGN-EVENTS-01 D5.1). Deterministic priority for active
 * events: liveSoon, endedNeedsCompletion, registrationClosed, upcoming.
 */
export function eventLifecycle(event, now = Date.now()) {
  if (!event) {
    return {
      state: null,
      labelKey: "",
      tone: "gray",
      isEditable: false,
      needsCompletion: false,
      needsRecording: false,
      canRegister: false,
    };
  }

  const status = event.status;
  if (status === "cancelled") {
    return {
      state: "cancelled",
      labelKey: "provider.status.cancelled",
      tone: "red",
      isEditable: false,
      needsCompletion: false,
      needsRecording: false,
      canRegister: false,
    };
  }
  if (status === "archived") {
    return {
      state: "archived",
      labelKey: "provider.status.archived",
      tone: "gray",
      isEditable: false,
      needsCompletion: false,
      needsRecording: false,
      canRegister: false,
    };
  }
  if (status === "completed") {
    const needsRecording = !eventHasRecording(event);
    return {
      state: "completed",
      labelKey: needsRecording
        ? "provider.events.recordingPendingBadge"
        : "provider.events.recordingAvailableBadge",
      tone: needsRecording ? "warn" : "green",
      isEditable: true,
      needsCompletion: false,
      needsRecording,
      canRegister: false,
    };
  }

  if (isLiveSoon(event, now)) {
    return {
      state: "liveSoon",
      labelKey: "provider.events.liveSoon",
      tone: "red",
      isEditable: true,
      needsCompletion: false,
      needsRecording: false,
      canRegister: !eventClosedReason(event),
    };
  }

  const endMs = eventEndMs(event);
  const today = todayDateString(new Date(now));
  const ended = Number.isNaN(endMs)
    ? Boolean(event.eventDate && String(event.eventDate) < today)
    : endMs < now;
  if (ended) {
    return {
      state: "endedNeedsCompletion",
      labelKey: "provider.events.endedNeedsCompletion",
      tone: "warn",
      isEditable: true,
      needsCompletion: true,
      needsRecording: false,
      canRegister: false,
    };
  }

  if (eventClosedReason(event)) {
    return {
      state: "registrationClosed",
      labelKey: "provider.events.registrationClosed",
      tone: "gray",
      isEditable: true,
      needsCompletion: false,
      needsRecording: false,
      canRegister: false,
    };
  }

  return {
    state: "upcoming",
    labelKey: "provider.events.upcomingBadge",
    tone: "blue",
    isEditable: true,
    needsCompletion: false,
    needsRecording: false,
    canRegister: true,
  };
}

export function eventCalendarUrl(eventId) {
  return `${API_URL}/events/${eventId}/calendar.ics`;
}

export function eventCommentsDate(value) {
  return formatDateTime(value);
}

export { formatDate, formatDateOnly, formatDateTime, parseDateOnly };
