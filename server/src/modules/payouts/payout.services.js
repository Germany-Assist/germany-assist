import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { Op } from "sequelize";
import { v4 as uuidv4 } from "uuid";

function eurosFromCents(value) {
  return Number(((Number(value) || 0) / 100).toFixed(2));
}

function serializeWithdrawal(withdrawal) {
  const plain = withdrawal.toJSON ? withdrawal.toJSON() : withdrawal;
  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    amount: Number(plain.amount),
    currency: String(plain.currency || "eur").toLowerCase(),
    destination: plain.destination,
    status: plain.status,
    reference: plain.reference,
    adminNote: plain.adminNote,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
}

async function sumWithdrawals(serviceProviderId, statuses) {
  const value = await db.Withdrawal.sum("amount", {
    where: { serviceProviderId, status: { [Op.in]: statuses } },
  });
  return Number(value) || 0;
}

export async function getSummary(serviceProviderId) {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [
    balanceCents,
    escrowCents,
    monthCents,
    openDisputes,
    activeServices,
    totalOrders,
    activeStudents,
    pendingWithdrawals,
    processingWithdrawals,
    paidWithdrawals,
  ] = await Promise.all([
    db.Payout.sum("amountToPay", {
      where: { serviceProviderId, status: "pending" },
    }),
    db.Order.sum("amount", {
      where: { serviceProviderId, status: "pending_completion" },
    }),
    db.Payout.sum("amountToPay", {
      where: {
        serviceProviderId,
        status: "pending",
        createdAt: { [Op.gte]: monthStart },
      },
    }),
    db.Dispute.count({
      where: { serviceProviderId, status: { [Op.in]: ["open", "in_review"] } },
    }),
    db.Service.count({
      where: { serviceProviderId, status: "approved" },
    }),
    db.Order.count({
      where: {
        serviceProviderId,
        status: { [Op.in]: ["active", "pending_completion", "completed"] },
      },
    }),
    db.Order.count({
      distinct: true,
      col: "userId",
      where: {
        serviceProviderId,
        status: { [Op.in]: ["active", "pending_completion"] },
      },
    }),
    sumWithdrawals(serviceProviderId, ["requested"]),
    sumWithdrawals(serviceProviderId, ["processing"]),
    sumWithdrawals(serviceProviderId, ["paid"]),
  ]);

  const balance = eurosFromCents(balanceCents);
  const reserved = pendingWithdrawals + processingWithdrawals;
  const available = Math.max(Number((balance - reserved).toFixed(2)), 0);

  return {
    balance,
    available,
    escrow: eurosFromCents(escrowCents),
    monthRevenue: eurosFromCents(monthCents),
    openDisputes,
    activeServices,
    totalOrders,
    activeStudents,
    withdrawals: {
      requested: pendingWithdrawals,
      processing: processingWithdrawals,
      paid: paidWithdrawals,
    },
  };
}

export async function getTransactions(serviceProviderId, filters = {}) {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Number(filters.limit) || 20, 100);
  const where = { serviceProviderId };

  if (filters.status && filters.status !== "all") {
    where.status = filters.status;
  }
  if (filters.from || filters.to) {
    where.createdAt = {};
    if (filters.from) where.createdAt[Op.gte] = new Date(filters.from);
    if (filters.to) where.createdAt[Op.lte] = new Date(filters.to);
  }

  const { rows, count } = await db.Payout.findAndCountAll({
    where,
    include: [
      {
        model: db.Order,
        include: [
          { model: db.Service, attributes: ["id", "title"] },
          { model: db.User, attributes: ["id", "firstName", "lastName"] },
        ],
      },
    ],
    order: [["createdAt", "DESC"]],
    limit,
    offset: (page - 1) * limit,
  });

  return {
    data: rows.map((payout) => {
      const plain = payout.toJSON();
      const order = plain.Order || {};
      return {
        id: hashIdUtil.hashIdEncode(plain.id),
        orderId: order.id ? hashIdUtil.hashIdEncode(order.id) : null,
        service: order.Service
          ? {
              id: hashIdUtil.hashIdEncode(order.Service.id),
              title: order.Service.title,
            }
          : null,
        client: order.User
          ? {
              id: hashIdUtil.hashIdEncode(order.User.id),
              name: [order.User.firstName, order.User.lastName]
                .filter(Boolean)
                .join(" "),
            }
          : null,
        gross: eurosFromCents(plain.amount),
        net: eurosFromCents(plain.amountToPay),
        currency: String(plain.currency || "eur").toLowerCase(),
        status: plain.status,
        date: plain.createdAt,
      };
    }),
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 1,
    },
  };
}

export async function listWithdrawals(serviceProviderId) {
  const rows = await db.Withdrawal.findAll({
    where: { serviceProviderId },
    order: [["createdAt", "DESC"]],
  });
  return rows.map(serializeWithdrawal);
}

export async function requestWithdrawal(serviceProviderId, payload) {
  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount < 50) {
    throw new AppError(
      422,
      "Minimum withdrawal is €50",
      true,
      "Minimum withdrawal is €50",
    );
  }
  if (!payload.destination || !String(payload.destination).trim()) {
    throw new AppError(
      422,
      "A destination account is required",
      true,
      "A destination account is required",
    );
  }

  const summary = await getSummary(serviceProviderId);
  if (amount > summary.available) {
    throw new AppError(
      422,
      `Insufficient available balance. Available: €${summary.available.toFixed(2)}`,
      true,
      "Insufficient available balance",
    );
  }

  const withdrawal = await db.Withdrawal.create({
    serviceProviderId,
    amount: Number(amount.toFixed(2)),
    destination: String(payload.destination).trim().slice(0, 255),
    reference: `WD-${uuidv4().slice(0, 8).toUpperCase()}`,
    status: "requested",
  });

  return serializeWithdrawal(withdrawal);
}

export async function cancelWithdrawal(serviceProviderId, withdrawalId) {
  const withdrawal = await db.Withdrawal.findOne({
    where: { id: withdrawalId, serviceProviderId },
  });
  if (!withdrawal) {
    throw new AppError(404, "Withdrawal not found", true, "Withdrawal not found");
  }
  if (withdrawal.status !== "requested") {
    throw new AppError(
      409,
      "Only pending withdrawals can be cancelled",
      true,
      "Only pending withdrawals can be cancelled",
    );
  }
  await withdrawal.update({ status: "cancelled" });
  return serializeWithdrawal(withdrawal);
}

const payoutService = {
  getSummary,
  getTransactions,
  listWithdrawals,
  requestWithdrawal,
  cancelWithdrawal,
  serializeWithdrawal,
};

export default payoutService;
