import { Op } from "sequelize";
import db from "../../database/index.js";
import { errorLogger } from "../../utils/loggers.js";
import { eventStartUtc } from "./eventTime.util.js";
import eventEmailService from "./eventEmail.service.js";

const HOUR_MS = 60 * 60 * 1000;

/**
 * Send 24h and 1h reminders to confirmed registrants of active, upcoming
 * events. Each registration keeps its own sent flags, so a repeated run (or a
 * restart overlapping the window) never emails the same person twice.
 */
export async function runEventReminders({
  now = new Date(),
  deliver = eventEmailService.sendEventReminder,
} = {}) {
  const events = await db.ProviderEvent.findAll({
    where: {
      status: "active",
      eventDate: {
        [Op.gte]: new Date(now.getTime() - 2 * 24 * HOUR_MS)
          .toISOString()
          .slice(0, 10),
      },
    },
  });

  const summary = { reminders24: 0, reminders1: 0, failures: 0 };
  for (const event of events) {
    const start = eventStartUtc(event);
    if (!start) continue;
    const diff = start.getTime() - now.getTime();
    if (diff <= 0) continue;

    let windowKind = null;
    let flagField = null;
    if (diff > 1 * HOUR_MS && diff <= 24 * HOUR_MS) {
      windowKind = "24h";
      flagField = "reminder24SentAt";
    } else if (diff <= 1 * HOUR_MS) {
      windowKind = "1h";
      flagField = "reminder1SentAt";
    }
    if (!windowKind) continue;

    const registrations = await db.EventRegistration.findAll({
      where: {
        eventId: event.id,
        status: "confirmed",
        [flagField]: null,
      },
    });
    for (const registration of registrations) {
      try {
        const sent = await deliver(event, registration, windowKind);
        if (!sent) continue;
        await registration.update({ [flagField]: now });
        if (windowKind === "24h") summary.reminders24 += 1;
        else summary.reminders1 += 1;
      } catch (error) {
        summary.failures += 1;
        errorLogger(error);
      }
    }
  }
  return summary;
}

export default { runEventReminders };
