import { NODE_ENV } from "../../configs/serverConfig.js";
import { Op } from "sequelize";
import db from "../../database/index.js";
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
import eventRecordingReminderTemplate from "../../services/email/templates/eventRecordingReminderTemplate.js";
import eventRecordingEscalationTemplate from "../../services/email/templates/eventRecordingEscalationTemplate.js";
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

/**
 * Send a recording reminder to the event creator (ADR-ENG-EVENTS-RECORDING-01 D1).
 * The creator contact is resolved by the caller (provider name or admin user).
 */
export async function sendRecordingReminder(
  event,
  contact,
  { reminderNumber = 1, isFinalReminder = false, eventDate = "", eventPageUrl = "" } = {},
  options = {},
) {
  if (!event || !contact?.email) return false;
  const allowed = await withinEventEmailBudget(
    "event-recording-reminder",
    `${event.id}:${normalizeEmail(contact.email)}`,
    3,
    24 * 60 * 60 * 1000,
  );
  if (!allowed) return false;

  const dashboardUrl = `${process.env.CLIENT_URL || ""}/dashboard/events`;

  const html = eventRecordingReminderTemplate({
    creatorName: contact.name,
    eventTitle: event.title,
    eventDate,
    eventPageUrl,
    dashboardUrl,
    reminderNumber,
    isFinalReminder,
  });
  const result = await queueEmail(
    {
      to: contact.email,
      subject: isFinalReminder
        ? `Final reminder: add the recording for ${event.title}`
        : `Reminder: add the recording for ${event.title}`,
      html,
    },
    options,
  );
  return result.queued;
}

/**
 * Send a recording escalation email to all admins (ADR-ENG-EVENTS-RECORDING-01 D2).
 * Looks up admin users via UserRole and queues one email per admin.
 */
export async function sendRecordingEscalation(
  event,
  { daysOverdue = 0, eventDate = "" } = {},
  options = {},
) {
  if (!event) return false;

  // Look up all admin/super_admin users via UserRole
  const adminRoles = await db.UserRole.findAll({
    where: {
      role: { [Op.in]: ["admin", "super_admin"] },
      isActive: true,
    },
    include: [
      {
        model: db.User,
        attributes: ["id", "email", "firstName"],
        required: true,
      },
    ],
  });

  const admins = adminRoles
    .map((r) => r.User)
    .filter((u) => u?.email);

  if (!admins.length) return false;

  const creatorName = event.ServiceProvider?.name || "Platform team";
  const adminEventUrl = `${process.env.CLIENT_URL || ""}/dashboard/events`;

  let queued = 0;
  for (const admin of admins) {
    const allowed = await withinEventEmailBudget(
      "event-recording-escalation",
      `${event.id}:${normalizeEmail(admin.email)}`,
      2,
      24 * 60 * 60 * 1000,
    );
    if (!allowed) continue;

    const html = eventRecordingEscalationTemplate({
      eventTitle: event.title,
      eventDate,
      creatorName,
      daysOverdue,
      adminEventUrl,
    });
    const result = await queueEmail(
      {
        to: admin.email,
        subject: `Recording missing: ${event.title} (${daysOverdue}d overdue)`,
        html,
      },
      options,
    );
    if (result.queued) queued += 1;
  }
  return queued > 0;
}

const eventEmailService = {
  sendRegistrationConfirmation,
  notifyEventCancelled,
  notifyEventUpdated,
  notifyRecordingPublished,
  sendEventReminder,
  sendRecordingReminder,
  sendRecordingEscalation,
};

export default eventEmailService;
