import { SERVICES_STATUS } from "../../configs/constants.js";
import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { Op } from "sequelize";

const PROVIDER_LIVE_ORDER_STATUSES = [
  "active",
  "pending_acceptance",
  "pending_completion",
  "completed",
];

function buildProviderOrderWhere(SPId, filters = {}) {
  const where = {
    serviceProviderId: SPId,
  };
  if (filters.type) {
    where.relatedType = filters.type;
  }
  if (filters.serviceId) {
    const decodedServiceId = hashIdUtil.hashIdDecode(filters.serviceId);
    const numericServiceId = Number(filters.serviceId);
    if (decodedServiceId) {
      where.serviceId = decodedServiceId;
    } else if (Number.isInteger(numericServiceId) && numericServiceId > 0) {
      where.serviceId = numericServiceId;
    } else {
      // An unusable filter must match nothing rather than widen the query.
      where.serviceId = null;
    }
  }
  if (filters.relatedId) {
    const decodedRelatedId = hashIdUtil.hashIdDecode(filters.relatedId);
    const numericRelatedId = Number(filters.relatedId);
    if (decodedRelatedId) {
      where.relatedId = decodedRelatedId;
    } else if (Number.isInteger(numericRelatedId) && numericRelatedId > 0) {
      where.relatedId = numericRelatedId;
    } else {
      where.relatedId = null;
    }
  }
  // free-text search across service title, client identity and hashed order id
  const search = typeof filters.search === "string" ? filters.search.trim() : "";
  if (search) {
    const like = `%${search}%`;
    const or = [
      { "$Service.title$": { [Op.iLike]: like } },
      { "$User.first_name$": { [Op.iLike]: like } },
      { "$User.last_name$": { [Op.iLike]: like } },
      { "$User.email$": { [Op.iLike]: like } },
    ];
    const decodedOrderId = hashIdUtil.hashIdDecode(search);
    if (decodedOrderId) or.push({ id: decodedOrderId });
    where[Op.or] = or;
  }
  return where;
}

function providerOrderInclude() {
  return [
    {
      model: db.Dispute,
      attributes: ["id", "status"],
      required: false, // LEFT JOIN
    },
    {
      model: db.Service,
      attributes: ["title"],
      // Keep the order visible even if the service was soft-deleted.
      required: false,
    },
    {
      model: db.User,
      attributes: ["id", "firstName", "lastName", "email"],
      required: false,
    },
    {
      model: db.Payout,
      required: false,
    },
  ];
}

export async function getOrdersForSP(SPId, filters = {}) {
  // pagination (safe & predictable)
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Number(filters.limit) || 20, 100);
  const offset = (page - 1) * limit;
  const baseWhere = buildProviderOrderWhere(SPId, filters);
  const where = { ...baseWhere };
  // order status filter
  if (filters.status) {
    where.status = filters.status;
  } else {
    where.status = [...PROVIDER_LIVE_ORDER_STATUSES];
  }
  // filter: only disputed orders
  if (filters.onlyDisputed === true || filters.onlyDisputed === "true") {
    where["$Dispute.id$"] = { [Op.ne]: null };
  }
  // filter: specific dispute status
  if (filters.disputeStatus) {
    where["$Dispute.status$"] = filters.disputeStatus;
  }
  const { rows, count } = await db.Order.findAndCountAll({
    where,
    include: providerOrderInclude(),
    limit,
    offset,
    subQuery: false,
    distinct: true,
    order: [["createdAt", "DESC"]],
  });

  // Tab counts use the same provider/search/type scope as the list so the
  // numbers always agree with what each tab will load.
  const countFor = (status, extra = {}) =>
    db.Order.count({
      where: {
        ...baseWhere,
        ...(status
          ? {
              status: Array.isArray(status)
                ? { [Op.in]: status }
                : status,
              ...extra,
            }
          : extra),
      },
      include: providerOrderInclude(),
      distinct: true,
      col: "id",
    });
  const [allCount, activeCount, pendingCount, deliveredCount, completedCount, cancelledCount, refundedCount, disputedCount] =
    await Promise.all([
      countFor(PROVIDER_LIVE_ORDER_STATUSES),
      countFor("active"),
      countFor("pending_acceptance"),
      countFor("pending_completion"),
      countFor("completed"),
      countFor("cancelled"),
      countFor("refunded"),
      countFor(PROVIDER_LIVE_ORDER_STATUSES, { "$Dispute.id$": { [Op.ne]: null } }),
    ]);

  return {
    data: rows,
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit),
      counts: {
        all: allCount,
        active: activeCount,
        pending: pendingCount,
        delivered: deliveredCount,
        completed: completedCount,
        disputed: disputedCount,
        cancelled: cancelledCount,
        refunded: refundedCount,
      },
    },
  };
}

