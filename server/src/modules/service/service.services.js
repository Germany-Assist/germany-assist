import { Op, fn, col, literal } from "sequelize";
import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import serviceRepository from "./service.repository.js";
import hashIdUtil from "../../utils/hashId.util.js";
import AssetService from "../../services/assts.services.js";
import {
  NOTIFICATION_EVENTS,
  PROVIDER_TYPES,
  SERVICE_ACTIONS,
  SERVICE_TYPES,
  SERVICES_STATUS,
} from "../../configs/constants.js";
import notificationQueue from "../../jobs/queues/notification.queue.js";
import AssetRepository from "../assets/assets.repository.js";
import timelineRepository from "../timeline/timeline.repository.js";
import VariantRepository from "../variant/variant.repository.js";
import qualityGateService from "../../services/qualityGate.service.js";
import { assertServiceReadyForApproval } from "./serviceApproval.validation.js";
import badgeService from "../../services/badge.service.js";
import { startOfUtcDay } from "../../utils/date.util.js";
import { getHiddenProviderIds } from "../serviceProvider/serviceProvider.services.js";

function parseRequirements(value) {
  if (Array.isArray(value)) {
    return value
      .filter((item) => typeof item === "string" && item.trim() !== "")
      .map((item) => item.trim());
  }
  if (typeof value !== "string") return [];
  const trimmed = value.trim();
  if (!trimmed) return [];
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item) => typeof item === "string" && item.trim() !== "")
        .map((item) => item.trim());
    }
  } catch {
    // Plain text requirement list is stored as a single item.
  }
  return [trimmed];
}

const publicAttributes = [
  "id",
  "title",
  "description",
  "serviceProviderId",
  "views",
  "type",
  "rating",
  "status",
  "totalReviews",
  "requirements",
  "deliveryMode",
  "sessions",
  "meetingLink",
];
/**
 * Multipart bodies are not always shaped the way the JSON API is.
 * `multer`/`append-field` turns `imageKeys[0]` into `req.body.imageKeys[0]`
 * (an array), while a single plain `imageKeys` field stays a string and some
 * clients send the literal `imageKeys[0]` key. Accept all three shapes.
 */
function multipartValues(body, field) {
  if (!body) return [];
  const direct = body[field];
  if (Array.isArray(direct)) {
    return direct.filter((value) => value !== undefined && value !== null);
  }
  if (direct !== undefined && direct !== null) return [direct];

  const bracketPattern = new RegExp(`^${field}\\[(\\d*)\\]$`);
  const indexed = [];
  Object.keys(body).forEach((key) => {
    const match = key.match(bracketPattern);
    if (!match) return;
    const value = body[key];
    if (value === undefined || value === null) return;
    if (match[1] === "") indexed.push(value);
    else indexed[Number(match[1])] = value;
  });
  return indexed.filter((value) => value !== undefined && value !== null);
}

function invalidFieldError(field, message) {
  return new AppError(422, message, true, {
    errors: [
      {
        type: "field",
        value: undefined,
        msg: message,
        path: field,
        location: "body",
      },
    ],
  });
}

/** JSON array sent either as one JSON string or as repeated form fields. */
function parseJsonArrayField(body, field, message) {
  const entries = multipartValues(body, field);
  if (entries.length === 0) return [];
  const merged = entries.length === 1 ? entries[0] : entries;
  let parsed = merged;
  if (typeof merged === "string") {
    if (merged.trim() === "") return [];
    try {
      parsed = JSON.parse(merged);
    } catch {
      throw invalidFieldError(field, message);
    }
  }
  if (!Array.isArray(parsed)) throw invalidFieldError(field, message);
  return parsed
    .filter((value) => typeof value === "string" && value.trim() !== "")
    .map((value) => value.trim());
}

function parseMediaOrder(body) {
  const tokens = parseJsonArrayField(
    body,
    "mediaOrder",
    "The media order is not valid. Please retry the upload.",
  );
  return tokens.length > 0 ? tokens : null;
}

function assertUploadKeysMatch(files, imageKeys) {
  if (files.length !== imageKeys.length) {
    throw invalidFieldError(
      "imageKeys",
      `The upload is incomplete: ${files.length} file(s) were sent with ${imageKeys.length} media type key(s). Please remove the attachment and add it again.`,
    );
  }
  const hasEmptyKey = imageKeys.some(
    (key) => typeof key !== "string" || key.trim() === "",
  );
  if (hasEmptyKey) {
    throw invalidFieldError(
      "imageKeys",
      "Every uploaded file needs its media type. Please remove the attachment and add it again.",
    );
  }
}

const DELIVERY_MODES = ["online", "inPerson", "hybrid"];

function normalizeDeliveryMode(value) {
  return DELIVERY_MODES.includes(value) ? value : "online";
}

// Service media is limited to these asset types. Anything else (for example
// `verificationDocument` or `postAttachmentsDocuments`) could confuse the
// asset owner type and bypass verification/document rules.
const SERVICE_MEDIA_TYPE_KEYS = new Set([
  "serviceProfileImage",
  "serviceProfileGalleryImage",
  "serviceProfileGalleryVideo",
]);

async function assertServiceMediaKeys(imageKeys) {
  const uniqueKeys = new Set();
  for (const key of imageKeys) {
    if (typeof key !== "string" || !SERVICE_MEDIA_TYPE_KEYS.has(key)) {
      throw invalidFieldError(
        "imageKeys",
        "Choose a valid media type for every uploaded file.",
      );
    }
    uniqueKeys.add(key);
  }
  for (const key of uniqueKeys) {
    const constraints = await AssetRepository.extractConstrains(key);
    if (constraints?.ownerType !== "service") {
      throw invalidFieldError(
        "imageKeys",
        "Choose a valid media type for every uploaded file.",
      );
    }
  }
}

