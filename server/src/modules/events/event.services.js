import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { Op, fn, col } from "sequelize";
import { sequelize } from "../../configs/database.js";
import { errorLogger } from "../../utils/loggers.js";
import { v4 as uuid } from "uuid";
import sharp from "sharp";
import s3Utils from "../../configs/s3Configs.js";
import eventEmailService from "./eventEmail.service.js";
import socketNotificationServices from "../../sockets/services/notificationService.js";
import {
  EVENT_THUMBNAIL_MAX_BYTES,
  EVENT_THUMBNAIL_PREFIX,
  MAX_EVENT_ATTENDEES,
  effectiveEventCapacity,
} from "./event.constants.js";
import {
  DEFAULT_EVENT_TIMEZONE,
  PLATFORM_HOST_NAME,
  defaultEndTime,
  eventEndUtc,
  eventStartUtc,
  isDeadlinePassed,
  isValidTimeZone,
  isValidTimeRange,
  registrationDeadlineUtc,
  resolveTimeZone,
  todayInTimeZone,
} from "./eventTime.util.js";

const EDITABLE_FIELDS = [
  "title",
  "description",
  "thumbnail",
  "eventDate",
  "startTime",
  "endTime",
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

const UPDATE_NOTIFICATION_FIELDS = [
  "eventDate",
  "startTime",
  "endTime",
  "timezone",
  "eventLink",
  "notes",
];

const PROVIDER_INCLUDE = {
  model: db.ServiceProvider,
  attributes: ["id", "name", "image", "isVerified", "type"],
  required: false,
};

function validateTimeZone(timeZone) {
  if (!isValidTimeZone(timeZone)) {
    throw new AppError(
      422,
      "Timezone must be a valid IANA timezone (for example Europe/Berlin)",
      true,
      "Invalid timezone",
    );
  }
}

function validateEndTime(startTime, endTime) {
  const effectiveEndTime = endTime || defaultEndTime(startTime);
  if (!isValidTimeRange(startTime, effectiveEndTime)) {
    throw new AppError(
      422,
      "End time must be after the start time and cannot cross midnight",
      true,
      "End time must be after the start time and cannot cross midnight",
    );
  }
}

const ALLOWED_THUMBNAIL_TYPES = new Set(["jpeg", "png", "webp"]);

export async function uploadEventThumbnail(file) {
  if (!file?.buffer?.length) {
    throw new AppError(422, "Choose an image to upload", true, "Choose an image to upload");
  }
  if (file.buffer.length > EVENT_THUMBNAIL_MAX_BYTES) {
    throw new AppError(
      413,
      "Event image must be 5 MB or smaller",
      true,
      "Event image must be 5 MB or smaller",
    );
  }
  if (!/^image\/(jpeg|png|webp)$/i.test(String(file.mimetype || ""))) {
    throw new AppError(
      422,
      "Event image must be a JPG, PNG or WebP image",
      true,
      "Event image must be a JPG, PNG or WebP image",
    );
  }

  let imageBuffer;
  try {
    const image = sharp(file.buffer, { failOn: "error" });
    const metadata = await image.metadata();
    if (!ALLOWED_THUMBNAIL_TYPES.has(String(metadata.format || ""))) {
      throw new Error("Unsupported image format");
    }
    imageBuffer = await image
      .rotate()
      .resize(1200, 900, { fit: "cover", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new AppError(
      422,
      "Event image must be a valid JPG, PNG or WebP image",
      true,
      "Event image must be a valid JPG, PNG or WebP image",
    );
  }

  const key = `${EVENT_THUMBNAIL_PREFIX}/${uuid()}.webp`;
  await s3Utils.uploadFilesToS3([
    { key, buffer: imageBuffer, contentType: "image/webp" },
  ]);
  return { url: s3Utils.publicMediaUrl(key), key };
}

export function serializeEvent(
  event,
  { includeLink = false, viewerProviderId = null, canManage = null } = {},
) {
  const plain = event.toJSON ? event.toJSON() : event;
  const provider = plain.ServiceProvider;
  const hostName = provider?.name || PLATFORM_HOST_NAME;
  const isOwner =
    viewerProviderId !== null &&
    viewerProviderId !== undefined &&
    plain.serviceProviderId !== null &&
    plain.serviceProviderId !== undefined &&
    Number(plain.serviceProviderId) === Number(viewerProviderId);
  const manageable = canManage === null ? isOwner : Boolean(canManage);
  const endTime = plain.endTime || defaultEndTime(plain.startTime);
  const timezone = plain.timezone || DEFAULT_EVENT_TIMEZONE;
  const deadlineUtc = registrationDeadlineUtc({ ...plain, timezone });
  const deadlinePassed = deadlineUtc
    ? deadlineUtc.getTime() < Date.now()
    : true;
  const capacity = effectiveEventCapacity(plain.capacity);
  const spotsLeft = Math.max(
    capacity - Number(plain.registeredCount),
    0,
  );
  const startUtc = eventStartUtc({ ...plain, timezone, endTime });
  const endUtc = eventEndUtc({ ...plain, timezone, endTime });
  const recordingAvailable = Boolean(
    plain.recordingPublishedAt && plain.recordingUrl,
  );
  const registrationOpen =
    plain.status === "active" && !deadlinePassed && spotsLeft > 0;
  let registrationClosedReason = null;
  if (plain.status !== "active") registrationClosedReason = plain.status;
  else if (deadlinePassed) registrationClosedReason = "deadline";
  else if (spotsLeft <= 0) registrationClosedReason = "full";

  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    title: plain.title,
    description: plain.description,
    thumbnail: plain.thumbnail,
    eventDate: plain.eventDate,
    startTime: plain.startTime,
    endTime,
    timezone,
    registrationDeadline: plain.registrationDeadline,
    ...(includeLink || isOwner ? { eventLink: plain.eventLink } : {}),
    recordingUrl: recordingAvailable ? plain.recordingUrl : null,
    recordingPublishedAt: plain.recordingPublishedAt || null,
    recordingAvailable,
    capacity,
    registeredCount: plain.registeredCount,
    spotsLeft,
    registrationOpen,
    registrationClosedReason,
    registrationClosesAt: deadlineUtc ? deadlineUtc.toISOString() : null,
    eventStartAt: startUtc ? startUtc.toISOString() : null,
    eventEndAt: endUtc ? endUtc.toISOString() : null,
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
          image: s3Utils.stableDisplayImageUrl(provider.image),
          isVerified: provider.isVerified,
          type: provider.type,
        }
      : {
          id: null,
          name: PLATFORM_HOST_NAME,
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
  const timezone = payload.timezone || DEFAULT_EVENT_TIMEZONE;
  validateTimeZone(timezone);
  validateEndTime(payload.startTime, payload.endTime);
  const capacity = Number(payload.capacity);
  if (
    !Number.isInteger(capacity) ||
    capacity < 1 ||
    capacity > MAX_EVENT_ATTENDEES
  ) {
    throw new AppError(
      422,
      `Capacity must be a whole number between 1 and ${MAX_EVENT_ATTENDEES}`,
      true,
      `Capacity must be a whole number between 1 and ${MAX_EVENT_ATTENDEES}`,
    );
  }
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
    endTime: payload.endTime || null,
    timezone,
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

function todayUtcDate() {
  return new Date().toISOString().slice(0, 10);
}

function searchCondition(search, hostProviderIds = []) {
  const conditions = [
    { title: { [Op.iLike]: `%${search}%` } },
    { description: { [Op.iLike]: `%${search}%` } },
  ];
  if (hostProviderIds.length > 0) {
    conditions.push({ serviceProviderId: { [Op.in]: hostProviderIds } });
  }
  return { [Op.or]: conditions };
}

// Search by host name via a provider-id subquery instead of joining
// ServiceProvider, so the list, status-count and stats queries stay simple and
// do not duplicate rows.
async function matchingHostProviderIds(search) {
  const providers = await db.ServiceProvider.findAll({
    attributes: ["id"],
    where: { name: { [Op.iLike]: `%${search}%` } },
    raw: true,
  });
  return providers.map((provider) => provider.id);
}

// Events that need someone to look at them: active with a past event date or
// past registration deadline, or completed without a recording URL (null or
// empty string).
function needsAttentionCondition(today) {
  return {
    [Op.or]: [
      { status: "active", eventDate: { [Op.lt]: today } },
      { status: "active", registrationDeadline: { [Op.lt]: today } },
      {
        status: "completed",
        [Op.or]: [{ recordingUrl: null }, { recordingUrl: "" }],
      },
    ],
  };
}

// Completed events whose recording URL or publish timestamp is still missing.
// Matches the summary-strip recordingsPending stat (ADR-ENG-EVENTS-RECORDING-01 D4.2).
function recordingsPendingCondition() {
  return {
    status: "completed",
    [Op.or]: [
      { recordingUrl: null },
      { recordingUrl: "" },
      { recordingPublishedAt: null },
    ],
  };
}

function scopeCondition(filters, target) {
  const providerId = filters.serviceProviderId;
  const hasProvider = providerId !== null && providerId !== undefined;
  if (filters.scope === "own" && hasProvider) {
    target.serviceProviderId = providerId;
  } else if (filters.scope === "platform") {
    target.serviceProviderId = null;
  } else if (hasProvider) {
    target[Op.or] = [
      { serviceProviderId: providerId },
      { serviceProviderId: null },
    ];
  }
  return target;
}

export async function listEvents(filters = {}, options = {}) {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Math.max(Number(filters.limit) || 20, 1), 100);
  const includeStats = String(filters.includeStats) !== "false";
  const search = String(filters.search || "").trim();
  const today = todayUtcDate();
  const where = scopeCondition(filters, {});
  const and = [];
  const isProviderListing =
    filters.serviceProviderId !== null &&
    filters.serviceProviderId !== undefined;

  if (filters.status && filters.status !== "all") {
    where.status = filters.status;
  }
  // Host scope is an admin filter. Provider listings always keep their own +
  // platform scope, so `host` is ignored whenever a provider id is attached.
  if (!isProviderListing) {
    if (filters.host === "platform") {
      where.serviceProviderId = null;
    } else if (filters.host === "provider") {
      where.serviceProviderId = { [Op.ne]: null };
    }
  }
  let searchWhere = null;
  if (search) {
    const hostProviderIds = await matchingHostProviderIds(search);
    searchWhere = searchCondition(search, hostProviderIds);
    and.push(searchWhere);
  }
  if (filters.recorded === "true") {
    and.push(
      { recordingUrl: { [Op.ne]: null } },
      { recordingPublishedAt: { [Op.ne]: null } },
    );
  } else if (filters.recorded === "false") {
    and.push({
      [Op.or]: [{ recordingUrl: null }, { recordingPublishedAt: null }],
    });
  }
  if (filters.when === "upcoming") {
    and.push({ eventDate: { [Op.gte]: today } });
  } else if (filters.when === "past") {
    and.push({ eventDate: { [Op.lt]: today } });
  }
  if (filters.needsAttention === "true") {
    and.push(needsAttentionCondition(today));
  }
  // Dedicated recordings-pending segment (ADR-ENG-EVENTS-RECORDING-01 D4.2).
  if (filters.recordingsPending === "true") {
    and.push(recordingsPendingCondition());
  }
  if (filters.past === "true") {
    const explicitStatus =
      filters.status && filters.status !== "all" ? filters.status : null;
    if (!explicitStatus) {
      where.status = { [Op.notIn]: ["cancelled", "archived"] };
    }
    and.push({
      [Op.or]: [{ status: "completed" }, { eventDate: { [Op.lt]: today } }],
    });
  }
  if (and.length) where[Op.and] = and;

  // Active and upcoming lists show the soonest session first; past, completed,
  // cancelled, archived and default lists show the newest first.
  const ascending =
    filters.when !== "past" &&
    filters.past !== "true" &&
    (filters.status === "active" || filters.when === "upcoming");
  const order = [
    ["eventDate", ascending ? "ASC" : "DESC"],
    ["startTime", ascending ? "ASC" : "DESC"],
  ];

  const { rows, count } = await db.ProviderEvent.findAndCountAll({
    where,
    include: [PROVIDER_INCLUDE],
    order,
    limit,
    offset: (page - 1) * limit,
  });

  let counts;
  let stats = null;
  if (includeStats) {
    const baseWhere = scopeCondition(filters, {});
    const baseAnd = [];
    if (!isProviderListing) {
      if (filters.host === "platform") {
        baseWhere.serviceProviderId = null;
      } else if (filters.host === "provider") {
        baseWhere.serviceProviderId = { [Op.ne]: null };
      }
    }
    if (searchWhere) baseAnd.push(searchWhere);
    if (filters.when === "upcoming") {
      baseAnd.push({ eventDate: { [Op.gte]: today } });
    } else if (filters.when === "past") {
      baseAnd.push({ eventDate: { [Op.lt]: today } });
    }
    if (filters.needsAttention === "true") {
      baseAnd.push(needsAttentionCondition(today));
    }
    if (filters.recordingsPending === "true") {
      baseAnd.push(recordingsPendingCondition());
    }
    if (baseAnd.length) baseWhere[Op.and] = baseAnd;
    const statusRows = await db.ProviderEvent.findAll({
      attributes: ["status", [fn("COUNT", col("id")), "count"]],
      where: baseWhere,
      group: ["status"],
      raw: true,
    });
    counts = {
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

    const providerId = filters.serviceProviderId;
    const hasProvider = providerId !== null && providerId !== undefined;
    const statsWhere =
      filters.scope === "own" && hasProvider
        ? { serviceProviderId: providerId }
        : filters.scope === "platform"
          ? { serviceProviderId: null }
          : hasProvider
            ? {
                [Op.or]: [
                  { serviceProviderId: providerId },
                  { serviceProviderId: null },
                ],
              }
            : {};

    const mergeStatsWhere = (condition) =>
      filters.scope === "platform" || hasProvider
        ? { [Op.and]: [statsWhere, condition] }
        : condition;

    const openWhere = mergeStatsWhere({
      status: "active",
      eventDate: { [Op.gte]: today },
      registrationDeadline: { [Op.gte]: today },
      [Op.and]: [
        sequelize.where(col("registered_count"), Op.lt, col("capacity")),
      ],
    });
    const attentionWhere = mergeStatsWhere(needsAttentionCondition(today));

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

    const [
      active,
      completed,
      totalRegistrations,
      open,
      needsAttention,
      upcoming,
      recordingsPending,
      fillRegistered,
      fillCapacity,
      ownStats,
      platformStats,
    ] = await Promise.all([
      db.ProviderEvent.count({
        where: { ...statsWhere, status: "active" },
      }),
      db.ProviderEvent.count({
        where: { ...statsWhere, status: "completed" },
      }),
      db.ProviderEvent.sum("registeredCount", { where: statsWhere }),
      db.ProviderEvent.count({ where: openWhere }),
      db.ProviderEvent.count({ where: attentionWhere }),
      // Upcoming = active events on today or later (admin summary strip,
      // ADR-DESIGN-EVENTS-02 D7.4). All derived from existing columns.
      db.ProviderEvent.count({
        where: {
          ...statsWhere,
          status: "active",
          eventDate: { [Op.gte]: today },
        },
      }),
      db.ProviderEvent.count({
        where: {
          ...statsWhere,
          status: "completed",
          [Op.and]: [
            {
              [Op.or]: [
                { recordingUrl: null },
                { recordingUrl: "" },
                { recordingPublishedAt: null },
              ],
            },
          ],
        },
      }),
      db.ProviderEvent.sum("registeredCount", {
        where: { ...statsWhere, status: { [Op.in]: ["active", "completed"] } },
      }),
      db.ProviderEvent.sum("capacity", {
        where: { ...statsWhere, status: { [Op.in]: ["active", "completed"] } },
      }),
      hasProvider
        ? summarizeScope({ serviceProviderId: providerId })
        : Promise.resolve(null),
      hasProvider
        ? summarizeScope({ serviceProviderId: null })
        : Promise.resolve(null),
    ]);

    const fillCapacityNumber = Number(fillCapacity) || 0;
    stats = {
      active,
      completed,
      open,
      needsAttention,
      upcoming,
      recordingsPending,
      fillRate:
        fillCapacityNumber > 0
          ? Math.min(
              100,
              Math.round(((Number(fillRegistered) || 0) / fillCapacityNumber) * 100),
            )
          : 0,
      totalRegistrations: totalRegistrations || 0,
    };
    if (hasProvider) {
      // Backwards-compatible combined totals above; provider listings also get
      // an explicit own/platform breakdown so the portal never shows platform
      // registrations as if they belonged to the provider's own events.
      stats.own = ownStats;
      stats.platform = platformStats;
    }
  }

  return {
    data: rows.map((row) => serializeEvent(row, options)),
    stats,
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 1,
      ...(includeStats ? { counts } : {}),
    },
  };
}

export async function listProviderEvents(filters = {}, serviceProviderId = null) {
  // Providers always keep their own + platform scope; the admin-only `host`
  // filter is stripped so it cannot narrow or widen that scope.
  const providerFilters = { ...filters };
  delete providerFilters.host;
  return listEvents(
    serviceProviderId
      ? { ...providerFilters, serviceProviderId }
      : providerFilters,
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
  return serializeEvent(event, options);
}

async function notifyConfirmedRegistrations(event, notifier) {
  try {
    const registrations = await db.EventRegistration.findAll({
      where: { eventId: event.id, status: "confirmed" },
    });
    if (registrations.length === 0) return;
    await notifier(event, registrations);
  } catch (error) {
    errorLogger(error);
  }
}

/**
 * In-app mirror of the recording-published email (ADR-ENG-EVENTS-RECORDING-01
 * D4.5). Only registrants with an account get an in-app row; guest
 * registrations stay email-only. Failures never block the update.
 */
async function notifyRegistrantsRecordingPublishedInApp(event) {
  try {
    const registrations = await db.EventRegistration.findAll({
      where: {
        eventId: event.id,
        status: "confirmed",
        userId: { [Op.ne]: null },
      },
    });
    if (registrations.length === 0) return;
    const url = `/events/${hashIdUtil.hashIdEncode(event.id)}`;
    for (const registration of registrations) {
      const row = await db.Notification.create({
        title: `Recording available: ${event.title}`,
        message: `The recording of "${event.title}" is now available. Watch it at your own pace.`,
        url,
        type: "info",
        category: "system",
        tag: "event_recording",
        userId: registration.userId,
        metadata: {
          eventId: event.id,
          templateKey: "event.recordingPublished",
          templateParams: {
            eventTitle: event.title,
            date: event.eventDate ? String(event.eventDate) : "",
          },
        },
      });
      socketNotificationServices.sendSocketNotification(registration.userId, {
        id: hashIdUtil.hashIdEncode(row.id),
        message: row.message,
      });
    }
  } catch (error) {
    errorLogger(error);
  }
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

  const before = event.toJSON();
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
    updates[field] = typeof value === "string" ? value.trim() : value;
  });

  if (updates.timezone !== undefined) validateTimeZone(updates.timezone);
  if (updates.capacity !== undefined) {
    const capacity = Number(updates.capacity);
    if (
      !Number.isInteger(capacity) ||
      capacity < 1 ||
      capacity > MAX_EVENT_ATTENDEES
    ) {
      throw new AppError(
        422,
        `Capacity must be a whole number between 1 and ${MAX_EVENT_ATTENDEES}`,
        true,
        `Capacity must be a whole number between 1 and ${MAX_EVENT_ATTENDEES}`,
      );
    }
  }
  const nextStartTime = updates.startTime ?? event.startTime;
  const nextEndTime =
    updates.endTime !== undefined
      ? updates.endTime
      : event.endTime || defaultEndTime(nextStartTime);
  if (updates.startTime !== undefined || updates.endTime !== undefined) {
    validateEndTime(nextStartTime, nextEndTime);
  }
  if (updates.recordingUrl !== undefined) {
    const nextRecording = updates.recordingUrl || null;
    if (nextRecording !== (event.recordingUrl || null)) {
      updates.recordingUrl = nextRecording;
      updates.recordingPublishedAt = nextRecording ? new Date() : null;
    } else {
      delete updates.recordingUrl;
    }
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
  const after = event.toJSON();

  const recordingChanged =
    (after.recordingUrl || null) !== (before.recordingUrl || null);
  const recordingPublished =
    recordingChanged && Boolean(after.recordingUrl) && Boolean(after.recordingPublishedAt);
  const scheduleChanged = UPDATE_NOTIFICATION_FIELDS.some((field) => {
    const previous =
      field === "endTime"
        ? before.endTime || defaultEndTime(before.startTime)
        : before[field] ?? null;
    const next =
      field === "endTime"
        ? after.endTime || defaultEndTime(after.startTime)
        : after[field] ?? null;
    return previous !== next;
  });

  if (recordingPublished) {
    await notifyConfirmedRegistrations(event, (target, registrations) =>
      eventEmailService.notifyRecordingPublished(target, registrations),
    );
    await notifyRegistrantsRecordingPublishedInApp(event);
  } else if (scheduleChanged) {
    await notifyConfirmedRegistrations(event, (target, registrations) =>
      eventEmailService.notifyEventUpdated(target, registrations),
    );
  }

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

  const previousStatus = event.status;
  await event.update({ status: nextStatus });
  if (nextStatus === "cancelled" && previousStatus !== "cancelled") {
    await notifyConfirmedRegistrations(event, (target, registrations) =>
      eventEmailService.notifyEventCancelled(target, registrations),
    );
  }
  return getEvent(eventId, {
    includeLink: true,
    viewerProviderId: serviceProviderId,
    canManage: serviceProviderId !== null ? true : null,
  });
}

export async function listPublicEvents(filters = {}) {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Math.max(Number(filters.limit) || 50, 1), 100);
  const search = String(filters.search || "").trim();
  if (filters.past === "true") {
    const where = {
      status: "completed",
      recordingPublishedAt: { [Op.ne]: null },
      recordingUrl: { [Op.ne]: null },
    };
    if (search) where[Op.and] = [searchCondition(search)];
    const { rows, count } = await db.ProviderEvent.findAndCountAll({
      where,
      include: [PROVIDER_INCLUDE],
      order: [
        ["eventDate", "DESC"],
        ["startTime", "DESC"],
      ],
      limit,
      offset: (page - 1) * limit,
    });
    return {
      data: rows.map((event) => serializeEvent(event)),
      meta: {
        page,
        limit,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / limit)),
      },
    };
  }

  const where = { status: "active" };
  if (search) where[Op.or] = searchCondition(search)[Op.or];
  // Fetch a day either side of UTC today and filter with each event's own
  // calendar date so timezone offsets do not drop today's sessions.
  where.eventDate = {
    [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10),
  };
  const events = await db.ProviderEvent.findAll({
    where,
    include: [PROVIDER_INCLUDE],
    order: [
      ["eventDate", "ASC"],
      ["startTime", "ASC"],
    ],
  });
  const now = new Date();
  const upcoming = events.filter(
    (event) =>
      event.eventDate >=
      todayInTimeZone(resolveTimeZone(event.timezone), now),
  );
  const total = upcoming.length;
  return {
    data: upcoming
      .slice((page - 1) * limit, page * limit)
      .map((event) => serializeEvent(event)),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getPublicEvent(eventId) {
  const event = await db.ProviderEvent.findByPk(eventId, {
    include: [PROVIDER_INCLUDE],
  });
  if (!event) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  const publiclyVisible =
    event.status === "active" ||
    (event.status === "completed" &&
      Boolean(event.recordingPublishedAt && event.recordingUrl));
  if (!publiclyVisible) {
    throw new AppError(404, "Event not found", true, "Event not found");
  }
  return serializeEvent(event);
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
    if (isDeadlinePassed(event)) {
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

    const attendeeLimit = effectiveEventCapacity(event.capacity);
    // Check capacity before the duplicate lookup so a full event returns the
    // same response whether or not an email is already registered.
    if (Number(event.registeredCount) >= attendeeLimit) {
      throw new AppError(409, "This event is full", true, "This event is full");
    }

    const existing = await db.EventRegistration.findOne({
      where: { eventId, email },
      transaction,
    });
    let registration;
    let shouldSendEmail = false;

    if (existing) {
      if (existing.status === "cancelled") {
        await existing.update(
          {
            name,
            userId: existing.userId || userId,
            profession: profession || existing.profession,
            status: "confirmed",
            confirmationSentAt: null,
            reminder24SentAt: null,
            reminder1SentAt: null,
          },
          { transaction },
        );
        await event.update(
          { registeredCount: Number(event.registeredCount) + 1 },
          { transaction },
        );
        shouldSendEmail = true;
      } else {
        shouldSendEmail = !existing.confirmationSentAt;
      }
      registration = existing;
    } else {
      registration = await db.EventRegistration.create(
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
      shouldSendEmail = true;
    }

    await transaction.commit();

    if (shouldSendEmail) {
      await eventEmailService.sendRegistrationConfirmation(event, registration);
    }

    // Identical success payload for new and existing emails: the public
    // endpoint must not reveal whether an address is already registered.
    return { success: true, email };
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
}

const eventService = {
  createEvent,
  uploadEventThumbnail,
  listEvents,
  listProviderEvents,
  getEvent,
  updateEvent,
  changeEventStatus,
  listPublicEvents,
  getPublicEvent,
  registerForEvent,
  serializeEvent,
};

export default eventService;
