import { SERVICES_STATUS } from "../../configs/constants.js";
import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { Op, fn, col, where as sqlWhere } from "sequelize";

const ACTIVE_DISPUTE_STATUSES = ["open", "in_review"];
const PROVIDER_ORDER_VIEWS = [
  "all",
  "needs_action",
  "in_progress",
  "completed",
  "closed",
];
const PROVIDER_ORDER_SORTS = {
  newest: [
    ["createdAt", "DESC"],
    ["id", "DESC"],
  ],
  oldest: [
    ["createdAt", "ASC"],
    ["id", "ASC"],
  ],
  amount_desc: [
    ["amount", "DESC"],
    ["id", "DESC"],
  ],
  amount_asc: [
    ["amount", "ASC"],
    ["id", "ASC"],
  ],
};

function providerOrderViewCondition(view) {
  if (view === "needs_action") {
    return {
      [Op.or]: [
        { status: "pending_acceptance" },
        {
          status: { [Op.in]: ["pending_acceptance", "active"] },
          cancellationRequestedBy: "client",
        },
        { "$Dispute.status$": { [Op.in]: ACTIVE_DISPUTE_STATUSES } },
      ],
    };
  }
  if (view === "in_progress") {
    return { status: { [Op.in]: ["active", "pending_completion"] } };
  }
  if (view === "completed") {
    return { status: "completed" };
  }
  if (view === "closed") {
    return { status: { [Op.in]: ["cancelled", "refunded"] } };
  }
  return null;
}

