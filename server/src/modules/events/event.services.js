import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { Op, fn, col } from "sequelize";
import { sequelize } from "../../configs/database.js";
import { NODE_ENV } from "../../configs/serverConfig.js";
import { errorLogger } from "../../utils/loggers.js";
import emailQueue from "../../jobs/queues/email.queue.js";
import eventRegistrationTemplate from "../../services/email/templates/eventRegistrationTemplate.js";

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
  "recordingUrl",
];

/* Untouched optional inputs arrive as empty strings from the provider and
 * admin forms. Clearing them must not overwrite the stored value with "". */
const CLEARABLE_OPTIONAL_FIELDS = new Set([
  "thumbnail",
  "notes",
  "recordingUrl",
]);

const PROVIDER_INCLUDE = {
  model: db.ServiceProvider,
  attributes: ["id", "name", "image", "isVerified", "type"],
  required: false,
};

function serialize(
  event,
  { includeLink = false, viewerProviderId = null, canManage = null } = {},
) {
  const plain = event.toJSON ? event.toJSON() : event;
  const provider = plain.ServiceProvider;
  const hostName = provider?.name || "Germany Assists";
  const isOwner =
    viewerProviderId !== null &&
    viewerProviderId !== undefined &&
    plain.serviceProviderId !== null &&
    plain.serviceProviderId !== undefined &&
    Number(plain.serviceProviderId) === Number(viewerProviderId);
  const manageable = canManage === null ? isOwner : Boolean(canManage);
  const deadlinePassed =
    new Date(`${plain.registrationDeadline}T23:59:59Z`).getTime() < Date.now();
  const spotsLeft = Math.max(
    Number(plain.capacity) - Number(plain.registeredCount),
    0,
  );
  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    title: plain.title,
    description: plain.description,
    thumbnail: plain.thumbnail,
    eventDate: plain.eventDate,
    startTime: plain.startTime,
    timezone: plain.timezone,
    registrationDeadline: plain.registrationDeadline,
    ...(includeLink || isOwner ? { eventLink: plain.eventLink } : {}),
    recordingUrl: plain.recordingPublishedAt ? plain.recordingUrl : null,
    recordingPublishedAt: plain.recordingPublishedAt || null,
    capacity: plain.capacity,
    registeredCount: plain.registeredCount,
    spotsLeft,
    registrationOpen:
      plain.status === "active" && !deadlinePassed && spotsLeft > 0,
    notes: plain.notes,
    price: 0,
    isRecorded: plain.isRecorded,
    status: plain.status,
    hostName,
    isOwner,
    canManage: manageable,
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

export async function createEvent(
  createdByUserId,
  payload,
  serviceProviderId = null,
) {
  validateDates(payload);
  if (serviceProviderId) {
    const provider = await db.ServiceProvider.findByPk(serviceProviderId, {
      attributes: ["id"],
    });
    if (!provider) {
      throw new AppError(
        404,
        "Service provider not found",
        true,
        "Service provider not found",
      );
    }
  }
  const event = await db.ProviderEvent.create({
    createdByUserId,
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
    isRecorded: true,
    recordingUrl: payload.recordingUrl || null,
    recordingPublishedAt: payload.recordingUrl ? new Date() : null,
  });
  return getEvent(event.id, {
    includeLink: true,
    viewerProviderId: serviceProviderId,
    canManage: serviceProviderId !== null ? true : null,
  });
}

export async function listEvents(filters = {}, options = {}) {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Number(filters.limit) || 20, 100);
  const where = {};

  if (filters.status && filters.status !== "all") {
    where.status = filters.status;
  }
  if (filters.search) {
    where.title = { [Op.iLike]: `%${filters.search}%` };
  }
  if (filters.serviceProviderId) {
    where[Op.or] = [
      { serviceProviderId: filters.serviceProviderId },
      { serviceProviderId: null },
    ];
  }
  if (filters.past === "true") {
    const today = new Date().toISOString().slice(0, 10);
    where[Op.and] = [
      ...(where[Op.and] || []),
      {
        [Op.or]: [
          { status: "completed" },
          { eventDate: { [Op.lt]: today } },
        ],
      },
    ];
  }

  const { rows, count } = await db.ProviderEvent.findAndCountAll({
    where,
    include: [PROVIDER_INCLUDE],
    order: [["eventDate", "DESC"]],
    limit,
    offset: (page - 1) * limit,
  });

  const baseWhere = {};
  if (filters.serviceProviderId) {
    baseWhere[Op.or] = [
      { serviceProviderId: filters.serviceProviderId },
      { serviceProviderId: null },
    ];
  }
  if (filters.search) {
    baseWhere.title = { [Op.iLike]: `%${filters.search}%` };
  }
  const statusRows = await db.ProviderEvent.findAll({
    attributes: ["status", [fn("COUNT", col("id")), "count"]],
    where: baseWhere,
    group: ["status"],
    raw: true,
  });
  const counts = {
    all: 0,
    active: 0,
    completed: 0,
    cancelled: 0,
    archived: 0,
  };
  statusRows.forEach((row) => {
    const total = Number(row.count) || 0;
    counts.all += total;
    if (Object.prototype.hasOwnProperty.call(counts, row.status)) {
      counts[row.status] = total;
    }
  });

  const providerScope = filters.serviceProviderId || null;
  const statsWhere = providerScope
    ? {
        [Op.or]: [
          { serviceProviderId: providerScope },
          { serviceProviderId: null },
        ],
      }
    : {};

  const summarizeScope = async (scopeWhere) => {
    const [scopeStatusRows, registrations] = await Promise.all([
      db.ProviderEvent.findAll({
        attributes: ["status", [fn("COUNT", col("id")), "count"]],
        where: scopeWhere,
        group: ["status"],
        raw: true,
      }),
      db.ProviderEvent.sum("registeredCount", { where: scopeWhere }),
    ]);
    const result = {
      active: 0,
      completed: 0,
      cancelled: 0,
      archived: 0,
      total: 0,
      totalRegistrations: Number(registrations) || 0,
    };
    scopeStatusRows.forEach((row) => {
      const total = Number(row.count) || 0;
      result.total += total;
      if (Object.prototype.hasOwnProperty.call(result, row.status)) {
        result[row.status] = total;
      }
    });
    return result;
  };

  const [active, completed, totalRegistrations, ownStats, platformStats] =
    await Promise.all([
      db.ProviderEvent.count({ where: { ...statsWhere, status: "active" } }),
      db.ProviderEvent.count({ where: { ...statsWhere, status: "completed" } }),
      db.ProviderEvent.sum("registeredCount", { where: statsWhere }),
      providerScope
        ? summarizeScope({ serviceProviderId: providerScope })
        : Promise.resolve(null),
      providerScope
        ? summarizeScope({ serviceProviderId: null })
        : Promise.resolve(null),
    ]);

  const stats = {
    active,
    completed,
    totalRegistrations: totalRegistrations || 0,
  };
  if (providerScope) {
    // Backwards-compatible combined totals above; provider listings also get
    // an explicit own/platform breakdown so the portal never shows platform
    // registrations as if they belonged to the provider's own events.
    stats.own = ownStats;
    stats.platform = platformStats;
  }

  return {
    data: rows.map((row) => {
      const plain = row.toJSON ? row.toJSON() : row;
      const isOwner =
        options.viewerProviderId !== null &&
        options.viewerProviderId !== undefined &&
        plain.serviceProviderId !== null &&
        plain.serviceProviderId !== undefined &&
        Number(plain.serviceProviderId) === Number(options.viewerProviderId);
      return serialize(row, {
        ...options,
        includeLink:
          Boolean(options.includeLink) ||
          (options.viewerProviderId !== null &&
            options.viewerProviderId !== undefined &&
            isOwner),
      });
    }),
    stats,
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 1,
      counts,
    },
  };
}

