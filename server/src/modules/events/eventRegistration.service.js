import { Op, fn, col, literal, where as sqlWhere } from "sequelize";
import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { sequelize } from "../../configs/database.js";
import { serializeEvent } from "./event.services.js";
import { effectiveEventCapacity } from "./event.constants.js";
import { eventEndUtc, eventStartUtc } from "./eventTime.util.js";

const PROVIDER_INCLUDE = {
  model: db.ServiceProvider,
  attributes: ["id", "name", "image", "isVerified", "type"],
  required: false,
};

function serializeRegistration(registration) {
  const plain = registration.toJSON ? registration.toJSON() : registration;
  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    eventId: hashIdUtil.hashIdEncode(plain.eventId),
    name: plain.name,
    email: plain.email,
    profession: plain.profession,
    status: plain.status,
    createdAt: plain.createdAt,
    confirmationSentAt: plain.confirmationSentAt || null,
    reminder24SentAt: plain.reminder24SentAt || null,
    reminder1SentAt: plain.reminder1SentAt || null,
  };
}

async function loadManagedEvent(eventId, access = {}, transaction = undefined) {
  const event = await db.ProviderEvent.findByPk(eventId, {
    transaction,
    ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
  });
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  if (!access.isAdmin) {
    const providerId = access.serviceProviderId;
    const ownsEvent =
      providerId !== null &&
      providerId !== undefined &&
      event.serviceProviderId !== null &&
      event.serviceProviderId !== undefined &&
      Number(event.serviceProviderId) === Number(providerId);
    if (!ownsEvent) {
      throw new AppError(403, "Forbidden", true, "Forbidden");
    }
  }
  return event;
}

function registrationWhere(eventId, filters = {}) {
  const where = { eventId };
  if (filters.status && filters.status !== "all") {
    where.status = filters.status;
  }
  const search = String(filters.search || "").trim();
  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { email: { [Op.iLike]: `%${search}%` } },
      { profession: { [Op.iLike]: `%${search}%` } },
    ];
  }
  return where;
}

export async function listEventRegistrations(
  eventId,
  filters = {},
  access = {},
) {
  await loadManagedEvent(eventId, access);
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Math.max(Number(filters.limit) || 20, 1), 100);
  const where = registrationWhere(eventId, filters);
  const { rows, count } = await db.EventRegistration.findAndCountAll({
    where,
    order: [["createdAt", "DESC"]],
    limit,
    offset: (page - 1) * limit,
  });
  return {
    data: rows.map(serializeRegistration),
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 1,
    },
  };
}

