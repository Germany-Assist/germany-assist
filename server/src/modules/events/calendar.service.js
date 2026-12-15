import { FRONTEND_URL } from "../../configs/serverConfig.js";
import hashIdUtil from "../../utils/hashId.util.js";
import {
  eventStartUtc,
  eventEndUtc,
  formatIcsUtc,
  timeRangeLabel,
} from "./eventTime.util.js";

export function publicBaseUrl() {
  const raw = String(FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(raw)) return `http://${raw}`;
  return `https://${raw}`;
}

export function publicEventUrl(event) {
  if (!event?.id) return publicBaseUrl();
  const id =
    typeof event.id === "number" ? hashIdUtil.hashIdEncode(event.id) : event.id;
  return `${publicBaseUrl()}/events/${id}`;
}

export function eventCalendarUrl(event) {
  if (!event?.id) return "";
  const id =
    typeof event.id === "number" ? hashIdUtil.hashIdEncode(event.id) : event.id;
  return `${publicBaseUrl()}/api/events/${id}/calendar.ics`;
}

function escapeIcsText(value) {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function foldIcsLine(line) {
  if (line.length <= 74) return line;
  const chunks = [];
  let rest = line;
  chunks.push(rest.slice(0, 74));
  rest = rest.slice(74);
  while (rest.length > 0) {
    chunks.push(` ${rest.slice(0, 73)}`);
    rest = rest.slice(73);
  }
  return chunks.join("\r\n");
}

/**
 * Build an RFC 5545 calendar invite. Times are emitted in UTC after resolving
 * the event's local wall clock in its IANA timezone, which every common
 * calendar client understands without a fragile VTIMEZONE block.
 */
export function buildEventIcs(
  event,
  { includeJoinLink = false, baseUrl = publicBaseUrl() } = {},
) {
  const start = eventStartUtc(event);
  const end = eventEndUtc(event);
  if (!start || !end) {
    throw new Error("Event schedule is invalid");
  }
  const id =
    typeof event.id === "number" ? hashIdUtil.hashIdEncode(event.id) : event.id;
  const pageUrl = `${baseUrl}/events/${id}`;
  const descriptionParts = [
    event.description || "",
    `Time: ${timeRangeLabel(event)} ${event.timezone || "UTC"}`,
    event.notes ? `Notes: ${event.notes}` : "",
    `Details: ${pageUrl}`,
  ].filter(Boolean);
  if (includeJoinLink && event.eventLink) {
    descriptionParts.push(`Join link: ${event.eventLink}`);
  }
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Germany Assist//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:event-${id}@germany-assist.com`,
    `DTSTAMP:${formatIcsUtc(new Date())}`,
    `DTSTART:${formatIcsUtc(start)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(event.title || "Germany Assist event")}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join("\n"))}`,
    `URL:${pageUrl}`,
    ...(includeJoinLink && event.eventLink
      ? [`LOCATION:${escapeIcsText(event.eventLink)}`]
      : []),
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}

const calendarService = {
  buildEventIcs,
  publicBaseUrl,
  publicEventUrl,
  eventCalendarUrl,
};

export default calendarService;