export async function listProviderEvents(filters = {}, serviceProviderId = null) {
  return listEvents(
    serviceProviderId
      ? { ...filters, serviceProviderId }
      : filters,
    serviceProviderId ? { viewerProviderId: serviceProviderId } : {},
  );
}

export async function getEvent(eventId, options = {}) {
  const event = await db.ProviderEvent.findByPk(eventId, {
    include: [PROVIDER_INCLUDE],
  });
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  return serialize(event, options);
}

export async function updateEvent(
  eventId,
  payload,
  { serviceProviderId = null } = {},
) {
  const event = await db.ProviderEvent.findByPk(eventId);
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  if (
    serviceProviderId !== null &&
    Number(event.serviceProviderId) !== Number(serviceProviderId)
  ) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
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
    if (payload[field] === undefined) return;
    let value = payload[field];
    if (typeof value === "string" && value.trim() === "") {
      if (CLEARABLE_OPTIONAL_FIELDS.has(field)) value = null;
      // Empty required/derived fields keep their stored value; the validators
      // reject them before this service is reached.
      else return;
    }
    if (field === "timezone" && value === null) return;
    updates[field] = value;
  });
  if (updates.recordingUrl) {
    updates.recordingPublishedAt = new Date();
  } else if ("recordingUrl" in updates && !updates.recordingUrl) {
    updates.recordingPublishedAt = null;
  }
  if (updates.isRecorded === false) {
    throw new AppError(
      422,
      "All sessions are recorded; this cannot be turned off",
      true,
      "Recording is mandatory",
    );
  }
  validateDates({
    eventDate: updates.eventDate ?? event.eventDate,
    registrationDeadline:
      updates.registrationDeadline ?? event.registrationDeadline,
  });

  await event.update(updates);
  return getEvent(eventId, {
    includeLink: true,
    viewerProviderId: serviceProviderId,
    canManage: serviceProviderId !== null ? true : null,
  });
}