export async function updateEventRegistration(
  eventId,
  registrationId,
  action,
  access = {},
) {
  if (!["cancel", "restore"].includes(action)) {
    throw new AppError(
      422,
      "Action must be cancel or restore",
      true,
      "Invalid registration action",
    );
  }
  const transaction = await sequelize.transaction();
  try {
    const event = await loadManagedEvent(eventId, access, transaction);
    const registration = await db.EventRegistration.findOne({
      where: { id: registrationId, eventId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!registration) {
      throw new AppError(
        404,
        "Registration not found",
        true,
        "Registration not found",
      );
    }
    if (action === "cancel") {
      if (registration.status !== "cancelled") {
        await registration.update({ status: "cancelled" }, { transaction });
        await event.update(
          {
            registeredCount: Math.max(Number(event.registeredCount) - 1, 0),
          },
          { transaction },
        );
      }
    } else if (registration.status === "cancelled") {
      if (
        Number(event.registeredCount) >= effectiveEventCapacity(event.capacity)
      ) {
        throw new AppError(409, "This event is full", true, "This event is full");
      }
      await registration.update(
        {
          status: "confirmed",
          reminder24SentAt: null,
          reminder1SentAt: null,
        },
        { transaction },
      );
      await event.update(
        { registeredCount: Number(event.registeredCount) + 1 },
        { transaction },
      );
    }
    await transaction.commit();
    return serializeRegistration(registration);
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
}

function escapeCsv(value) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export async function exportEventRegistrationsCsv(
  eventId,
  filters = {},
  access = {},
) {
  await loadManagedEvent(eventId, access);
  const rows = await db.EventRegistration.findAll({
    where: registrationWhere(eventId, filters),
    order: [["createdAt", "DESC"]],
  });
  const header = [
    "Name",
    "Email",
    "Profession",
    "Status",
    "Registered at",
    "Confirmation sent at",
  ];
  const lines = [header.map(escapeCsv).join(",")];
  rows.forEach((registration) => {
    const plain = registration.toJSON();
    lines.push(
      [
        plain.name,
        plain.email,
        plain.profession,
        plain.status,
        plain.createdAt ? new Date(plain.createdAt).toISOString() : "",
        plain.confirmationSentAt
          ? new Date(plain.confirmationSentAt).toISOString()
          : "",
      ]
        .map(escapeCsv)
        .join(","),
    );
  });
  return lines.join("\r\n");
}

export async function listClientRegistrations(auth) {
  if (!auth?.id) {
    throw new AppError(401, "Unauthenticated", true, "Please sign in");
  }
  const user = await db.User.findByPk(auth.id, {
    attributes: ["id", "email"],
  });
  if (!user) {
    throw new AppError(404, "User not found", true, "User not found");
  }
  const email = String(user.email || "").toLowerCase();
  const registrations = await db.EventRegistration.findAll({
    where: {
      [Op.or]: [
        { userId: user.id },
        sqlWhere(fn("lower", col("EventRegistration.email")), "=", email),
      ],
    },
    include: [
      {
        model: db.ProviderEvent,
        required: true,
        include: [PROVIDER_INCLUDE],
      },
    ],
    order: [[literal('"EventRegistration"."created_at" DESC')]],
  });
  return registrations.map((registration) => {
    const plain = registration.toJSON();
    return {
      id: hashIdUtil.hashIdEncode(plain.id),
      status: plain.status,
      profession: plain.profession,
      createdAt: plain.createdAt,
      confirmationSentAt: plain.confirmationSentAt || null,
      event: plain.ProviderEvent
        ? serializeEvent(plain.ProviderEvent)
        : null,
    };
  }).filter((item) => item.event);
}

export async function cancelClientRegistration(registrationId, auth) {
  if (!auth?.id) {
    throw new AppError(401, "Unauthenticated", true, "Please sign in");
  }
  const user = await db.User.findByPk(auth.id, {
    attributes: ["id", "email"],
  });
  if (!user) {
    throw new AppError(404, "User not found", true, "User not found");
  }
  const transaction = await sequelize.transaction();
  try {
    const registration = await db.EventRegistration.findByPk(registrationId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!registration) {
      throw new AppError(
        404,
        "Registration not found",
        true,
        "Registration not found",
      );
    }
    const belongsToUser =
      Number(registration.userId) === Number(user.id) ||
      String(registration.email || "").toLowerCase() ===
        String(user.email || "").toLowerCase();
    if (!belongsToUser) {
      throw new AppError(403, "Forbidden", true, "Forbidden");
    }
    const event = await db.ProviderEvent.findByPk(registration.eventId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!event) {
      throw new AppError(404, "Event not found", true, "Event not found");
    }
    if (registration.status !== "cancelled") {
      await registration.update({ status: "cancelled" }, { transaction });
      await event.update(
        {
          registeredCount: Math.max(Number(event.registeredCount) - 1, 0),
        },
        { transaction },
      );
    }
    await transaction.commit();
    return serializeRegistration(registration);
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
}

/**
 * Authenticated join link (ADR-DESIGN-EVENTS-02 D1). The event link never
 * appears in public responses; this endpoint is the only in-product path to
 * it. Authorization mirrors cancelClientRegistration: the caller must hold a
 * confirmed registration for the event, matched by userId or by
 * case-insensitive email. The link is only released while the event is active
 * and inside the join window (24h before start through event end, matching
 * the client isLiveSoon window).
 */
const JOIN_WINDOW_MS = 24 * 60 * 60 * 1000;

export async function getEventJoinLink(eventId, auth) {
  if (!auth?.id) {
    throw new AppError(401, "Unauthenticated", true, "Please sign in");
  }
  const user = await db.User.findByPk(auth.id, {
    attributes: ["id", "email"],
  });
  if (!user) {
    throw new AppError(404, "User not found", true, "User not found");
  }
  const event = await db.ProviderEvent.findByPk(eventId);
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  const registration = await db.EventRegistration.findOne({
    where: {
      eventId,
      status: "confirmed",
      [Op.or]: [
        { userId: user.id },
        { email: { [Op.iLike]: String(user.email || "") } },
      ],
    },
  });
  if (!registration) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  if (event.status !== "active" || !event.eventLink) {
    throw new AppError(
      403,
      "Join link is not available for this event",
      true,
      "Join link is not available for this event",
    );
  }
  const now = Date.now();
  const start = eventStartUtc(event);
  const end = eventEndUtc(event);
  const withinWindow =
    start &&
    end &&
    now >= start.getTime() - JOIN_WINDOW_MS &&
    now <= end.getTime();
  if (!withinWindow) {
    throw new AppError(
      403,
      "Join link opens 24 hours before the session starts",
      true,
      "Join link opens 24 hours before the session starts",
    );
  }
  return { url: event.eventLink };
}

/**
 * Bulk CSV export of every registration across all events (admin only,
 * ADR-DESIGN-EVENTS-02 D7.3). Adds the event title column on top of the
 * per-event export columns.
 */
export async function exportAllRegistrationsCsv(access = {}) {
  if (!access.isAdmin) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  const rows = await db.EventRegistration.findAll({
    include: [
      {
        model: db.ProviderEvent,
        attributes: ["id", "title"],
        required: false,
      },
    ],
    order: [["createdAt", "DESC"]],
  });
  const header = [
    "Event",
    "Name",
    "Email",
    "Profession",
    "Status",
    "Registered at",
    "Confirmation sent at",
  ];
  const lines = [header.map(escapeCsv).join(",")];
  rows.forEach((registration) => {
    const plain = registration.toJSON();
    lines.push(
      [
        plain.ProviderEvent?.title || "",
        plain.name,
        plain.email,
        plain.profession,
        plain.status,
        plain.createdAt ? new Date(plain.createdAt).toISOString() : "",
        plain.confirmationSentAt
          ? new Date(plain.confirmationSentAt).toISOString()
          : "",
      ]
        .map(escapeCsv)
        .join(","),
    );
  });
  return lines.join("\r\n");
}

const eventRegistrationService = {
  listEventRegistrations,
  updateEventRegistration,
  exportEventRegistrationsCsv,
  exportAllRegistrationsCsv,
  listClientRegistrations,
  cancelClientRegistration,
  getEventJoinLink,
};

export default eventRegistrationService;