export async function getServiceForPayment({ serviceId, optionId, type }) {
  const include = [];
  if (type === "oneTime") {
    include.push({
      model: db.Variant,
      as: "variants",
      where: { id: optionId },
      required: true,
    });
  } else if (type === "timeline") {
    include.push({
      model: db.Timeline,
      as: "timelines",
      where: { id: optionId },
      required: true,
    });
  }
  const service = await db.Service.findOne({
    raw: true,
    nest: true,
    where: { id: serviceId, status: SERVICES_STATUS.approved },
    include,
  });
  if (!service) throw new AppError(500, "failed to find service", false);
  return service;
}

export async function createOrder(data, t) {
  return await db.Order.create(data, {
    transaction: t,
  });
}

export async function findOrderByPaymentIntentId(
  stripePaymentIntentId,
  transaction = null,
) {
  return await db.Order.findOne({
    where: { stripePaymentIntentId },
    transaction,
  });
}

export async function serviceProviderFindOrder({ orderId, SPID, transaction }) {
  return await db.Order.findOne({
    where: {
      id: orderId,
      status: "active",
      serviceProviderId: SPID,
    },
    transaction,
    ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
  });
}

const SOFT_DEADLINE_WINDOW_MS = 24 * 60 * 60 * 1000;

function clientOrderUrgencyRank(row, nowMs) {
  const disputeStatus = String(row.Dispute?.status || "");
  if (
    ["open", "in_review"].includes(disputeStatus) ||
    row.status === "pending_completion"
  ) {
    return 0;
  }
  if (["pending_acceptance", "active"].includes(row.status)) {
    const deadline =
      row.status === "pending_acceptance"
        ? row.acceptanceDeadline
        : row.dueAt;
    if (
      deadline &&
      new Date(deadline).getTime() <= nowMs + SOFT_DEADLINE_WINDOW_MS
    ) {
      return 0;
    }
    return 1;
  }
  return 2;
}

function clientOrderIncludes() {
  return [
    {
      model: db.Dispute,
      attributes: [
        "id",
        "status",
        "reason",
        "resolution",
        "resolvedAt",
        "createdAt",
        "updatedAt",
      ],
      required: false, // LEFT JOIN
    },
    {
      model: db.Service,
      attributes: ["title"],
      required: false,
    },
  ];
}

export async function getOrdersForClient(userId, filters = {}) {
  const requestedPage = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Number(filters.limit) || 20, 100);
  const where = {
    userId: userId,
  };
  if (filters.status) {
    where.status = filters.status;
  } else {
    where.status = [
      "pending_acceptance",
      "active",
      "pending_completion",
      "completed",
      "refunded",
      "cancelled",
    ];
  }
  // optional order filters
  if (filters.type) {
    where.relatedType = filters.type;
  }
  if (filters.serviceId) {
    where.serviceId = filters.serviceId;
  }
  // Free-text search across the service title and hashed order id. The client
  // only ever sees their own orders, so the userId filter stays in place.
  const search =
    typeof filters.search === "string" ? filters.search.trim() : "";
  if (search) {
    const like = `%${search}%`;
    const or = [{ "$Service.title$": { [Op.iLike]: like } }];
    const decodedOrderId = hashIdUtil.hashIdDecode(search);
    if (decodedOrderId) or.push({ id: decodedOrderId });
    where[Op.or] = or;
  }
  const onlyDisputed =
    filters.onlyDisputed === true || filters.onlyDisputed === "true";
  if (filters.disputeStatus) {
    where["$Dispute.status$"] = filters.disputeStatus;
  } else if (onlyDisputed) {
    // "Disputed" in the client order list means a case that still needs
    // attention. Resolved and refunded disputes stay in the normal history.
    where["$Dispute.status$"] = { [Op.in]: ["open", "in_review"] };
  }

  // Order across every matching order before paginating so an older order
  // that needs attention cannot be stranded on a later page behind newer
  // completed orders. Only ids and urgency fields are loaded in this pass.
  const priorityRows = await db.Order.findAll({
    where,
    include: clientOrderIncludes(),
    attributes: ["id", "status", "dueAt", "acceptanceDeadline", "createdAt"],
    subQuery: false,
  });
  const nowMs = Date.now();
  const sorted = [...priorityRows].sort((a, b) => {
    const rankDiff =
      clientOrderUrgencyRank(a, nowMs) - clientOrderUrgencyRank(b, nowMs);
    if (rankDiff) return rankDiff;
    const createdDiff =
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (createdDiff) return createdDiff;
    return Number(b.id) - Number(a.id);
  });

  const total = sorted.length;
  const totalPages = Math.ceil(total / limit);
  const page = totalPages > 0 ? Math.min(requestedPage, totalPages) : 1;
  const offset = (page - 1) * limit;
  const pageIds = sorted.slice(offset, offset + limit).map((row) => row.id);

  let rows = [];
  if (pageIds.length > 0) {
    const fullRows = await db.Order.findAll({
      where: { id: { [Op.in]: pageIds } },
      include: [
        ...clientOrderIncludes(),
        {
          model: db.ServiceProvider,
          attributes: ["name", "image", "isVerified"],
          required: false,
        },
      ],
      subQuery: false,
    });
    const byId = new Map(fullRows.map((row) => [Number(row.id), row]));
    rows = pageIds.map((id) => byId.get(Number(id))).filter(Boolean);
  }

  // Variant / cohort label for the purchased option. Kept as one batched
  // lookup per order type instead of two extra joins on every list query.
  const timelineIds = rows
    .filter((row) => row.relatedType === "timeline")
    .map((row) => row.relatedId);
  const variantIds = rows
    .filter((row) => row.relatedType === "oneTime")
    .map((row) => row.relatedId);
  const [timelines, variants] = await Promise.all([
    timelineIds.length
      ? db.Timeline.findAll({
          where: { id: { [Op.in]: timelineIds } },
          attributes: ["id", "label"],
        })
      : [],
    variantIds.length
      ? db.Variant.findAll({
          where: { id: { [Op.in]: variantIds } },
          attributes: ["id", "label"],
        })
      : [],
  ]);
  const relatedLabels = new Map([
    ...timelines.map((row) => [`timeline:${row.id}`, row.label]),
    ...variants.map((row) => [`oneTime:${row.id}`, row.label]),
  ]);
  for (const row of rows) {
    row.setDataValue(
      "relatedLabel",
      relatedLabels.get(`${row.relatedType}:${row.relatedId}`) || null,
    );
  }
  return {
    data: rows,
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}
export async function findOrderById(orderId) {
  return await db.Order.findByPk(orderId, { raw: true });
}

