import db from "../database/index.js";
import { AppError } from "../utils/error.class.js";
import { Op } from "sequelize";
import { orderAmountCents } from "../utils/money.util.js";
import hashIdUtil from "../utils/hashId.util.js";

function orderEuros(order) {
  return Math.round(orderAmountCents(order)) / 100;
}

/**
 * Append-only ledger. No stored value: a client's "refunds & credit" balance is
 * the sum of refund/credit/adjustment entries and can only be applied to future
 * orders. Provider earnings mirror released payouts; withdrawals are recorded
 * so the ledger stays complete.
 */

function toAmount(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(numeric * 100) / 100;
}

export async function postEntry(
  {
    userId = null,
    serviceProviderId = null,
    orderId = null,
    kind,
    amount,
    currency = "eur",
    description = null,
    metadata = {},
    reference = null,
    actorType = "system",
    actorId = null,
  },
  transaction = null,
) {
  if (!userId && !serviceProviderId) {
    throw new AppError(500, "Ledger entry needs an owner", false);
  }
  const normalized = toAmount(amount);
  if (normalized === 0) return null;

  if (reference) {
    const existing = await db.LedgerEntry.findOne({
      where: { reference },
      transaction,
    });
    if (existing) return existing;
  }

  try {
    return await db.LedgerEntry.create(
      {
        userId,
        serviceProviderId,
        orderId,
        kind,
        amount: normalized,
        currency: String(currency || "eur").toLowerCase(),
        description,
        metadata,
        reference,
        actorType,
        actorId,
      },
      { transaction },
    );
  } catch (error) {
    // Unique reference race: return the winner.
    if (reference && error?.name === "SequelizeUniqueConstraintError") {
      return db.LedgerEntry.findOne({ where: { reference }, transaction });
    }
    throw error;
  }
}

const CREDIT_KINDS = ["refund", "credit", "adjustment"];

export async function getClientBalance(userId, transaction = null) {
  const rows = await db.LedgerEntry.findAll({
    where: {
      userId,
      kind: { [Op.in]: [...CREDIT_KINDS, "credit_applied"] },
    },
    attributes: ["amount"],
    transaction,
  });
  return toAmount(rows.reduce((sum, row) => sum + Number(row.amount), 0));
}

export async function getClientTotalSpent(userId) {
  const rows = await db.LedgerEntry.findAll({
    where: { userId, kind: "order_payment" },
    attributes: ["amount"],
  });
  return toAmount(rows.reduce((sum, row) => sum + Math.abs(Number(row.amount)), 0));
}

export async function getClientLedger(userId, filters = {}) {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.min(Number(filters.limit) || 20, 100);
  const where = { userId };
  if (filters.kind && filters.kind !== "all") where.kind = filters.kind;

  const { rows, count } = await db.LedgerEntry.findAndCountAll({
    where,
    include: [
      {
        model: db.Order,
        attributes: ["id", "relatedType"],
        required: false,
        include: [
          { model: db.Service, attributes: ["id", "title"], required: false },
        ],
      },
    ],
    order: [["createdAt", "DESC"]],
    limit,
    offset: (page - 1) * limit,
  });

  return {
    data: rows.map((row) => {
      const plain = row.toJSON();
      return {
        id: plain.id,
        kind: plain.kind,
        amount: Number(plain.amount),
        currency: plain.currency,
        description: plain.description,
        createdAt: plain.createdAt,
        orderId: plain.Order?.id
          ? hashIdUtil.hashIdEncode(plain.Order.id)
          : plain.orderId
            ? hashIdUtil.hashIdEncode(plain.orderId)
            : null,
        serviceTitle: plain.Order?.Service?.title || null,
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

/**
 * Record the client's payment for an order. Amounts are stored in EUR; Stripe
 * orders arrive in cents, so callers pass explicit euros.
 */
export async function recordOrderPayment(order, transaction = null) {
  if (!order || !Number(order.amount)) return null;
  const euros = toAmount(orderEuros(order));
  return postEntry(
    {
      userId: order.userId,
      orderId: order.id,
      kind: "order_payment",
      amount: -euros,
      currency: order.currency || "eur",
      description: "Order payment",
      reference: `order:${order.id}:payment`,
      metadata: { relatedType: order.relatedType, relatedId: order.relatedId },
      actorType: "client",
      actorId: order.userId,
    },
    transaction,
  );
}

export async function recordRefundCredit(
  { order, amount, reason, actorType = "system", actorId = null, stripeRefundId = null },
  transaction = null,
) {
  const euros = toAmount(amount);
  if (euros <= 0) return null;
  return postEntry(
    {
      userId: order.userId,
      orderId: order.id,
      kind: "refund",
      amount: euros,
      currency: order.currency || "eur",
      description: reason || "Refund to credit",
      reference: `order:${order.id}:refund`,
      metadata: { stripeRefundId },
      actorType,
      actorId,
    },
    transaction,
  );
}

export async function applyCreditToOrder(order, transaction = null) {
  if (!order) return null;
  const balance = await getClientBalance(order.userId, transaction);
  const orderTotal = toAmount(orderEuros(order));
  const applied = Math.min(balance, orderTotal);
  if (applied <= 0) return null;
  return postEntry(
    {
      userId: order.userId,
      orderId: order.id,
      kind: "credit_applied",
      amount: -applied,
      currency: order.currency || "eur",
      description: "Credit applied to order",
      reference: `order:${order.id}:credit-applied`,
      actorType: "client",
      actorId: order.userId,
    },
    transaction,
  );
}

export async function recordProviderEarning(
  { order, netCents, reference },
  transaction = null,
) {
  const euros = toAmount(Number(netCents) / 100);
  if (euros <= 0) return null;
  return postEntry(
    {
      serviceProviderId: order.serviceProviderId,
      orderId: order.id,
      kind: "provider_earning",
      amount: euros,
      currency: order.currency || "eur",
      description: "Released earnings",
      reference: reference || `order:${order.id}:earning`,
      actorType: "system",
    },
    transaction,
  );
}

export const ledgerService = {
  postEntry,
  getClientBalance,
  getClientTotalSpent,
  getClientLedger,
  recordOrderPayment,
  recordRefundCredit,
  applyCreditToOrder,
  recordProviderEarning,
  CREDIT_KINDS,
};

export default ledgerService;
