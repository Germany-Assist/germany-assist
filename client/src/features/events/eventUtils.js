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

/**
 * ADR-ENG-EVENTS-RECORDING-01 D3: recording links are external HTTPS URLs
 * only. Mirrors the server-side rule in event.validator.js — the value must
 * parse as a URL, use the https: scheme and carry a fully-qualified hostname,
 * so http://, other schemes, schemeless values and malformed input are all
 * rejected before the request is sent.
 */
export function isHttpsRecordingUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return false;
  try {
    const url = new URL(raw);
    return (
      url.protocol === "https:" &&
      Boolean(url.hostname) &&
      url.hostname.includes(".")
    );
  } catch {
    return false;
  }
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

/** Clipboard copy with a legacy fallback; resolves true when it worked. */
export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

/** Fill rate 0-100 for capacity indicators (ADR-DESIGN-EVENTS-02 D6.3/D7). */
export function eventFillPercent(event) {
  const capacity = Number(event?.capacity) || 0;
  const registered = Number(event?.registeredCount) || 0;
  if (capacity <= 0) return 0;
  return Math.min(100, Math.round((registered / capacity) * 100));
}

/** UTC instant -> basic ICS format (20270120T170000Z) for calendar links. */
function calendarStamp(iso) {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return "";
  const date = new Date(parsed);
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(
    date.getUTCDate(),
  )}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(
    date.getUTCSeconds(),
  )}Z`;
}

/** One-tap Google Calendar template link; null when start/end are unknown. */
export function googleCalendarUrl(event) {
  const start = event?.eventStartAt ? calendarStamp(event.eventStartAt) : "";
  const end = event?.eventEndAt ? calendarStamp(event.eventEndAt) : "";
  if (!start || !end) return null;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: String(event?.title || ""),
    dates: `${start}/${end}`,
    details: String(event?.description || ""),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** One-tap Outlook.com compose link; null when start/end are unknown. */
export function outlookCalendarUrl(event) {
  const start = event?.eventStartAt;
  const end = event?.eventEndAt;
  if (!start || !end || Number.isNaN(Date.parse(start)) || Number.isNaN(Date.parse(end))) {
    return null;
  }
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: String(event?.title || ""),
    startdt: start,
    enddt: end,
    body: String(event?.description || ""),
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

export function eventCommentsDate(value) {
  return formatDateTime(value);
}

/**
 * Recording provider detection (ADR-ENG-EVENTS-RECORDING-01 D3).
 * Mirrors the server-side utility — identifies the hosting provider from a
 * recording URL so the UI can show a recognisable label.
 * Returns one of: "zoom" | "google" | "youtube" | "vimeo" | "dropbox" | "other"
 */
const RECORDING_PROVIDER_PATTERNS = [
  { id: "zoom", patterns: [/zoom\.us/i, /zoom\.com/i] },
  {
    id: "google",
    patterns: [
      /drive\.google\.com/i,
      /docs\.google\.com/i,
      /meet\.google\.com/i,
      /photos\.google\.com/i,
    ],
  },
  { id: "youtube", patterns: [/youtube\.com/i, /youtu\.be/i] },
  { id: "vimeo", patterns: [/vimeo\.com/i] },
  { id: "dropbox", patterns: [/dropbox\.com/i, /db\.tt/i] },
];

export function detectRecordingProvider(url) {
  if (!url || typeof url !== "string") return "other";
  const value = url.trim();
  if (!value) return "other";
  for (const provider of RECORDING_PROVIDER_PATTERNS) {
    if (provider.patterns.some((pattern) => pattern.test(value))) {
      return provider.id;
    }
  }
  return "other";
}

export const RECORDING_PROVIDER_LABELS = {
  zoom: "Zoom",
  google: "Google Drive",
  youtube: "YouTube",
  vimeo: "Vimeo",
  dropbox: "Dropbox",
  other: "External link",
};

export function recordingProviderLabel(url) {
  return (
    RECORDING_PROVIDER_LABELS[detectRecordingProvider(url)] || "External link"
  );
}

export { formatDate, formatDateOnly, formatDateTime, parseDateOnly };
