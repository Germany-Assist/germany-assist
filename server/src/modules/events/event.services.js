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

function serialize(event) {
  const plain = event.toJSON ? event.toJSON() : event;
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

export async function createEvent(serviceProviderId, payload) {
  validateDates(payload);
  const event = await db.ProviderEvent.create({
    serviceProviderId,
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

export async function listProviderEvents(serviceProviderId, filters = {}) {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Number(filters.limit) || 20, 100);
  const where = { serviceProviderId };

  if (filters.status && filters.status !== "all") {
    where.status = filters.status;
  }
  if (filters.search) {
    where.title = { [Op.iLike]: `%${filters.search}%` };
  }

  const { rows, count } = await db.ProviderEvent.findAndCountAll({
    where,
    order: [["eventDate", "DESC"]],
    limit,
    offset: (page - 1) * limit,
  });

  const [active, completed, totalRegistrations] = await Promise.all([
    db.ProviderEvent.count({ where: { serviceProviderId, status: "active" } }),
    db.ProviderEvent.count({ where: { serviceProviderId, status: "completed" } }),
    db.ProviderEvent.sum("registeredCount", { where: { serviceProviderId } }),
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

export async function getProviderEvent(serviceProviderId, eventId) {
  const event = await db.ProviderEvent.findOne({
    where: { id: eventId, serviceProviderId },
  });
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  return serialize(event);
}

export async function updateEvent(serviceProviderId, eventId, payload) {
  const event = await db.ProviderEvent.findOne({
    where: { id: eventId, serviceProviderId },
  });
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
  return serialize(event);
}

export async function changeEventStatus(serviceProviderId, eventId, action) {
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
  const event = await db.ProviderEvent.findOne({
    where: { id: eventId, serviceProviderId },
  });
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  await event.update({ status: nextStatus });
  return serialize(event);
}

export async function listPublicEvents(filters = {}) {
  const events = await db.ProviderEvent.findAll({
    where: { status: "active" },
    order: [["eventDate", "ASC"]],
    limit: Math.min(Number(filters.limit) || 50, 100),
  });
  return events.map(serialize);
}

export async function getPublicEvent(eventId) {
  const event = await db.ProviderEvent.findOne({
    where: { id: eventId, status: "active" },
    include: [
      {
        model: db.ServiceProvider,
        attributes: ["id", "name", "image", "isVerified", "type"],
      },
    ],
  });
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  const serialized = serialize(event);
  return {
    ...serialized,
    host: event.ServiceProvider
      ? {
          id: hashIdUtil.hashIdEncode(event.ServiceProvider.id),
          name: event.ServiceProvider.name,
          image: event.ServiceProvider.image,
          isVerified: event.ServiceProvider.isVerified,
          type: event.ServiceProvider.type,
        }
      : null,
  };
}

const eventService = {
  createEvent,
  listProviderEvents,
  getProviderEvent,
  updateEvent,
  changeEventStatus,
  listPublicEvents,
  getPublicEvent,
};

export default eventService;