/**
 * Upload files one by one so the upload index matches the multipart `images`
 * order. That lets the client reference new media as `new:0`, `new:1`, ...
 * in `mediaOrder`.
 */
async function uploadServiceMedia({
  files,
  imageKeys,
  ownerId,
  userId,
  transaction,
}) {
  await assertServiceMediaKeys(imageKeys);
  const uploadedByIndex = [];
  for (let index = 0; index < files.length; index += 1) {
    const result = await AssetService.uploadAsset({
      files: [files[index]],
      ownerId,
      typeKey: imageKeys[index],
      userId,
      transaction,
    });
    uploadedByIndex[index] =
      (result.assets || []).find((asset) => !asset.thumb) ||
      result.assets?.[0] ||
      null;
  }
  return uploadedByIndex;
}

function resolveMediaOrder(
  tokens,
  uploadedByIndex,
  allowedExistingNames = new Set(),
) {
  if (!Array.isArray(tokens)) return null;
  const names = [];
  for (const token of tokens) {
    if (token.startsWith("new:")) {
      const uploaded = uploadedByIndex[Number(token.slice(4))];
      if (uploaded?.name) names.push(uploaded.name);
      continue;
    }
    if (allowedExistingNames.has(token)) names.push(token);
  }
  return [...new Set(names)];
}
const safeJsonParseVariants = (value, serviceId = null) => {
  if (!value) return null;
  // important i move the parsing of the data to the validator and not here
  if (!Array.isArray(value)) {
    throw new AppError(
      400,
      `Variants must be an array`,
      false,
      `Variants must be an array`,
    );
  }

  try {
    return value.map((i) => {
      const variant = {
        label: i.label,
        price: Number(i.price) || 0,
        deliveryTime: parseInt(i.deliveryTime) || 0,
      };
      // Keep an existing row id only for updates; create paths must never
      // accept a client-supplied primary key.
      const optionId =
        serviceId && i.id
          ? hashIdUtil.hashIdDecode(i.id) || Number(i.id)
          : null;
      if (optionId) variant.id = optionId;
      // The owning service always comes from the authenticated, ownership
      // checked service record. Client supplied `serviceId` values are ignored.
      if (serviceId) {
        variant.serviceId = serviceId;
      }

      return variant;
    });
  } catch (err) {
    // This catches mapping crashes, but the Validator should prevent this anyway :D
    throw new AppError(
      429,
      `Invalid data structure in variants`,
      false,
      "Invalid data structure in variants",
    );
  }
};

const safeJsonParseTimelines = (value, serviceId = null) => {
  if (!value) return null;
  // important i move the parsing of the data to the validator and not here
  // im just white listing the inputs
  if (!Array.isArray(value)) {
    throw new AppError(
      429,
      `Timelines must be an array`,
      false,
      "Timelines must be an array",
    );
  }

  try {
    return value.map((i) => {
      const timeline = {
        label: i.label,
        price: Number(i.price) || 0,
        startDate: i.startDate,
        deadlineDate: i.deadlineDate,
        endDate: i.endDate,
        maxParticipants: parseInt(i.maxParticipants) || 1,
        sessions: Array.isArray(i.sessions)
          ? i.sessions.map((session) => ({
              date: session?.date,
              start: session?.start,
              end: session?.end,
            }))
          : [],
      };

      const optionId =
        serviceId && i.id
          ? hashIdUtil.hashIdDecode(i.id) || Number(i.id)
          : null;
      if (optionId) timeline.id = optionId;
      // The owning service always comes from the authenticated, ownership
      // checked service record. Client supplied `serviceId` values are ignored.
      if (serviceId) {
        timeline.serviceId = serviceId;
      }

      return timeline;
    });
  } catch (err) {
    throw new AppError(
      429,
      `Invalid data structure in timelines`,
      false,
      "Invalid data structure in timelines",
    );
  }
};

async function assertOwnedOptionIds(model, serviceId, options, label) {
  const supplied = options
    .map((option) => option.id)
    .filter((id) => id !== undefined && id !== null);
  if (supplied.length === 0) return;

  const seen = new Set();
  for (const id of supplied) {
    if (!Number.isInteger(Number(id)) || Number(id) <= 0 || seen.has(Number(id))) {
      const message = `Invalid ${label} id`;
      throw new AppError(422, message, true, message);
    }
    seen.add(Number(id));
  }

  const ownedRows = await model.findAll({
    where: { serviceId },
    attributes: ["id"],
    raw: true,
  });
  const ownedIds = new Set(ownedRows.map((row) => Number(row.id)));
  for (const id of supplied) {
    if (!ownedIds.has(Number(id))) {
      const message = `Invalid ${label} id`;
      throw new AppError(422, message, true, message);
    }
  }
}
/* ---------------- Review aggregates ---------------- */

function roundReviewRating(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  return Math.round(numeric * 100) / 100;
}

function normalizeReviewAggregate(row) {
  const totalReviews = Number(row?.total ?? row?.totalReviews ?? 0) || 0;
  if (totalReviews <= 0) return { rating: 0, totalReviews: 0 };
  return {
    rating: roundReviewRating(row?.average ?? row?.averageRating ?? 0),
    totalReviews,
  };
}

/**
 * Active (non-soft-deleted) review aggregates for a single service. The Review
 * model is paranoid, so the default scope already excludes deleted rows.
 */
export async function getActiveReviewSummary(serviceId, { transaction } = {}) {
  if (!serviceId) return { rating: 0, totalReviews: 0 };
  const row = await db.Review.findOne({
    where: { serviceId },
    attributes: [
      [fn("COUNT", col("id")), "total"],
      [fn("AVG", col("rating")), "average"],
    ],
    raw: true,
    ...(transaction ? { transaction } : {}),
  });
  return normalizeReviewAggregate(row);
}

/**
 * Recompute the denormalised services.rating / services.total_reviews columns
 * from active Review rows for the given services. Services without active
 * reviews are reset to 0/0 so seeded and stale data cannot contradict the
 * review list. Idempotent.
 */
