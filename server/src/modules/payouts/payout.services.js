import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { Op } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import { sequelize } from "../../configs/database.js";
import socketNotificationServices from "../../sockets/services/notificationService.js";
import { isProviderNotificationEnabled } from "../../utils/providerPreferences.util.js";
import { errorLogger } from "../../utils/loggers.js";
import { endOfUtcDay } from "../../utils/date.util.js";
import { orderAmountCents, splitPayout } from "../../utils/money.util.js";
import { PLATFORM_FEE_RATE } from "../../configs/serverConfig.js";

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
    payoutReference: plain.payoutReference || null,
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

const ORDER_STATES = [
  "pending_acceptance",
  "active",
  "pending_completion",
  "completed",
  "cancelled",
  "refunded",
];
const OPEN_DISPUTE_STATUSES = ["open", "in_review"];

function emptyMoneyBucket() {
  return { count: 0, grossCents: 0, feeCents: 0, netCents: 0 };
}

function addToBucket(bucket, count = 1, grossCents = 0, feeCents = 0, netCents = 0) {
  bucket.count += count;
  bucket.grossCents += grossCents;
  bucket.feeCents += feeCents;
  bucket.netCents += netCents;
}

function serializeBucket(bucket) {
  return {
    count: bucket.count,
    gross: eurosFromCents(bucket.grossCents),
    fee: eurosFromCents(bucket.feeCents),
    net: eurosFromCents(bucket.netCents),
  };
}

/**
 * Aggregates provider orders into finance buckets. Legacy fixtures store
 * order amounts in euros while real Stripe orders store cents, so every row
 * goes through orderAmountCents() and splitPayout() instead of SQL SUM().
 * Cancelled and refunded orders keep their gross value for context but yield
 * no provider fee or net because the client payment is returned.
 */
function buildOrderBreakdown(orders) {
  const byStateRaw = Object.fromEntries(
    ORDER_STATES.map((state) => [state, emptyMoneyBucket()]),
  );
  const pending = {
    ...emptyMoneyBucket(),
    statuses: ["active", "pending_completion"],
  };
  const disputed = {
    ...emptyMoneyBucket(),
    statuses: [],
  };
  const totalEarnings = {
    ...emptyMoneyBucket(),
    statuses: ["completed"],
  };
  const otherStates = {
    ...emptyMoneyBucket(),
    statuses: ["pending_acceptance", "cancelled", "refunded"],
  };
  const all = emptyMoneyBucket();

  for (const order of orders) {
    const grossCents = orderAmountCents(order);
    const nonEarning =
      order.status === "cancelled" || order.status === "refunded";
    const { fee, net } = nonEarning
      ? { fee: 0, net: 0 }
      : splitPayout(grossCents);

    addToBucket(all, 1, grossCents, fee, net);

    const stateBucket = byStateRaw[order.status];
    if (stateBucket) addToBucket(stateBucket, 1, grossCents, fee, net);

    const disputeOpen =
      Boolean(order.Dispute) &&
      OPEN_DISPUTE_STATUSES.includes(String(order.Dispute.status || ""));
    if (disputeOpen) {
      if (!disputed.statuses.includes(order.status)) {
        disputed.statuses.push(order.status);
      }
      addToBucket(disputed, 1, grossCents, fee, net);
      continue;
    }

    if (["active", "pending_completion"].includes(order.status)) {
      addToBucket(pending, 1, grossCents, fee, net);
    } else if (order.status === "completed") {
      addToBucket(totalEarnings, 1, grossCents, fee, net);
    } else {
      addToBucket(otherStates, 1, grossCents, fee, net);
    }
  }

  return {
    all: serializeBucket(all),
    pendingEarnings: serializeBucket(pending),
    disputedEarnings: serializeBucket(disputed),
    totalEarnings: serializeBucket(totalEarnings),
    otherStates: serializeBucket(otherStates),
    byState: Object.fromEntries(
      ORDER_STATES.map((state) => [state, serializeBucket(byStateRaw[state])]),
    ),
  };
}

