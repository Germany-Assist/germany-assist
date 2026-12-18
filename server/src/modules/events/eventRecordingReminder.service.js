import { Op } from "sequelize";
import db from "../../database/index.js";
import { errorLogger } from "../../utils/loggers.js";
import eventEmailService from "./eventEmail.service.js";
import { formatEventDateLabel } from "./eventTime.util.js";
import { publicEventUrl } from "./calendar.service.js";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// Cadence (ADR-ENG-EVENTS-RECORDING-01 D1/D2):
//   Reminder 1: 24h after event end
//   Reminder 2: 72h after event end (final)
//   Escalation: 7 days after event end, after both reminders sent
//   Re-escalation: every 14 days while still unresolved
const FIRST_REMINDER_DELAY_MS = 24 * HOUR_MS;
const SECOND_REMINDER_DELAY_MS = 72 * HOUR_MS;
const ESCALATION_DELAY_MS = 7 * DAY_MS;
const RE_ESCALATION_INTERVAL_MS = 14 * DAY_MS;
const MAX_REMINDERS = 2;

function eventEndMs(event, now) {
  // Prefer explicit end timestamp; fall back to end-of-day on eventDate.
  if (event.eventEndAt) {
    const parsed = Date.parse(event.eventEndAt);
    if (!Number.isNaN(parsed)) return parsed;
  }
  if (event.eventDate) {
    const parsed = Date.parse(`${event.eventDate}T23:59:59Z`);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return now.getTime();
}

function daysOverdue(event, now) {
  const end = eventEndMs(event, now);
  return Math.max(0, Math.floor((now.getTime() - end) / DAY_MS));
}

/**
 * Find events that are recorded, have ended, and still lack a recording URL.
 * Includes both "completed" events and "active" events whose date has passed
 * (ended but not yet marked completed by the creator).
 */
async function findRecordedEventsMissingRecording(now) {
  const today = now.toISOString().slice(0, 10);
  return db.ProviderEvent.findAll({
    where: {
      isRecorded: true,
      [Op.or]: [
        { recordingUrl: null },
        { recordingUrl: "" },
      ],
      [Op.and]: [
        {
          [Op.or]: [
            { status: "completed" },
            {
              status: "active",
              eventDate: { [Op.lt]: today },
            },
          ],
        },
      ],
    },
    include: [
      {
        model: db.ServiceProvider,
        attributes: ["id", "name"],
        required: false,
      },
      {
        model: db.User,
        as: "creator",
        attributes: ["id", "firstName", "lastName", "email"],
        required: false,
      },
    ],
  });
}

async function resolveCreatorContact(event) {
  // Platform-hosted events (serviceProviderId null) are created by an admin
  // via createdByUserId. Provider-hosted events belong to the provider —
  // resolve the provider's root user email via UserRole.
  if (event.serviceProviderId) {
    const providerRole = await db.UserRole.findOne({
      where: {
        relatedId: event.serviceProviderId,
        relatedType: "ServiceProvider",
        role: "service_provider_root",
        isActive: true,
      },
      include: [
        {
          model: db.User,
          attributes: ["id", "email", "firstName", "lastName"],
          required: true,
        },
      ],
    });
    if (providerRole?.User?.email) {
      return {
        name:
          event.ServiceProvider?.name ||
          `${providerRole.User.firstName || ""} ${providerRole.User.lastName || ""}`.trim() ||
          "Event host",
        email: providerRole.User.email,
        isProvider: true,
      };
    }
    return null;
  }

  // Platform event — notify the admin who created it
  if (event.creator?.email) {
    return {
      name:
        `${event.creator.firstName || ""} ${event.creator.lastName || ""}`.trim() ||
        "Admin",
      email: event.creator.email,
      isProvider: false,
    };
  }
  return null;
}

/**
 * Send recording reminders to creators and escalate to admins for events
 * whose recording is still missing after the reminder cadence completes.
 *
 * Returns a summary object for logging and tests.
 */
export async function runRecordingReminders({
  now = new Date(),
  deliverReminder = eventEmailService.sendRecordingReminder,
  deliverEscalation = eventEmailService.sendRecordingEscalation,
} = {}) {
  const summary = {
    remindersSent: 0,
    escalationsSent: 0,
    skipped: 0,
    failures: 0,
  };

  const events = await findRecordedEventsMissingRecording(now);

  for (const event of events) {
    try {
      const endMs = eventEndMs(event, now);
      const elapsedMs = now.getTime() - endMs;
      if (elapsedMs <= 0) {
        summary.skipped += 1;
        continue; // Event hasn't ended yet
      }

      const reminderCount = event.recordingReminderCount || 0;
      const lastReminderAt = event.recordingReminderSentAt
        ? new Date(event.recordingReminderSentAt).getTime()
        : 0;
      const escalatedAt = event.recordingEscalatedAt
        ? new Date(event.recordingEscalatedAt).getTime()
        : 0;

      // --- Creator reminders (D1) ---
      if (reminderCount < MAX_REMINDERS) {
        const nextReminderDelay =
          reminderCount === 0
            ? FIRST_REMINDER_DELAY_MS
            : SECOND_REMINDER_DELAY_MS;
        const timeSinceLastReminder = now.getTime() - lastReminderAt;

        if (elapsedMs >= nextReminderDelay && timeSinceLastReminder >= nextReminderDelay) {
          const contact = await resolveCreatorContact(event);
          if (!contact) {
            summary.skipped += 1;
            continue;
          }

          const isFinal = reminderCount === MAX_REMINDERS - 1;
          const sent = await deliverReminder(event, contact, {
            reminderNumber: reminderCount + 1,
            isFinalReminder: isFinal,
            eventDate: formatEventDateLabel(event.eventDate),
            eventPageUrl: publicEventUrl(event),
          });

          if (sent) {
            await event.update({
              recordingReminderSentAt: now,
              recordingReminderCount: reminderCount + 1,
            });
            summary.remindersSent += 1;
          }
          continue;
        }
      }

      // --- Admin escalation (D2) ---
      if (
        reminderCount >= MAX_REMINDERS &&
        elapsedMs >= ESCALATION_DELAY_MS
      ) {
        const timeSinceEscalation = now.getTime() - escalatedAt;
        const shouldEscalate =
          escalatedAt === 0 ||
          timeSinceEscalation >= RE_ESCALATION_INTERVAL_MS;

        if (shouldEscalate) {
          const sent = await deliverEscalation(event, {
            daysOverdue: daysOverdue(event, now),
            eventDate: formatEventDateLabel(event.eventDate),
          });

          if (sent) {
            await event.update({ recordingEscalatedAt: now });
            summary.escalationsSent += 1;
          }
        }
      }
    } catch (error) {
      summary.failures += 1;
      errorLogger(error);
    }
  }

  return summary;
}

export default { runRecordingReminders };
