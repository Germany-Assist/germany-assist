import { NODE_ENV } from "../../configs/serverConfig.js";
import emailQueue from "../../jobs/queues/email.queue.js";
import { errorLogger } from "../../utils/loggers.js";
import {
  consumeFixedWindow,
  hashRateLimitPart,
  normalizeEmail,
} from "../../middlewares/rateLimit.js";
import eventRegistrationTemplate from "../../services/email/templates/eventRegistrationTemplate.js";
import eventCancellationTemplate from "../../services/email/templates/eventCancellationTemplate.js";
import eventUpdateTemplate from "../../services/email/templates/eventUpdateTemplate.js";
import eventRecordingTemplate from "../../services/email/templates/eventRecordingTemplate.js";
import eventReminderTemplate from "../../services/email/templates/eventReminderTemplate.js";
import {
  defaultEndTime,
  formatEventDateLabel,
  timeRangeLabel,
} from "./eventTime.util.js";
import { eventCalendarUrl, publicEventUrl } from "./calendar.service.js";

async function queueEmail(payload, options = {}) {
  if (NODE_ENV === "test" && !options.transport) {
    return { queued: false, skipped: true };
  }
  try {
    const transport = options.transport || emailQueue;
    await transport.add("sendEmail", payload);
    return { queued: true };
  } catch (error) {
    errorLogger(error);
    return { queued: false, error: true };
  }
}

function scheduleFields(event) {
  const startTime = event.startTime || "";
  const endTime = event.endTime || defaultEndTime(startTime);
  return {
    eventDate: formatEventDateLabel(event.eventDate),
    startTime,
    endTime,
    timezone: event.timezone || "Europe/Berlin",
    timeRange: timeRangeLabel(event),
    eventPageUrl: publicEventUrl(event),
    calendarUrl: eventCalendarUrl(event),
  };
}

async function withinEventEmailBudget(scope, identifier, limit, windowMs) {
  const result = await consumeFixedWindow({
    key: `${scope}:${limit}:${windowMs}:${hashRateLimitPart(identifier)}`,
    limit,
    windowMs,
  });
  return result.allowed;
}

/**
 * Confirmation emails are deduped per event/email for a short window in
 * addition to the persisted confirmationSentAt marker, so repeated/anonymous
 * registration bursts cannot spam one inbox.
 */
export async function sendRegistrationConfirmation(
  event,
  registration,
  options = {},
) {
  if (!event || !registration?.email) return false;
  const allowed = await withinEventEmailBudget(
    "event-confirmation",
    `${event.id}:${normalizeEmail(registration.email)}`,
    1,
    60 * 1000,
  );
  if (!allowed) return false;
  const schedule = scheduleFields(event);
  const html = eventRegistrationTemplate({
    name: registration.name,
    eventTitle: event.title,
    eventDate: schedule.eventDate,
    startTime: schedule.startTime,
    endTime: schedule.endTime,
    timezone: schedule.timezone,
    eventLink: event.eventLink,
    notes: event.notes,
    eventPageUrl: schedule.eventPageUrl,
    calendarUrl: schedule.calendarUrl,
  });
  const result = await queueEmail(
    {
      to: registration.email,
      subject: `You're registered: ${event.title}`,
      html,
    },
    options,
  );
  if (result.queued) {
    await registration.update({ confirmationSentAt: new Date() });
  }
  return result.queued;
}

function confirmedRegistrations(registrations = []) {
  return registrations.filter(
    (registration) =>
      registration &&
      registration.email &&
      (!registration.status || registration.status === "confirmed"),
  );
}

export async function notifyEventCancelled(
  event,
  registrations = [],
  options = {},
) {
  const recipients = confirmedRegistrations(registrations);
  const schedule = scheduleFields(event);
  let queued = 0;
  for (const registration of recipients) {
    if (
      !(await withinEventEmailBudget(
        "event-cancelled",
        `${event?.id}:${normalizeEmail(registration.email)}`,
        3,
        15 * 60 * 1000,
      ))
    ) {
      continue;
    }
    const html = eventCancellationTemplate({
      name: registration.name,
      eventTitle: event.title,
      eventDate: schedule.eventDate,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      timezone: schedule.timezone,
      eventPageUrl: schedule.eventPageUrl,
    });
    const result = await queueEmail(
      {
        to: registration.email,
        subject: `Event cancelled: ${event.title}`,
        html,
      },
      options,
    );
    if (result.queued) queued += 1;
  }
  return { recipients: recipients.length, queued };
}

export async function notifyEventUpdated(
  event,
  registrations = [],
  options = {},
) {
  const recipients = confirmedRegistrations(registrations);
  const schedule = scheduleFields(event);
  let queued = 0;
  for (const registration of recipients) {
    if (
      !(await withinEventEmailBudget(
        "event-updated",
        `${event?.id}:${normalizeEmail(registration.email)}`,
        3,
        15 * 60 * 1000,
      ))
    ) {
      continue;
    }
    const html = eventUpdateTemplate({
      name: registration.name,
      eventTitle: event.title,
      eventDate: schedule.eventDate,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      timezone: schedule.timezone,
      eventLink: event.eventLink,
      notes: event.notes,
      eventPageUrl: schedule.eventPageUrl,
      calendarUrl: schedule.calendarUrl,
    });
    const result = await queueEmail(
      {
        to: registration.email,
        subject: `Updated event details: ${event.title}`,
        html,
      },
      options,
    );
    if (result.queued) queued += 1;
  }
  return { recipients: recipients.length, queued };
}

export async function notifyRecordingPublished(
  event,
  registrations = [],
  options = {},
) {
  const recipients = confirmedRegistrations(registrations);
  const schedule = scheduleFields(event);
  let queued = 0;
  for (const registration of recipients) {
    if (
      !(await withinEventEmailBudget(
        "event-recording",
        `${event?.id}:${normalizeEmail(registration.email)}`,
        3,
        15 * 60 * 1000,
      ))
    ) {
      continue;
    }
    const html = eventRecordingTemplate({
      name: registration.name,
      eventTitle: event.title,
      eventDate: schedule.eventDate,
      recordingUrl: event.recordingUrl,
      eventPageUrl: schedule.eventPageUrl,
    });
    const result = await queueEmail(
      {
        to: registration.email,
        subject: `Recording available: ${event.title}`,
        html,
      },
      options,
    );
    if (result.queued) queued += 1;
  }
  return { recipients: recipients.length, queued };
}

export async function sendEventReminder(
  event,
  registration,
  windowKind,
  options = {},
) {
  if (!event || !registration?.email) return false;
  const schedule = scheduleFields(event);
  const html = eventReminderTemplate({
    name: registration.name,
    eventTitle: event.title,
    eventDate: schedule.eventDate,
    startTime: schedule.startTime,
    endTime: schedule.endTime,
    timezone: schedule.timezone,
    eventLink: event.eventLink,
    eventPageUrl: schedule.eventPageUrl,
    calendarUrl: schedule.calendarUrl,
    windowLabel: windowKind,
  });
  const result = await queueEmail(
    {
      to: registration.email,
      subject:
        windowKind === "1h"
          ? `Starting soon: ${event.title}`
          : `Tomorrow: ${event.title}`,
      html,
    },
    options,
  );
  return result.queued;
}

const eventEmailService = {
  sendRegistrationConfirmation,
  notifyEventCancelled,
  notifyEventUpdated,
  notifyRecordingPublished,
  sendEventReminder,
};

export default eventEmailService;
