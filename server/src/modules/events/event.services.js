import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { Op } from "sequelize";

const EDITABLE_FIELDS = [
  "title",
  "description",
  "thumbnail",
  "eventDate",
  "startTime",
  "timezone",
  "registrationDeadline",
  "eventLink",
  "capacity",
  "notes",
  "isRecorded",
];

const PROVIDER_INCLUDE = {
  model: db.ServiceProvider,
  attributes: ["id", "name", "image", "isVerified", "type"],
  required: false,
};

function serialize(event) {
  const plain = event.toJSON ? event.toJSON() : event;
  const provider = plain.ServiceProvider;
  const hostName = provider?.name || "Germany Assists";
  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    title: plain.title,
    description: plain.description,
    thumbnail: plain.thumbnail,
    eventDate: plain.eventDate,
    startTime: plain.startTime,
    timezone: plain.timezone,
    registrationDeadline: plain.registrationDeadline,
    eventLink: plain.eventLink,
    capacity: plain.capacity,
    registeredCount: plain.registeredCount,
    notes: plain.notes,
    price: 0,
    isRecorded: plain.isRecorded,
    status: plain.status,
    hostName,
    host: provider
      ? {
          id: hashIdUtil.hashIdEncode(provider.id),
          name: provider.name,
          image: provider.image,
          isVerified: provider.isVerified,
          type: provider.type,
        }
      : {
          id: null,
          name: "Germany Assists",
          image: null,
          isVerified: true,
          type: "platform",
        },
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
}

function validateDates({ eventDate, registrationDeadline }) {
  const start = new Date(`${eventDate}T00:00:00Z`);
  const deadline = new Date(`${registrationDeadline}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) {
    throw new AppError(422, "Invalid event date", true, "Invalid event date");
  }
  if (Number.isNaN(deadline.getTime())) {
    throw new AppError(
      422,
      "Invalid registration deadline",
      true,
      "Invalid registration deadline",
    );
  }
  if (deadline > start) {
    throw new AppError(
      422,
      "Registration deadline must be on or before the event date",
      true,
      "Registration deadline must be on or before the event date",
    );
  }
}

export async function createEvent(createdByUserId, payload) {
  validateDates(payload);
  const event = await db.ProviderEvent.create({
    createdByUserId,
    serviceProviderId: null,
    title: payload.title,
    description: payload.description,
    thumbnail: payload.thumbnail || null,
    eventDate: payload.eventDate,
    startTime: payload.startTime,
    timezone: payload.timezone || "Europe/Berlin",
    registrationDeadline: payload.registrationDeadline,
    eventLink: payload.eventLink,
    capacity: payload.capacity,
    notes: payload.notes || null,
    isRecorded: payload.isRecorded !== false,
  });
  return serialize(event);
}

export async function listEvents(filters = {}) {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Number(filters.limit) || 20, 100);
  const where = {};

  if (filters.status && filters.status !== "all") {
    where.status = filters.status;
  }
  if (filters.search) {
    where.title = { [Op.iLike]: `%${filters.search}%` };
  }

  const { rows, count } = await db.ProviderEvent.findAndCountAll({
    where,
    include: [PROVIDER_INCLUDE],
    order: [["eventDate", "DESC"]],
    limit,
    offset: (page - 1) * limit,
  });

  const [active, completed, totalRegistrations] = await Promise.all([
    db.ProviderEvent.count({ where: { status: "active" } }),
    db.ProviderEvent.count({ where: { status: "completed" } }),
    db.ProviderEvent.sum("registeredCount"),
  ]);

  return {
    data: rows.map(serialize),
    stats: {
      active,
      completed,
      totalRegistrations: totalRegistrations || 0,
    },
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 1,
    },
  };
}

export async function listProviderEvents(filters = {}) {
  return listEvents(filters);
}

export async function getEvent(eventId) {
  const event = await db.ProviderEvent.findByPk(eventId, {
    include: [PROVIDER_INCLUDE],
  });
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  return serialize(event);
}

export async function updateEvent(eventId, payload) {
  const event = await db.ProviderEvent.findByPk(eventId);
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  if (["cancelled", "archived"].includes(event.status)) {
    throw new AppError(
      409,
      "Cancelled or archived events cannot be edited",
      true,
      "Cancelled or archived events cannot be edited",
    );
  }

  const updates = {};
  EDITABLE_FIELDS.forEach((field) => {
    if (payload[field] !== undefined) updates[field] = payload[field];
  });
  validateDates({
    eventDate: updates.eventDate ?? event.eventDate,
    registrationDeadline:
      updates.registrationDeadline ?? event.registrationDeadline,
  });

  await event.update(updates);
  return getEvent(eventId);
}

export async function changeEventStatus(eventId, action) {
  const allowed = {
    cancel: "cancelled",
    archive: "archived",
    complete: "completed",
    activate: "active",
  };
  const nextStatus = allowed[action];
  if (!nextStatus) {
    throw new AppError(422, "Invalid event action", true, "Invalid event action");
  }
  const event = await db.ProviderEvent.findByPk(eventId);
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  await event.update({ status: nextStatus });
  return getEvent(eventId);
}

export async function listPublicEvents(filters = {}) {
  const events = await db.ProviderEvent.findAll({
    where: { status: "active" },
    include: [PROVIDER_INCLUDE],
    order: [["eventDate", "ASC"]],
    limit: Math.min(Number(filters.limit) || 50, 100),
  });
  return events.map(serialize);
}

export async function getPublicEvent(eventId) {
  const event = await db.ProviderEvent.findOne({
    where: { id: eventId, status: "active" },
    include: [PROVIDER_INCLUDE],
  });
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  return serialize(event);
}

const eventService = {
  createEvent,
  listEvents,
  listProviderEvents,
  getEvent,
  updateEvent,
  changeEventStatus,
  listPublicEvents,
  getPublicEvent,
};

export default eventService;
