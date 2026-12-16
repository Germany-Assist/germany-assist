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
  // Match what the customer sees in their order list: every paid order still
  // on their account, net of partial refunds recorded in the ledger. Fully
  // refunded and cancelled orders are excluded. Ledger checkout rows remain
  // the source for account credit and provider payouts, but older
  // imported/seeded orders have no historical payment rows.
  const orders = await db.Order.findAll({
    where: {
      userId,
      status: { [Op.notIn]: ["refunded", "cancelled"] },
    },
    attributes: ["id", "amount", "stripePaymentIntentId"],
  });
  const orderIds = orders.map((order) => order.id);
  const refunds = orderIds.length
    ? await db.LedgerEntry.findAll({
        where: {
          orderId: { [Op.in]: orderIds },
          kind: { [Op.in]: ["refund", "refund_card"] },
        },
        attributes: ["amount"],
      })
    : [];
  const grossCents = orders.reduce(
    (sum, order) => sum + orderAmountCents(order),
    0,
  );
  const refundedCents = refunds.reduce(
    (sum, entry) => sum + Math.round(Math.abs(Number(entry.amount) || 0) * 100),
    0,
  );
  return toAmount(Math.max(grossCents - refundedCents, 0) / 100);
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
 * Record a checkout as two entries: the cash actually charged and the credit
 * consumed. `order.amount` stays the full price so provider payouts and
 * invoices reflect what the service cost.
 */
export async function recordCheckout(
  { order, cashCents = null, creditAppliedEuros = 0, actorType = "client", actorId = null },
  transaction = null,
) {
  if (!order) return [];
  const cash = toAmount(
    cashCents === null ? orderEuros(order) : Number(cashCents) / 100,
  );
  const credit = toAmount(creditAppliedEuros);
  const entries = [];
  if (cash > 0) {
    entries.push(
      await postEntry(
        {
          userId: order.userId,
          orderId: order.id,
          kind: "order_payment",
          amount: -cash,
          currency: order.currency || "eur",
          description: "Order payment",
          reference: `order:${order.id}:payment`,
          metadata: { relatedType: order.relatedType, relatedId: order.relatedId },
          actorType,
          actorId: actorId || order.userId,
        },
        transaction,
      ),
    );
  }
  if (credit > 0) {
    entries.push(
      await postEntry(
        {
          userId: order.userId,
          orderId: order.id,
          kind: "credit_applied",
          amount: -credit,
          currency: order.currency || "eur",
          description: "Credit applied to order",
          reference: `order:${order.id}:credit-applied`,
          actorType,
          actorId: actorId || order.userId,
        },
        transaction,
      ),
    );
  }
  return entries.filter(Boolean);
}

export async function recordOrderPayment(order, transaction = null) {
  if (!order) return null;
  const entries = await recordCheckout({ order }, transaction);
  return entries[0] || null;
}

/**
 * Informational entry for a card refund. It shows in history but is excluded
 * from the credit balance, because the money went back to the card.
 */
export async function recordCardRefund(
  {
    order,
    amount,
    reason,
    actorType = "system",
    actorId = null,
    stripeRefundId = null,
    reference = null,
    metadata = {},
    transaction = null,
  },
) {
  const euros = toAmount(amount);
  if (euros <= 0) return null;
  return postEntry(
    {
      userId: order.userId,
      orderId: order.id,
      kind: "refund_card",
      amount: euros,
      currency: order.currency || "eur",
      description: reason || "Refund to card",
      reference: reference || `order:${order.id}:refund-card`,
      metadata: { ...metadata, stripeRefundId, refundMethod: "card" },
      actorType,
      actorId,
    },
    transaction,
  );
}

export async function recordRefundCredit(
  {
    order,
    amount,
    reason,
    actorType = "system",
    actorId = null,
    stripeRefundId = null,
    reference = null,
    metadata = {},
    transaction = null,
  },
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
      reference: reference || `order:${order.id}:refund`,
      metadata: { ...metadata, stripeRefundId, refundMethod: "credit" },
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

/**
 * Splits an order's checkout into the cash part charged to the card and the
 * account credit consumed. Legacy orders without ledger rows fall back to the
 * full order amount as cash so refunds keep working for old data.
 */
export async function getOrderCheckoutBreakdown(
  order,
  transaction = null,
) {
  if (!order) return { cardEuros: 0, creditEuros: 0, totalEuros: 0 };
  const entries = await db.LedgerEntry.findAll({
    where: {
      orderId: order.id,
      kind: { [Op.in]: ["order_payment", "credit_applied"] },
    },
    attributes: ["kind", "amount"],
    transaction,
  });
  if (entries.length === 0) {
    // Orders created before the ledger have no checkout rows; order.amount is
    // stored in cents there, matching the legacy refund behaviour.
    const legacyEuros = toAmount(Math.round(Number(order.amount) || 0) / 100);
    return { cardEuros: legacyEuros, creditEuros: 0, totalEuros: legacyEuros };
  }
  let cardEuros = 0;
  let creditEuros = 0;
  for (const entry of entries) {
    const value = Math.abs(Number(entry.amount) || 0);
    if (entry.kind === "order_payment") cardEuros += value;
    else if (entry.kind === "credit_applied") creditEuros += value;
  }
  cardEuros = toAmount(cardEuros);
  creditEuros = toAmount(creditEuros);
  const totalEuros = toAmount(cardEuros + creditEuros);
  return { cardEuros, creditEuros, totalEuros };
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
  recordCheckout,
  recordRefundCredit,
  recordCardRefund,
  applyCreditToOrder,
  recordProviderEarning,
  getOrderCheckoutBreakdown,
  CREDIT_KINDS,
};

export default ledgerService;