export async function changeEventStatus(
  eventId,
  action,
  { serviceProviderId = null } = {},
) {
  const actionStatus = {
    cancel: "cancelled",
    archive: "archived",
    complete: "completed",
    activate: "active",
  };
  const nextStatus = actionStatus[action];
  if (!nextStatus) {
    throw new AppError(422, "Invalid event action", true, "Invalid event action");
  }
  const event = await db.ProviderEvent.findByPk(eventId);
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  if (
    serviceProviderId !== null &&
    Number(event.serviceProviderId) !== Number(serviceProviderId)
  ) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }

  // Providers manage their own events up to completion/archival. Reactivating
  // an event is an admin-only recovery action; providers cannot reopen events
  // that are cancelled, completed or archived.
  const providerTransitions = {
    active: { complete: "completed", cancel: "cancelled" },
    completed: { archive: "archived" },
    cancelled: { archive: "archived" },
    archived: {},
  };
  const adminTransitions = {
    active: {
      complete: "completed",
      cancel: "cancelled",
      archive: "archived",
    },
    completed: { archive: "archived" },
    cancelled: { archive: "archived", activate: "active" },
    archived: { activate: "active" },
  };
  const isProviderScope = serviceProviderId !== null;
  const transitions = isProviderScope
    ? providerTransitions
    : adminTransitions;
  const allowedFromCurrent = transitions[event.status] || {};
  if (allowedFromCurrent[action] !== nextStatus) {
    throw new AppError(
      409,
      `Cannot ${action} an event that is ${event.status}`,
      true,
      `Cannot ${action} an event that is ${event.status}`,
    );
  }

  await event.update({ status: nextStatus });
  return getEvent(eventId, {
    includeLink: true,
    viewerProviderId: serviceProviderId,
    canManage: serviceProviderId !== null ? true : null,
  });
}