export async function getSummary(serviceProviderId) {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [
    balanceCents,
    monthCents,
    openDisputes,
    activeServices,
    totalOrders,
    activeStudents,
    pendingWithdrawals,
    processingWithdrawals,
    paidWithdrawals,
    orders,
  ] = await Promise.all([
    db.Payout.sum("amountToPay", {
      where: { serviceProviderId, status: "pending" },
    }),
    db.Payout.sum("amountToPay", {
      where: {
        serviceProviderId,
        status: "pending",
        createdAt: { [Op.gte]: monthStart },
      },
    }),
    db.Dispute.count({
      where: { serviceProviderId, status: { [Op.in]: OPEN_DISPUTE_STATUSES } },
    }),
    db.Service.count({
      where: { serviceProviderId, status: "approved", isPaused: false },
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
    db.Order.findAll({
      where: { serviceProviderId },
      attributes: [
        "id",
        "status",
        "amount",
        "stripePaymentIntentId",
        "dueAt",
        "acceptanceDeadline",
        "createdAt",
      ],
      include: [
        {
          model: db.Dispute,
          attributes: ["id", "status"],
          required: false,
        },
      ],
    }),
  ]);

  const balance = eurosFromCents(balanceCents);
  // Paid withdrawals have already left the wallet, so they must stay deducted
  // from the cumulative payout balance or the provider could withdraw twice.
  const reserved =
    pendingWithdrawals + processingWithdrawals + paidWithdrawals;
  const available = Math.max(Number((balance - reserved).toFixed(2)), 0);
  const orderBreakdown = buildOrderBreakdown(orders);
  const platformFeeRate = Number.isFinite(Number(PLATFORM_FEE_RATE))
    ? Math.min(Math.max(Number(PLATFORM_FEE_RATE), 0), 1)
    : 0.2;
  const platformFeePercent = Number((platformFeeRate * 100).toFixed(2));

  return {
    balance,
    available,
    // Pending earnings are shown net of the platform commission so the
    // provider only sees the amount they will actually receive.
    escrow: orderBreakdown.pendingEarnings.net,
    escrowGross: orderBreakdown.pendingEarnings.gross,
    monthRevenue: eurosFromCents(monthCents),
    openDisputes,
    activeServices,
    totalOrders,
    activeStudents,
    platformFeeRate,
    platformFeePercent,
    pendingEarnings: orderBreakdown.pendingEarnings,
    orderBreakdown,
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
  const rawFrom = typeof filters.from === "string" ? filters.from.trim() : "";
  const rawTo = typeof filters.to === "string" ? filters.to.trim() : "";
  const parseBound = (value, endOfDay = false) => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return endOfUtcDay(date);
    }
    return date;
  };
  const fromDate = parseBound(rawFrom);
  const toDate = parseBound(rawTo, true);
  if (fromDate && toDate && fromDate.getTime() > toDate.getTime()) {
    return {
      data: [],
      meta: { page, limit, total: 0, totalPages: 1 },
    };
  }
  if (fromDate || toDate) {
    where.createdAt = {};
    if (fromDate) where.createdAt[Op.gte] = fromDate;
    if (toDate) where.createdAt[Op.lte] = toDate;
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

export async function listWithdrawals(serviceProviderId, filters = {}) {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Math.max(Number(filters.limit) || 50, 1), 100);
  const { rows, count } = await db.Withdrawal.findAndCountAll({
    where: { serviceProviderId },
    order: [["createdAt", "DESC"]],
    limit,
    offset: (page - 1) * limit,
  });
  return {
    data: rows.map(serializeWithdrawal),
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 1,
    },
  };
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
  const transaction = await sequelize.transaction();
  try {
    // Serialise withdrawal requests per provider so two concurrent requests
    // cannot both spend the same available balance.
    const provider = await db.ServiceProvider.findByPk(serviceProviderId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!provider) {
      throw new AppError(
        404,
        "Service provider not found",
        true,
        "Service provider not found",
      );
    }

    const setting = await db.ProviderSetting.findOne({
      where: { serviceProviderId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const payoutMethod = setting?.payoutMethod || {};
    const holder = String(payoutMethod.holder || "").trim();
    const iban = String(payoutMethod.iban || "").replace(/\s+/g, "");
    if (!holder || !iban) {
      throw new AppError(
        422,
        "Save a payout method before requesting a withdrawal",
        true,
        "Save a payout method before requesting a withdrawal",
      );
    }
    const destination = `${holder} · ${
      String(payoutMethod.bank || "Bank").trim() || "Bank"
    } · ••••${iban.slice(-4)}`;

    const summary = await getSummary(serviceProviderId);
    if (amount > summary.available) {
      throw new AppError(
        422,
        `Insufficient available balance. Available: €${summary.available.toFixed(2)}`,
        true,
        "Insufficient available balance",
      );
    }

    const withdrawal = await db.Withdrawal.create(
      {
        serviceProviderId,
        amount: Number(amount.toFixed(2)),
        destination,
        reference: `WD-${uuidv4().slice(0, 8).toUpperCase()}`,
        status: "requested",
      },
      { transaction },
    );
    await transaction.commit();
    return serializeWithdrawal(withdrawal);
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
}

export async function cancelWithdrawal(serviceProviderId, withdrawalId) {
  const transaction = await sequelize.transaction();
  try {
    const withdrawal = await db.Withdrawal.findOne({
      where: { id: withdrawalId, serviceProviderId },
      transaction,
      lock: transaction.LOCK.UPDATE,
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
    await withdrawal.update({ status: "cancelled" }, { transaction });
    await transaction.commit();
    return serializeWithdrawal(withdrawal);
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
}

function decimalToCents(value) {
  return Math.round((Number(value) || 0) * 100);
}

function serializeAdminWithdrawal(withdrawal) {
  const plain = withdrawal.toJSON ? withdrawal.toJSON() : withdrawal;
  const provider = plain.ServiceProvider || plain.serviceProvider || null;
  return {
    ...serializeWithdrawal(plain),
    amountCents: decimalToCents(plain.amount),
    provider: provider
      ? {
          id: provider.id,
          name: provider.name,
          email: provider.email,
        }
      : null,
  };
}

export async function adminListWithdrawals(filters = {}) {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Number(filters.limit) || 50, 100);
  const where = {};
  if (filters.status && filters.status !== "all") {
    where.status = filters.status;
  }
  const { rows, count } = await db.Withdrawal.findAndCountAll({
    where,
    include: [{ model: db.ServiceProvider, attributes: ["id", "name", "email"] }],
    order: [["createdAt", "DESC"]],
    limit,
    offset: (page - 1) * limit,
  });
  return {
    data: rows.map(serializeAdminWithdrawal),
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 1,
    },
  };
}

async function assertWithdrawalFunded(serviceProviderId, withdrawal, transaction) {
  const [balanceCents, paidCents, otherReservedCents] = await Promise.all([
    db.Payout.sum("amountToPay", {
      where: { serviceProviderId, status: "pending" },
      transaction,
    }),
    db.Withdrawal.sum("amount", {
      where: { serviceProviderId, status: "paid" },
      transaction,
    }),
    db.Withdrawal.sum("amount", {
      where: {
        serviceProviderId,
        status: { [Op.in]: ["requested", "processing"] },
        id: { [Op.ne]: withdrawal.id },
      },
      transaction,
    }),
  ]);
  const available =
    eurosFromCents(balanceCents) -
    (Number(paidCents) || 0) -
    (Number(otherReservedCents) || 0);
  if (available + 0.001 < Number(withdrawal.amount)) {
    throw new AppError(
      409,
      `Insufficient available balance to settle this withdrawal. Available: €${Math.max(
        available,
        0,
      ).toFixed(2)}`,
      true,
      "Insufficient available balance",
    );
  }
}

async function notifyWithdrawalUpdated(withdrawal, status) {
  try {
    const enabled = await isProviderNotificationEnabled(
      withdrawal.serviceProviderId,
      "payoutNotifications",
    );
    if (!enabled) return;
    const copy = {
      processing: {
        title: "Withdrawal approved",
        message: `Your withdrawal ${withdrawal.reference} of €${Number(
          withdrawal.amount,
        ).toFixed(2)} is being processed.`,
        type: "info",
      },
      paid: {
        title: "Withdrawal paid",
        message: `Your withdrawal ${withdrawal.reference} of €${Number(
          withdrawal.amount,
        ).toFixed(2)} was marked as paid.`,
        type: "info",
      },
      failed: {
        title: "Withdrawal rejected",
        message: `Your withdrawal ${withdrawal.reference} of €${Number(
          withdrawal.amount,
        ).toFixed(2)} was rejected. The amount is available again.`,
        type: "warning",
      },
    }[status];
    if (!copy) return;
    const amount = Number(withdrawal.amount);
    const templateStatus =
      status === "processing"
        ? "approved"
        : status === "paid"
          ? "paid"
          : "rejected";
    const notification = await db.Notification.create({
      serviceProviderId: withdrawal.serviceProviderId,
      title: copy.title,
      message: copy.message,
      url: "/dashboard/finance",
      type: copy.type,
      category: "finance",
      tag: "payout",
      metadata: {
        withdrawalId: hashIdUtil.hashIdEncode(withdrawal.id),
        status,
        templateKey: "payout.updated",
        templateParams: {
          ...(Number.isFinite(amount) ? { amount } : {}),
          currency: String(withdrawal.currency || "eur").toLowerCase(),
          status: templateStatus,
        },
      },
    });
    socketNotificationServices.sendSocketNotificationToProvider(
      withdrawal.serviceProviderId,
      {
        id: hashIdUtil.hashIdEncode(notification.id),
        title: copy.title,
        message: copy.message,
      },
    );
  } catch (error) {
    errorLogger("Failed to notify provider about withdrawal:", error);
  }
}

async function transitionWithdrawal({
  withdrawalId,
  allowedStatuses,
  nextStatus,
  adminNote,
  reference,
  errorMessage,
}) {
  const transaction = await sequelize.transaction();
  let withdrawal;
  let changed = false;
  try {
    withdrawal = await db.Withdrawal.findByPk(withdrawalId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!withdrawal) {
      throw new AppError(404, "Withdrawal not found", true, "Withdrawal not found");
    }
    if (withdrawal.status === nextStatus) {
      await transaction.commit();
      return serializeAdminWithdrawal(withdrawal);
    }
    if (!allowedStatuses.includes(withdrawal.status)) {
      throw new AppError(409, errorMessage, true, errorMessage);
    }
    if (nextStatus === "processing" || nextStatus === "paid") {
      await assertWithdrawalFunded(
        withdrawal.serviceProviderId,
        withdrawal,
        transaction,
      );
    }
    const updates = { status: nextStatus };
    if (adminNote !== undefined) updates.adminNote = adminNote;
    if (reference)
      updates.payoutReference = String(reference).trim().slice(0, 64);
    await withdrawal.update(updates, { transaction });
    await transaction.commit();
    changed = true;
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  if (changed) await notifyWithdrawalUpdated(withdrawal, nextStatus);
  return serializeAdminWithdrawal(withdrawal);
}

export async function approveWithdrawal(withdrawalId, { adminNote } = {}) {
  return transitionWithdrawal({
    withdrawalId,
    allowedStatuses: ["requested"],
    nextStatus: "processing",
    adminNote,
    errorMessage: "Only requested withdrawals can be approved",
  });
}

export async function markWithdrawalPaid(
  withdrawalId,
  { adminNote, reference } = {},
) {
  return transitionWithdrawal({
    withdrawalId,
    allowedStatuses: ["requested", "processing"],
    nextStatus: "paid",
    adminNote,
    reference,
    errorMessage: "Only requested or processing withdrawals can be paid",
  });
}

export async function rejectWithdrawal(withdrawalId, { adminNote } = {}) {
  return transitionWithdrawal({
    withdrawalId,
    allowedStatuses: ["requested", "processing"],
    nextStatus: "failed",
    adminNote,
    errorMessage: "Only requested or processing withdrawals can be rejected",
  });
}

const payoutService = {
  getSummary,
  getTransactions,
  listWithdrawals,
  requestWithdrawal,
  cancelWithdrawal,
  adminListWithdrawals,
  approveWithdrawal,
  markWithdrawalPaid,
  rejectWithdrawal,
  serializeWithdrawal,
};

export default payoutService;