export async function recomputeServiceReviewAggregates(
  serviceIds = [],
  { transaction } = {},
) {
  const ids = [
    ...new Set(
      (Array.isArray(serviceIds) ? serviceIds : [serviceIds])
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  ];
  if (ids.length === 0) return [];

  // Serialise concurrent review writes for the same service before reading the
  // aggregate so two transactions cannot compute stale counts/averages.
  if (transaction) {
    await db.Service.findAll({
      where: { id: { [Op.in]: ids } },
      attributes: ["id"],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  const rows = await db.Review.findAll({
    where: { serviceId: { [Op.in]: ids } },
    attributes: [
      "serviceId",
      [fn("COUNT", col("id")), "total"],
      [fn("AVG", col("rating")), "average"],
    ],
    group: ["serviceId"],
    raw: true,
    ...(transaction ? { transaction } : {}),
  });

  const summaries = new Map(
    ids.map((id) => [id, { rating: 0, totalReviews: 0 }]),
  );
  for (const row of rows) {
    const id = Number(row.serviceId);
    if (summaries.has(id)) summaries.set(id, normalizeReviewAggregate(row));
  }

  const updated = [];
  for (const id of ids) {
    const summary = summaries.get(id);
    await db.Service.update(
      { rating: summary.rating, totalReviews: summary.totalReviews },
      { where: { id }, ...(transaction ? { transaction } : {}) },
    );
    updated.push({ serviceId: id, ...summary });
  }
  return updated;
}

/* ---------------- Main Services ---------------- */

const LIVE_ORDER_STATUSES = [
  "active",
  "pending_acceptance",
  "pending_completion",
  "completed",
];

async function getProviderForService(providerId) {
  const provider = await db.ServiceProvider.findByPk(providerId, {
    attributes: ["id", "type", "isVerified"],
  });
  if (!provider) {
    throw new AppError(
      404,
      "Service provider not found",
      true,
      "Service provider not found",
    );
  }
  return provider;
}

async function assertCompanyCanPublish(providerId) {
  const provider = await getProviderForService(providerId);
  if (provider.type === PROVIDER_TYPES.company && !provider.isVerified) {
    throw new AppError(
      403,
      "Complete company verification before creating services",
      true,
      "Complete company verification before creating services",
    );
  }
  return provider;
}

async function hasServiceOrders(serviceId) {
  const count = await db.Order.count({
    where: {
      serviceId,
      status: { [Op.in]: LIVE_ORDER_STATUSES },
    },
  });
  return count > 0;
}

async function assertCategoryVerified(providerId, subcategoryId, transaction) {
  if (!subcategoryId) {
    throw new AppError(422, "Subcategory ID is required", false, "Subcategory ID is required");
  }
  const subcategory = await db.Subcategory.findByPk(subcategoryId, {
    attributes: ["id", "categoryId"],
    transaction,
  });
  if (!subcategory) {
    throw new AppError(404, "Subcategory not found", false, "Subcategory not found");
  }
  await qualityGateService.assertCategoryGate(
    providerId,
    subcategory.categoryId,
    transaction,
  );
  return subcategory;
}

async function createService(req, transaction) {
  await assertCompanyCanPublish(req.auth.relatedId);
  const subcategoryId = hashIdUtil.hashIdDecode(req.body.subcategoryId);
  await assertCategoryVerified(req.auth.relatedId, subcategoryId, transaction);
  const requestedStatus = req.body.status || false;
  let serviceData = {
    userId: req.auth.id,
    serviceProviderId: req.auth.relatedId,
    title: req.body.title,
    description: req.body.description,
    type: req.body.type,
    subcategoryId,
    deliveryMode: normalizeDeliveryMode(req.body.deliveryMode),
    requirements: parseRequirements(req.body.requirements),
    // The session calendar belongs to course cohorts only; one-time services
    // do not store top-level sessions or a meeting link.
    sessions: [],
    meetingLink: null,
    status:
      requestedStatus === "review"
        ? SERVICES_STATUS.pending
        : SERVICES_STATUS.draft,
  };
  if (serviceData.type === SERVICE_TYPES.timeline) {
    serviceData.timelines = safeJsonParseTimelines(req.body.timelines);
  } else if (serviceData.type === SERVICE_TYPES.oneTime) {
    serviceData.variants = safeJsonParseVariants(req.body.variants);
  }
  if (!serviceData.variants && !serviceData.timelines)
    throw new AppError(422, "invalid option for timeline or variants");
  if (serviceData.variants && serviceData.timelines) {
    throw new AppError(
      422,
      "invalid option for timeline or variants",
      false,
      "service cant be both",
    );
  }

  const service = await serviceRepository.createService(
    serviceData,
    transaction,
  );

  const files = req.files || [];
  const imageKeys = multipartValues(req.body, "imageKeys");
  assertUploadKeysMatch(files, imageKeys);

  const uploadedByIndex = await uploadServiceMedia({
    files,
    imageKeys,
    ownerId: service.id,
    userId: req.auth.id,
    transaction,
  });
  const requestedOrder = parseMediaOrder(req.body);
  const mediaOrder =
    requestedOrder !== null
      ? resolveMediaOrder(requestedOrder, uploadedByIndex)
      : uploadedByIndex.filter(Boolean).map((asset) => asset.name);
  if (mediaOrder.length > 0) {
    await serviceRepository.update(
      { mediaOrder },
      { where: { id: service.id }, transaction },
    );
  }
  return service;
}

// this really important controller basically all services and roles and even timelines and variants uses it
async function getAllServices(filters, authority) {
  const page = Math.max(parseInt(filters.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(filters.limit) || 10, 1), 100);
  const offset = (page - 1) * limit;
  const where = {};
  const whereCategory = {};
  const hasPausedFilter =
    filters.isPaused !== undefined &&
    filters.isPaused !== null &&
    filters.isPaused !== "" &&
    filters.isPaused !== "all";
  const pausedFilter =
    filters.isPaused === true || filters.isPaused === "true";
  // this should be replaced with id
  if (filters.category) whereCategory.title = filters.category;
  let order = [["createdAt", "DESC"]];
  if (authority === "admin") {
    if (filters.status) where.status = SERVICES_STATUS[filters.status];
    if (hasPausedFilter) where.isPaused = pausedFilter;
  } else if (authority === "serviceProvider") {
    where.serviceProviderId = filters.serviceProvider;
    if (filters.status) where.status = SERVICES_STATUS[filters.status];
    if (hasPausedFilter) where.isPaused = pausedFilter;
  } else {
    where.status = SERVICES_STATUS.approved;
    where.isPaused = false;
  }

  if (filters.maxRating || filters.minRating) {
    where.rating = {};
    if (filters.minRating) where.rating[Op.gte] = filters.minRating;
    if (filters.maxRating) where.rating[Op.lte] = filters.maxRating;
  }
  if (filters.id) where.id = filters.id;
  if (filters.title) {
    const titleFilter = { [Op.iLike]: `%${filters.title}%` };
    where[Op.or] = [{ title: titleFilter }, { description: titleFilter }];
  }
  if (filters.type) where.type = filters.type;
  if (filters.serviceProvider && authority !== "serviceProvider")
    where.serviceProviderId = filters.serviceProvider;
  const isPublicCatalogue =
    authority !== "admin" && authority !== "serviceProvider";
  if (isPublicCatalogue) {
    const hiddenProviderIds = await getHiddenProviderIds();
    if (hiddenProviderIds.size > 0) {
      if (
        where.serviceProviderId !== undefined &&
        where.serviceProviderId !== null
      ) {
        if (hiddenProviderIds.has(Number(where.serviceProviderId))) {
          where.serviceProviderId = { [Op.in]: [] };
        }
      } else {
        where.serviceProviderId = { [Op.notIn]: [...hiddenProviderIds] };
      }
    }
  }
  if (filters.orderBy === "recommended") {
    // Quality-aware default for the public catalogue: established listings
    // with reviews and a real rating rank before brand-new/empty listings.
    // Use model attributes where possible so Sequelize maps the subquery
    // aliases correctly; rating shares the same identifier in both layers.
    order = [
      ["totalReviews", "DESC"],
      [literal('"Service"."rating" DESC NULLS LAST')],
      ["createdAt", "DESC"],
    ];
  } else if (filters.order && filters.orderBy) {
    const direction =
      String(filters.order).toUpperCase() === "ASC" ? "ASC" : "DESC";
    if (filters.orderBy === "rating") {
      // Postgres sorts NULL first for DESC unless told otherwise; unrated
      // services must stay at the bottom in both directions.
      order = [
        [literal(`"Service"."rating" ${direction} NULLS LAST`)],
      ];
    } else {
      order = [[filters.orderBy, filters.order]];
    }
  }

  const include = [
    {
      model: db.Timeline,
      required: false,
      where: { isArchived: false },
      as: "timelines",
      attributes: [
        "id",
        "label",
        "price",
        "startDate",
        "endDate",
        "deadlineDate",
        "maxParticipants",
        "sessions",
      ],
    },
    {
      model: db.Variant,
      required: false,
      as: "variants",
      // offers will be excluded
      where: { isOffer: false, isArchived: false },
      attributes: ["id", "price", "label", "deliveryTime"],
    },
    {
      model: db.Asset,
      as: "assets",
      attributes: ["id", "url", "name", "mediaType", "thumb"],
    },
    {
      model: db.ServiceProvider,
      attributes: ["id", "name", "isVerified", "type"],
      ...(isPublicCatalogue
        ? { where: { isAnonymized: false }, required: true }
        : {}),
    },
    {
      model: db.Subcategory,
      attributes: ["title", "id", "label"],
      required: true,
      include: [
        {
          model: db.Category,
          attributes: ["title", "id", "label"],
          where: whereCategory,
        },
      ],
    },
  ];

  const result = await serviceRepository.findAndCountAll({
    where,
    limit,
    offset,
    include,
    order,
  });

  // Providers need to know whether a listing already has orders. That is what
  // decides if prices can still be edited (and whether the edit button shows).
  if (authority === "serviceProvider" || authority === "admin") {
    const serviceIds = result.rows.map((row) => row.id);
    if (serviceIds.length > 0) {
      const orderCounts = await db.Order.findAll({
        attributes: [
          "serviceId",
          [fn("COUNT", col("id")), "count"],
        ],
        where: {
          serviceId: { [Op.in]: serviceIds },
          status: { [Op.in]: LIVE_ORDER_STATUSES },
        },
        group: ["serviceId"],
        raw: true,
      });
      const activeStudentCounts = await db.Order.findAll({
        attributes: [
          "serviceId",
          [fn("COUNT", fn("DISTINCT", col("user_id"))), "count"],
        ],
        where: {
          serviceId: { [Op.in]: serviceIds },
          status: { [Op.in]: ["active", "pending_completion"] },
        },
        group: ["serviceId"],
        raw: true,
      });
      const countByService = new Map(
        orderCounts.map((row) => [Number(row.serviceId), Number(row.count)]),
      );
      const studentsByService = new Map(
        activeStudentCounts.map((row) => [
          Number(row.serviceId),
          Number(row.count),
        ]),
      );
      result.rows.forEach((row) => {
        const count = countByService.get(Number(row.id)) || 0;
        const activeStudents = studentsByService.get(Number(row.id)) || 0;
        if (row.dataValues) {
          row.dataValues.purchaseCount = count;
          row.dataValues.priceLocked = count > 0;
          row.dataValues.activeStudents = activeStudents;
        } else {
          row.purchaseCount = count;
          row.priceLocked = count > 0;
          row.activeStudents = activeStudents;
        }
      });
    }
  }

  let counts;
  if (authority === "serviceProvider") {
    const countWhere = { serviceProviderId: filters.serviceProvider };
    if (where[Op.or]) countWhere[Op.or] = where[Op.or];
    const countRows = await db.Service.findAll({
      attributes: ["status", "isPaused", [fn("COUNT", col("id")), "count"]],
      where: countWhere,
      group: ["status", "isPaused"],
      raw: true,
    });
    counts = {
      all: 0,
      approved: 0,
      paused: 0,
      draft: 0,
      pending: 0,
      rejected: 0,
      archived: 0,
    };
    countRows.forEach((row) => {
      const total = Number(row.count) || 0;
      counts.all += total;
      const isPaused =
        row.isPaused === true || row.isPaused === "true" || row.isPaused === 1;
      if (isPaused) counts.paused += total;
      else if (row.status === "approved") counts.approved += total;
      if (
        row.status !== "approved" &&
        Object.prototype.hasOwnProperty.call(counts, row.status)
      ) {
        counts[row.status] += total;
      }
    });
  }

  return {
    page,
    limit,
    total: result.count,
    totalPages: Math.ceil(result.count / limit),
    ...(counts ? { counts } : {}),
    data: result.rows,
  };
}

async function getServiceByIdPublic(id) {
  const service = await serviceRepository.findOne({
    where: { status: SERVICES_STATUS.approved, isPaused: false, id },
    attributes: publicAttributes,
    include: [
      {
        model: db.Asset,
        as: "assets",
        attributes: [
          "id",
          "mediaType",
          "key",
          "confirmed",
          "url",
          "name",
          "thumb",
        ],
      },
      {
        model: db.Timeline,
        where: {
          isArchived: false,
          deadlineDate: { [Op.gte]: startOfUtcDay(new Date()) },
        },
        as: "timelines",
        required: false,
      },
      {
        model: db.Variant,
        where: { isArchived: false },
        as: "variants",
        required: false,
      },
      {
        model: db.Subcategory,
        attributes: ["title", "id", "label"],
        include: {
          model: db.Category,
          attributes: ["title", "id", "label"],
        },
      },
      {
        model: db.Review,
        attributes: ["body", "rating"],
        limit: 4,
        include: {
          model: db.User,
          attributes: ["firstName", "lastName", "id"],
          as: "user",
          paranoid: false,
          required: false,
        },
      },
      {
        model: db.ServiceProvider,
        attributes: ["id", "name", "isVerified", "type"],
        where: { isAnonymized: false },
        required: true,
      },
    ],
  });

  if (!service) throw new AppError(404, "Service not found");
  const hiddenProviders = await getHiddenProviderIds([service.serviceProviderId]);
  if (hiddenProviders.has(Number(service.serviceProviderId))) {
    throw new AppError(404, "Service not found");
  }
  await service.increment("views");
  const data = service.toJSON();
  const reviewSummary = await getActiveReviewSummary(service.id ?? data.id);
  // The public profile must never show stale denormalised columns that
  // contradict the active review list (0/0 when there are no active reviews).
  data.rating = reviewSummary.rating;
  data.totalReviews = reviewSummary.totalReviews;
  if (data.ServiceProvider?.id) {
    // Active quality badges are part of the public provider card on the
    // service page, alongside the identity "Verified" flag.
    data.ServiceProvider.badges = await badgeService.getPublicBadges(
      data.ServiceProvider.id,
    );
  }
  return data;
}

async function getServiceProfileForAdminAndSP(
  id,
  SPID,
  { includeArchivedTimelines = false } = {},
) {
  const where = { id };
  if (SPID) where.serviceProviderId = SPID;
  const service = await serviceRepository.findOne({
    where,
    attributes: [...publicAttributes, "isPaused", "rejectionReason"],
    include: [
      {
        model: db.Asset,
        as: "assets",
        attributes: [
          "id",
          "mediaType",
          "key",
          "confirmed",
          "url",
          "name",
          "thumb",
        ],
      },
      {
        model: db.Timeline,
        ...(includeArchivedTimelines
          ? {}
          : { where: { isArchived: false } }),
        as: "timelines",
        required: false,
      },
      {
        model: db.Variant,
        where: { isArchived: false },
        as: "variants",
        required: false,
      },
      {
        model: db.Subcategory,
        attributes: ["title", "id", "label"],
        include: [{ model: db.Category, attributes: ["title", "id", "label"] }],
      },
      {
        model: db.Review,
        attributes: ["body", "rating"],
        limit: 4,
        include: {
          model: db.User,
          attributes: ["firstName", "lastName", "id"],
          as: "user",
          paranoid: false,
          required: false,
        },
      },
      {
        model: db.ServiceProvider,
        attributes: ["id", "name", "email", "phoneNumber", "isVerified", "type"],
      },
    ],
  });

  if (!service) throw new AppError(404, "Service not found");
  const plain = service.toJSON();
  if (plain.ServiceProvider?.id) {
    plain.ServiceProvider.badges = await badgeService.getPublicBadges(
      plain.ServiceProvider.id,
    );
  }
  const purchaseCount = await db.Order.count({
    where: {
      serviceId: service.id,
      status: { [Op.in]: LIVE_ORDER_STATUSES },
    },
  });
  const [activeStudents, completedCount, revenueRow, enrollmentRows] =
    await Promise.all([
      db.Order.count({
        distinct: true,
        col: "userId",
        where: {
          serviceId: service.id,
          status: { [Op.in]: ["active", "pending_completion"] },
        },
      }),
      db.Order.count({
        where: { serviceId: service.id, status: "completed" },
      }),
      // Production orders store Stripe cents; older fixtures store euros with a
      // pi_dev_/pi_test_ intent. Normalise both to cents before summing. Keep
      // this in sync with orderAmountCents() in utils/money.util.js.
      db.Order.findAll({
        attributes: [
          [
            fn(
              "SUM",
              literal(
                "CASE WHEN LEFT(stripe_payment_intent_id, 7) = 'pi_dev_' OR LEFT(stripe_payment_intent_id, 8) = 'pi_test_' THEN amount * 100 ELSE amount END",
              ),
            ),
            "cents",
          ],
        ],
        where: {
          serviceId: service.id,
          status: { [Op.in]: LIVE_ORDER_STATUSES },
        },
        raw: true,
      }),
      db.Order.findAll({
        attributes: [
          "relatedId",
          [fn("COUNT", col("id")), "count"],
        ],
        where: {
          serviceId: service.id,
          status: { [Op.in]: LIVE_ORDER_STATUSES },
        },
        group: ["relatedId"],
        raw: true,
      }),
    ]);
  plain.purchaseCount = purchaseCount;
  plain.activeStudents = activeStudents;
  plain.completedCount = completedCount;
  plain.revenue = Math.round(Number(revenueRow?.[0]?.cents || 0)) / 100;
  plain.enrollmentCounts = Object.fromEntries(
    enrollmentRows.map((row) => [Number(row.relatedId), Number(row.count)]),
  );
  plain.priceLocked = purchaseCount > 0;
  return plain;
}

async function getClientServices(userId) {
  return await serviceRepository.findAll({
    attributes: publicAttributes,
    include: [
      {
        model: db.Order,
        required: true,
        attributes: ["id"],
        where: {
          userId,
          status: {
            [Op.in]: [
              "pending_acceptance",
              "active",
              "pending_completion",
              "completed",
            ],
          },
        },
        include: [
          {
            model: db.Timeline,
            as: "timeline",
            attributes: ["id", "label"],
            required: false,
          },
        ],
      },
    ],
  });
}

async function updateService(serviceId, req, transaction) {
  // 1. Check if the service exists
  const service = await serviceRepository.findOne({
    where: { id: serviceId, serviceProviderId: req.auth.relatedId },
  });
  if (!service)
    throw new AppError(400, "Service not found", false, "Service not found");

  // Providers can keep editing a live service. Only listings in review or
  // archived listings are locked.
  if (
    ![SERVICES_STATUS.draft, SERVICES_STATUS.rejected, SERVICES_STATUS.approved].includes(
      service.status,
    )
  ) {
    throw new AppError(
      400,
      "service is not editable",
      false,
      "service is not editable",
    );
  }

  const requestedStatus = req.body.status || false;
  let nextStatus;
  if (requestedStatus === "review") {
    nextStatus = SERVICES_STATUS.pending;
  } else if (service.status === SERVICES_STATUS.approved) {
    // Editing a live listing should not silently take it offline.
    nextStatus = SERVICES_STATUS.approved;
  } else {
    nextStatus = SERVICES_STATUS.draft;
  }

  const nextSubcategoryId =
    req.body.subcategoryId !== undefined && req.body.subcategoryId !== ""
      ? hashIdUtil.hashIdDecode(req.body.subcategoryId)
      : service.subcategoryId;
  if (
    nextSubcategoryId != null &&
    Number(nextSubcategoryId) !== Number(service.subcategoryId)
  ) {
    await assertCategoryVerified(
      req.auth.relatedId,
      nextSubcategoryId,
      transaction,
    );
  }

  const nextType = req.body.type || service.type;
  let updateData = {
    title: req.body.title,
    description: req.body.description,
    type: nextType,
    subcategoryId: nextSubcategoryId,
    deliveryMode:
      req.body.deliveryMode === undefined
        ? service.deliveryMode
        : normalizeDeliveryMode(req.body.deliveryMode),
    requirements:
      req.body.requirements === undefined
        ? service.requirements
        : parseRequirements(req.body.requirements),
    sessions: [],
    meetingLink: null,
    status: nextStatus,
  };

  let optionsProvided = false;
  if (nextType === SERVICE_TYPES.timeline) {
    if (req.body.timelines !== undefined) {
      updateData.timelines = safeJsonParseTimelines(
        req.body.timelines,
        service.id,
      );
      optionsProvided = true;
    }
    updateData.variants = null;
  } else if (nextType === SERVICE_TYPES.oneTime) {
    if (req.body.variants !== undefined) {
      updateData.variants = safeJsonParseVariants(
        req.body.variants,
        service.id,
      );
      optionsProvided = true;
    }
    updateData.timelines = null;
  }

  if (nextType !== service.type && !optionsProvided) {
    const message = "Options are required when changing the service type";
    throw new AppError(422, message, true, message);
  }

  if (optionsProvided) {
    if (nextType === SERVICE_TYPES.oneTime) {
      await assertOwnedOptionIds(
        db.Variant,
        service.id,
        updateData.variants || [],
        "package",
      );
    } else if (nextType === SERVICE_TYPES.timeline) {
      await assertOwnedOptionIds(
        db.Timeline,
        service.id,
        updateData.timelines || [],
        "schedule",
      );
    }
  }

  const purchased = await hasServiceOrders(service.id);

  // Once an order exists the option ids are referenced by that order. We keep
  // the records in place, block structural changes and lock the prices.
  if (purchased && optionsProvided) {
    if (updateData.type !== service.type) {
      throw new AppError(
        409,
        "The service type cannot be changed after a purchase",
        true,
        "The service type cannot be changed after a purchase",
      );
    }
    if (updateData.type === SERVICE_TYPES.oneTime) {
      const existing = await db.Variant.findAll({
        where: { serviceId: service.id, isArchived: false },
        order: [["id", "ASC"]],
      });
      const incoming = updateData.variants || [];
      const hasIds = incoming.every((item) => item.id);
      if (
        existing.length !== incoming.length ||
        (hasIds &&
          existing.some(
            (option, index) =>
              Number(incoming[index].id) !== Number(option.id),
          ))
      ) {
        throw new AppError(
          409,
          "Packages cannot be added or removed after a purchase",
          true,
          "Packages cannot be added or removed after a purchase",
        );
      }
      existing.forEach((option, index) => {
        const next = hasIds
          ? incoming.find((item) => Number(item.id) === Number(option.id))
          : incoming[index];
        if (Number(next.price) !== Number(option.price)) {
          throw new AppError(
            409,
            "Prices cannot be changed after a purchase",
            true,
            "Prices cannot be changed after a purchase",
          );
        }
      });
      await Promise.all(
        existing.map((option, index) => {
          const next = hasIds
            ? incoming.find((item) => Number(item.id) === Number(option.id))
            : incoming[index];
          return option.update(
            {
              label: next.label,
              deliveryTime: next.deliveryTime,
            },
            { transaction },
          );
        }),
      );
    } else {
      const existing = await db.Timeline.findAll({
        where: { serviceId: service.id, isArchived: false },
        order: [["id", "ASC"]],
      });
      const incoming = updateData.timelines || [];
      const hasIds = incoming.every((item) => item.id);
      if (
        existing.length !== incoming.length ||
        (hasIds &&
          existing.some(
            (option, index) =>
              Number(incoming[index].id) !== Number(option.id),
          ))
      ) {
        throw new AppError(
          409,
          "Schedules cannot be added or removed after a purchase",
          true,
          "Schedules cannot be added or removed after a purchase",
        );
      }
      existing.forEach((option, index) => {
        const next = hasIds
          ? incoming.find((item) => Number(item.id) === Number(option.id))
          : incoming[index];
        if (Number(next.price) !== Number(option.price)) {
          throw new AppError(
            409,
            "Prices cannot be changed after a purchase",
            true,
            "Prices cannot be changed after a purchase",
          );
        }
      });
      await Promise.all(
        existing.map((option, index) => {
          const next = hasIds
            ? incoming.find((item) => Number(item.id) === Number(option.id))
            : incoming[index];
          return option.update(
            {
              label: next.label,
              startDate: next.startDate,
              endDate: next.endDate,
              deadlineDate: next.deadlineDate,
              maxParticipants: next.maxParticipants,
              sessions: next.sessions,
            },
            { transaction },
          );
        }),
      );
    }
  }

  // 3. Update Core Service Data
  const updatedService = await serviceRepository.update(updateData, {
    where: { id: serviceId, serviceProviderId: req.auth.relatedId },
    transaction: transaction,
    returning: true,
  });

  // 4. Replace options only when there is no order pointing at them yet and
  // the request actually supplied a new option list.
  if (!purchased && optionsProvided) {
    await timelineRepository.deleteTimelines({
      where: { serviceId: service.id },
      transaction: transaction,
    });
    await VariantRepository.deleteVariants({
      where: { serviceId: service.id },
      transaction: transaction,
    });
    if (updateData.type === SERVICE_TYPES.timeline) {
      await timelineRepository.bulkCreateTimelines(
        updateData.timelines,
        transaction,
      );
    } else if (updateData.type === SERVICE_TYPES.oneTime) {
      await VariantRepository.bulkCreateVariants(
        updateData.variants,
        transaction,
      );
    }
  }
  // 5. Update Assets
  const existingAssetRows = await db.Asset.findAll({
    include: [
      {
        model: db.Service,
        as: "services",
        where: { id: service.id },
        attributes: [],
        through: { attributes: [] },
      },
    ],
    attributes: ["name"],
  });
  const existingNames = new Set(existingAssetRows.map((asset) => asset.name));

  // step one delete the deleted assets
  const deletedAssets = parseJsonArrayField(
    req.body,
    "deletedAssets",
    "The list of removed files is not valid. Please retry the upload.",
  );
  // Assets only belong to a service through the join table; filter to the
  // names that are actually attached so a stray name cannot delete another
  // provider's file. (Asset has no serviceProviderId column.)
  const deletedNames = new Set(
    deletedAssets.filter((name) => existingNames.has(name)),
  );
  if (deletedNames.size > 0) {
    await AssetRepository.deleteAssets({
      where: { name: { [Op.in]: [...deletedNames] } },
      transaction: transaction,
    });
  }
  // step two upload the new assets only if they exist
  const files = req.files || [];
  const imageKeys = multipartValues(req.body, "imageKeys");
  assertUploadKeysMatch(files, imageKeys);

  const uploadedByIndex = await uploadServiceMedia({
    files,
    imageKeys,
    ownerId: service.id,
    userId: req.auth.id,
    transaction,
  });

  const allowedNames = new Set(
    [...existingNames].filter((name) => !deletedNames.has(name)),
  );
  uploadedByIndex
    .filter(Boolean)
    .forEach((asset) => allowedNames.add(asset.name));

  const requestedOrder = parseMediaOrder(req.body);
  const currentOrder = Array.isArray(service.mediaOrder)
    ? service.mediaOrder
    : [];
  const fallbackOrder = [
    ...currentOrder.filter((name) => allowedNames.has(name)),
    ...uploadedByIndex.filter(Boolean).map((asset) => asset.name),
  ];
  const mediaOrder =
    requestedOrder !== null
      ? resolveMediaOrder(requestedOrder, uploadedByIndex, allowedNames)
      : fallbackOrder;

  await serviceRepository.update(
    { mediaOrder: [...new Set(mediaOrder)] },
    { where: { id: service.id }, transaction },
  );

  return updatedService[1][0].toJSON();
  // i will add the notification outside to make sure of the transaction success
}

/* ---------------- Status & Logic ---------------- */

async function restoreService(id) {
  const service = await db.Service.findOne({
    where: { id },
    paranoid: false,
    include: [
      {
        model: db.Asset,
        as: "assets",
        attributes: ["id", "mediaType", "key", "url", "thumb"],
      },
    ],
  });
  if (!service) throw new AppError(404, "Service not found", true, "Service not found");
  const willApprove =
    service.status === SERVICES_STATUS.archived ||
    service.status === SERVICES_STATUS.rejected;
  if (willApprove) assertServiceReadyForApproval(service);
  if (service.deletedAt) await service.restore();
  if (willApprove) {
    service.status = SERVICES_STATUS.approved;
    service.isPaused = false;
    await service.save();
  }
  return service;
}

async function alterServiceStatus({ id, status, rejectionReason, isPaused }) {
  const service = await serviceRepository.findByPk(id, {
    include: [
      {
        model: db.Asset,
        as: "assets",
        attributes: ["id", "mediaType", "key", "url", "thumb"],
      },
    ],
  });
  if (!service) throw new AppError(400, "failed to find service");
  if (service.status === SERVICES_STATUS.draft)
    throw new AppError(400, "service is in draft");
  const hasStatus =
    status === SERVICES_STATUS.approved || status === SERVICES_STATUS.rejected;
  const hasPause = typeof isPaused === "boolean";
  if (!hasStatus && !hasPause)
    throw new AppError(400, "failed to process request");

  let event = null;
  if (status === SERVICES_STATUS.approved) {
    if (service.status !== SERVICES_STATUS.approved) {
      assertServiceReadyForApproval(service);
    }
    service.status = SERVICES_STATUS.approved;
    event = NOTIFICATION_EVENTS.SERVICE.APPROVED;
  } else if (status === SERVICES_STATUS.rejected) {
    if (!rejectionReason?.trim())
      throw new AppError(400, "rejection reason is required");
    service.status = SERVICES_STATUS.rejected;
    service.isPaused = false;
    service.rejectionReason = rejectionReason;
    event = NOTIFICATION_EVENTS.SERVICE.REJECTED;
  } else if (status !== undefined && status !== null && status !== "") {
    throw new AppError(400, "failed to process request");
  }

  if (hasPause) {
    if (service.status !== SERVICES_STATUS.approved) {
      throw new AppError(
        400,
        "Only approved services can be paused or resumed",
      );
    }
    service.isPaused = isPaused;
    event = isPaused
      ? NOTIFICATION_EVENTS.SERVICE.PAUSED
      : NOTIFICATION_EVENTS.SERVICE.RESUMED;
  }

  await service.save();
  if (event) notificationQueue.add(event, { serviceId: id });
  return;
}
async function pauseResumeService(id, action, auth) {
  const serviceId = hashIdUtil.hashIdDecode(id);
  const service = await serviceRepository.findOne({
    where: { id: serviceId, serviceProviderId: auth.relatedId },
  });
  if (!service) throw new AppError(400, "failed to find service");
  if (service.status !== SERVICES_STATUS.approved) {
    throw new AppError(
      409,
      "Only approved services can be paused or resumed",
      true,
      "Only approved services can be paused or resumed",
    );
  }
  service.isPaused = action === SERVICE_ACTIONS.PAUSE;
  await service.save();
  const event =
    action === SERVICE_ACTIONS.PAUSE
      ? NOTIFICATION_EVENTS.SERVICE.PAUSED
      : NOTIFICATION_EVENTS.SERVICE.RESUMED;
  notificationQueue.add(event, { serviceId });
  return;
}

async function requestApproval(serviceId, providerId) {
  await assertCompanyCanPublish(providerId);
  const service = await serviceRepository.findOne({
    where: { id: serviceId, serviceProviderId: providerId },
  });
  if (!service) throw new AppError(400, "failed to find service");
  if (
    service.status !== SERVICES_STATUS.draft &&
    service.status !== SERVICES_STATUS.rejected
  )
    throw new AppError(400, "service is not eligible for approval");

  await assertCategoryVerified(providerId, service.subcategoryId);

  service.status = SERVICES_STATUS.pending;
  await service.save();
  const event = NOTIFICATION_EVENTS.SERVICE.REQUESTED_REVIEW;
  notificationQueue.add(event, { serviceId: service.id });
}
/* ---------------- Ratings & Favorites ---------------- */
async function updateServiceRating(
  {
    serviceId,
    newRating = 0,
    isUpdate = false,
    oldRating = null,
    isDelete = false,
  } = {},
  t,
) {
  if (
    !isDelete &&
    (!Number.isInteger(Number(newRating)) ||
      Number(newRating) < 1 ||
      Number(newRating) > 5)
  ) {
    throw new AppError(400, "invalid rating");
  }
  const service = await serviceRepository.findByPk(serviceId);
  if (!service) throw new AppError(404, "service not found");

  let { totalReviews = 0, rating: currentRating = 0 } = service;

  if (isDelete) {
    if (totalReviews <= 1) {
      totalReviews = 0;
      currentRating = 0;
    } else {
      totalReviews -= 1;
      currentRating =
        (currentRating * (totalReviews + 1) - newRating) / totalReviews;
    }
  } else if (isUpdate && oldRating !== null) {
    currentRating =
      (currentRating * totalReviews - oldRating + newRating) / totalReviews;
  } else {
    totalReviews += 1;
    currentRating =
      (currentRating * (totalReviews - 1) + newRating) / totalReviews;
  }

  return await service.update(
    { rating: currentRating, totalReviews },
    { transaction: t },
  );
}
async function alterFavorite(serviceId, userId, status) {
  if (status === "add") {
    await db.Favorite.create({ serviceId, userId });
  } else if (status === "remove") {
    await db.Favorite.destroy({ where: { serviceId, userId } });
  } else {
    throw new AppError(500, "invalid status");
  }
}
const serviceServices = {
  requestApproval,
  restoreService,
  createService,
  getAllServices,
  pauseResumeService,
  getServiceByIdPublic,
  updateService,
  alterServiceStatus,
  getServiceProfileForAdminAndSP,
  updateServiceRating,
  recomputeServiceReviewAggregates,
  alterFavorite,
  getClientServices,
};

export default serviceServices;