function combineWhere(conditions) {
  const active = conditions.filter(Boolean);
  if (active.length === 0) return {};
  if (active.length === 1) return active[0];
  return { [Op.and]: active };
}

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
      {
        [Op.or]: [
          { "$User.first_name$": { [Op.iLike]: like } },
          { "$User.last_name$": { [Op.iLike]: like } },
        ],
      },
      sqlWhere(
        fn(
          "concat",
          col("User.first_name"),
          " ",
          col("User.last_name"),
        ),
        { [Op.iLike]: like },
      ),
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
  const listConditions = [baseWhere];
  // Exact status filter stays supported for legacy links and finance.
  if (filters.status) {
    listConditions.push({ status: filters.status });
  }
  const requestedView =
    typeof filters.view === "string" ? filters.view : "all";
  const view = PROVIDER_ORDER_VIEWS.includes(requestedView)
    ? requestedView
    : "all";
  listConditions.push(providerOrderViewCondition(view));
  const onlyDisputed =
    filters.onlyDisputed === true || filters.onlyDisputed === "true";
  // "Disputed" means an active dispute; resolved/cancelled cases stay history.
  if (onlyDisputed) {
    listConditions.push({
      "$Dispute.status$": { [Op.in]: ACTIVE_DISPUTE_STATUSES },
    });
  }
  // filter: specific dispute status
  if (filters.disputeStatus) {
    listConditions.push({ "$Dispute.status$": filters.disputeStatus });
  }
  const where = combineWhere(listConditions);
  const sortKey =
    typeof filters.sort === "string" &&
    Object.prototype.hasOwnProperty.call(PROVIDER_ORDER_SORTS, filters.sort)
      ? filters.sort
      : "newest";
  const { rows, count } = await db.Order.findAndCountAll({
    where,
    include: providerOrderInclude(),
    limit,
    offset,
    subQuery: false,
    distinct: true,
    order: PROVIDER_ORDER_SORTS[sortKey],
  });

  // View and status counts use the same provider/search/type scope as the
  // list so the numbers always agree with what each tab will load.
  const countFor = (...conditions) =>
    db.Order.count({
      where: combineWhere([baseWhere, ...conditions]),
      include: providerOrderInclude(),
      distinct: true,
      col: "id",
    });
  const activeDisputeWhere = {
    "$Dispute.status$": { [Op.in]: ACTIVE_DISPUTE_STATUSES },
  };
  const [
    allCount,
    activeCount,
    pendingCount,
    deliveredCount,
    completedCount,
    cancelledCount,
    refundedCount,
    disputedCount,
    needsActionCount,
    inProgressCount,
    closedViewCount,
  ] = await Promise.all([
    countFor(),
    countFor({ status: "active" }),
    countFor({ status: "pending_acceptance" }),
    countFor({ status: "pending_completion" }),
    countFor({ status: "completed" }),
    countFor({ status: "cancelled" }),
    countFor({ status: "refunded" }),
    countFor(activeDisputeWhere),
    countFor(providerOrderViewCondition("needs_action")),
    countFor(providerOrderViewCondition("in_progress")),
    countFor(providerOrderViewCondition("closed")),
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
      views: {
        all: allCount,
        needsAction: needsActionCount,
        inProgress: inProgressCount,
        completed: completedCount,
        closed: closedViewCount,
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
  // Group totals cover the entire filtered result set, not just one page.
  const groupCounts = { attention: 0, inProgress: 0, closed: 0 };
  for (const row of priorityRows) {
    if (clientOrderUrgencyRank(row, nowMs) === 0) {
      groupCounts.attention += 1;
    } else if (
      ["pending_acceptance", "active", "pending_completion"].includes(row.status)
    ) {
      groupCounts.inProgress += 1;
    } else {
      groupCounts.closed += 1;
    }
  }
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
          attributes: ["id", "name", "image", "isVerified"],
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
      groupCounts,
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
      model: db.ServiceProvider,
      attributes: ["id", "name", "image", "isVerified"],
      required: false,
    },
    {
      model: db.User,
      attributes: ["id", "firstName", "lastName", "email"],
      required: false,
    },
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
      required: false,
    },
    { model: db.Payout, required: false },
  ];
  const search = typeof filters.search === "string" ? filters.search.trim() : "";
  if (search) {
    const like = `%${search}%`;
    const or = [
      { "$Service.title$": { [Op.iLike]: like } },
      { "$User.first_name$": { [Op.iLike]: like } },
      { "$User.last_name$": { [Op.iLike]: like } },
      sqlWhere(
        fn("concat", col("User.first_name"), " ", col("User.last_name")),
        { [Op.iLike]: like },
      ),
      { "$User.email$": { [Op.iLike]: like } },
      { "$ServiceProvider.name$": { [Op.iLike]: like } },
    ];
    const decodedOrderId = hashIdUtil.hashIdDecode(search);
    if (decodedOrderId) or.push({ id: decodedOrderId });
    where[Op.or] = or;
  }
  if (filters.onlyDisputed) {
    where["$Dispute.id$"] = { [Op.ne]: null };
  }
  if (filters.disputeStatus) {
    if (filters.disputeStatus === "active") {
      where["$Dispute.status$"] = { [Op.in]: ACTIVE_DISPUTE_STATUSES };
    } else if (filters.disputeStatus === "cancelled") {
      // A cancelled dispute is stored as resolved with resolution "cancelled".
      where["$Dispute.status$"] = "resolved";
      where["$Dispute.resolution$"] = "cancelled";
    } else if (["open", "in_review", "resolved"].includes(filters.disputeStatus)) {
      where["$Dispute.status$"] = filters.disputeStatus;
    } else {
      // Unknown values must not reach the Postgres enum.
      where.id = -1;
    }
  }
  const { rows, count } = await db.Order.findAndCountAll({
    where,
    include,
    limit,
    offset,
    distinct: true,
    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
  });
  const timelineIds = rows
    .filter((row) => row.relatedType === "timeline")
    .map((row) => row.relatedId);
  const variantIds = rows
    .filter((row) => row.relatedType === "oneTime")
    .map((row) => row.relatedId);
  if (timelineIds.length || variantIds.length) {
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
  }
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
        model: db.ServiceProvider,
        attributes: ["id", "name", "image", "isVerified"],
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