export async function getOrdersAdmin(filters = {}) {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Number(filters.limit) || 20, 100);
  const offset = (page - 1) * limit;
  const where = {};
  if (filters.status) where.status = filters.status;
  if (filters.type) where.relatedType = filters.type;
  if (filters.serviceProviderId)
    where.serviceProviderId = filters.serviceProviderId;
  if (filters.orderId) {
    const decodedOrderId = hashIdUtil.hashIdDecode(filters.orderId);
    where.id = decodedOrderId || -1;
  }
  const include = [
    { model: db.Service, attributes: ["id", "title"], required: false },
    {
      model: db.User,
      attributes: ["id", "firstName", "lastName", "email"],
      required: false,
    },
    {
      model: db.Dispute,
      attributes: ["id", "status"],
      required: false,
    },
    { model: db.Payout, required: false },
  ];
  if (filters.onlyDisputed) {
    where["$Dispute.id$"] = { [Op.ne]: null };
  }
  if (filters.disputeStatus) {
    where["$Dispute.status$"] = filters.disputeStatus;
  }
  const { rows, count } = await db.Order.findAndCountAll({
    where,
    include,
    limit,
    offset,
    distinct: true,
    order: [["createdAt", "DESC"]],
  });
  return {
    data: rows,
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit),
    },
  };
}

export async function getOrderById(orderId) {
  return await db.Order.findByPk(orderId, {
    include: [
      { model: db.Service, attributes: ["id", "title"], required: false },
      {
        model: db.User,
        attributes: ["id", "firstName", "lastName", "email"],
        required: false,
      },
      { model: db.Dispute, required: false },
      { model: db.Payout, required: false },
    ],
  });
}

export async function getOrderDetailById(orderId) {
  return await db.Order.findByPk(orderId, {
    include: [
      {
        model: db.Service,
        attributes: ["id", "title", "type", "sessions", "meetingLink"],
        required: false,
      },
      {
        model: db.ServiceProvider,
        attributes: ["id", "name", "image"],
        required: false,
      },
      {
        model: db.User,
        attributes: ["id", "firstName", "lastName", "email"],
        required: false,
      },
      { model: db.Dispute, required: false },
      { model: db.Payout, required: false },
    ],
  });
}

export async function getRelatedOrderItem(order) {
  if (!order) return null;
  if (order.relatedType === "timeline") {
    return db.Timeline.findByPk(order.relatedId);
  }
  return db.Variant.findByPk(order.relatedId);
}

export const checkIfUserBoughtService = async (userId, serviceId) => {
  const bought = db.Order.findAll({
    attributes: ["relatedId"],
    where: {
      userId,
      serviceId,
      status: {
        [Op.in]: [
          "pending_acceptance",
          "active",
          "completed",
          "pending_completion",
        ],
      },
    },
  });
  return bought;
};
const orderRepository = {
  serviceProviderFindOrder,
  findOrderById,
  getOrdersAdmin,
  getOrderById,
  getOrderDetailById,
  getRelatedOrderItem,
  getOrdersForSP,
  getOrdersForClient,
  getServiceForPayment,
  createOrder,
  findOrderByPaymentIntentId,
  checkIfUserBoughtService,
};
export default orderRepository;
