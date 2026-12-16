import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";

export function create(data) {
  return db.Dispute.create(data);
}

export function findById(id) {
  return db.Dispute.findByPk(id);
}

export async function findAll({ page = 1, limit = 20, filters }) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const offset = (safePage - 1) * safeLimit;
  const where = {};
  if (filters.status) where.status = filters.status;
  if (filters.orderId) where.orderId = filters.orderId;
  if (filters.resolution) where.resolution = filters.resolution;
  if (filters.userId) where.userId = filters.userId;
  if (filters.serviceProviderId)
    where.serviceProviderId = filters.serviceProviderId;
  const { rows, count } = await db.Dispute.findAndCountAll({
    where,
    include: [
      {
        model: db.Order,
        attributes: [
          "id",
          "status",
          "amount",
          "currency",
          "stripePaymentIntentId",
          "relatedType",
          "createdAt",
          "deliveredAt",
          "reviewEndsAt",
          "cancelledAt",
          "cancelledBy",
          "cancellationReason",
          "declineReason",
          "refundMethod",
          "refundedAt",
          "userId",
          "serviceProviderId",
        ],
        required: false,
        include: [
          { model: db.Service, attributes: ["id", "title"], required: false },
          {
            model: db.User,
            attributes: ["id", "firstName", "lastName", "email"],
            required: false,
          },
          {
            model: db.ServiceProvider,
            attributes: ["id", "name", "email", "isVerified"],
            required: false,
          },
        ],
      },
    ],
    limit: safeLimit,
    offset,
    order: [["createdAt", "DESC"]],
  });
  return {
    meta: {
      total: count,
      page: safePage,
      limit: safeLimit,
      pages: Math.ceil(count / safeLimit) || 1,
      totalPages: Math.ceil(count / safeLimit) || 1,
    },
    rows,
  };
}

export async function updateDispute(filters, updates) {
  const dispute = await db.Dispute.findOne({ where: filters });
  if (!dispute)
    throw new AppError(404, "Dispute not found", false, "Dispute not found");
  await dispute.update(updates);
  return dispute;
}

export async function getProviderCancellationStats(serviceProviderId) {
  const [cancelledByProvider, totalOrders] = await Promise.all([
    db.Order.count({
      where: {
        serviceProviderId,
        cancelledBy: "provider",
        status: "cancelled",
      },
    }),
    db.Order.count({ where: { serviceProviderId } }),
  ]);
  return { cancelledByProvider, totalOrders };
}

const disputeRepository = {
  create,
  findById,
  findAll,
  updateDispute,
  getProviderCancellationStats,
};

export default disputeRepository;