export async function listPublicEvents(filters = {}) {
  const today = new Date().toISOString().slice(0, 10);
  const events = await db.ProviderEvent.findAll({
    where: {
      status: "active",
      eventDate: { [Op.gte]: today },
    },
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

async function sendRegistrationConfirmation(event, registration) {
  if (NODE_ENV === "test") return false;
  try {
    const html = eventRegistrationTemplate({
      name: registration.name,
      eventTitle: event.title,
      eventDate: new Date(`${event.eventDate}T00:00:00Z`).toLocaleDateString(
        "en-GB",
        { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" },
      ),
      startTime: event.startTime,
      timezone: event.timezone,
      eventLink: event.eventLink,
      notes: event.notes,
    });
    await emailQueue.add("sendEmail", {
      to: registration.email,
      subject: `You're registered: ${event.title}`,
      html,
    });
    await registration.update({ confirmationSentAt: new Date() });
    return true;
  } catch (error) {
    errorLogger(error);
    return false;
  }
}

export async function registerForEvent(eventId, payload = {}, authUser = null) {
  const transaction = await sequelize.transaction();
  try {
    const event = await db.ProviderEvent.findByPk(eventId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!event) {
      throw new AppError(404, "Event not found", true, "Event not found");
    }
    if (event.status !== "active") {
      throw new AppError(
        409,
        "Registration is closed for this event",
        true,
        "Registration is closed for this event",
      );
    }
    const deadlineEnd = new Date(`${event.registrationDeadline}T23:59:59Z`);
    if (deadlineEnd.getTime() < Date.now()) {
      throw new AppError(
        409,
        "The registration deadline has passed",
        true,
        "The registration deadline has passed",
      );
    }

    let name;
    let email;
    let profession = null;
    let userId = null;

    if (authUser?.id) {
      const isProviderRole = [
        "service_provider_root",
        "service_provider_rep",
      ].includes(authUser.role);
      if (
        isProviderRole &&
        event.serviceProviderId &&
        Number(authUser.relatedId) === Number(event.serviceProviderId)
      ) {
        throw new AppError(
          409,
          "You cannot register for your own event",
          true,
          "You cannot register for your own event",
        );
      }
      const user = await db.User.findByPk(authUser.id, { transaction });
      if (!user) {
        throw new AppError(404, "User not found", true, "User not found");
      }
      userId = user.id;
      name =
        [user.firstName, user.lastName].filter(Boolean).join(" ") ||
        user.email;
      email = String(user.email).toLowerCase();
      if (payload.profession) {
        profession = String(payload.profession).trim().slice(0, 120) || null;
      }
    } else {
      name = String(payload.name || "").trim();
      email = String(payload.email || "").trim().toLowerCase();
      profession = String(payload.profession || "").trim().slice(0, 120);
      if (name.length < 2) {
        throw new AppError(422, "Your name is required", true, "Your name is required");
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new AppError(
          422,
          "A valid email address is required",
          true,
          "A valid email address is required",
        );
      }
      if (profession.length < 2) {
        throw new AppError(
          422,
          "Your profession is required",
          true,
          "Your profession is required",
        );
      }
    }

    const existing = await db.EventRegistration.findOne({
      where: { eventId, email },
      transaction,
    });
    if (existing) {
      await transaction.commit();
      if (!existing.confirmationSentAt) {
        await sendRegistrationConfirmation(event, existing);
      }
      // Never echo the stored registrant's personal details back to a
      // caller who only supplied the email address.
      return {
        success: true,
        alreadyRegistered: true,
        email,
      };
    }

    if (Number(event.registeredCount) >= Number(event.capacity)) {
      throw new AppError(409, "This event is full", true, "This event is full");
    }

    const registration = await db.EventRegistration.create(
      {
        eventId,
        userId,
        name,
        email,
        profession,
        status: "confirmed",
      },
      { transaction },
    );
    await event.update(
      { registeredCount: Number(event.registeredCount) + 1 },
      { transaction },
    );
    await transaction.commit();

    const emailQueued = await sendRegistrationConfirmation(event, registration);
    return {
      success: true,
      alreadyRegistered: false,
      email,
      emailQueued,
      registration: {
        id: hashIdUtil.hashIdEncode(registration.id),
        name: registration.name,
        email: registration.email,
        profession: registration.profession,
      },
    };
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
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
  registerForEvent,
};

export default eventService;
