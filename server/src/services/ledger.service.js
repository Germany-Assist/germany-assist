import db from "../database/index.js";
import { AppError } from "../utils/error.class.js";
import { Op } from "sequelize";
import { sequelize } from "../configs/database.js";
import { randomUUID } from "node:crypto";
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

// How long a checkout attempt holds account credit while waiting for Stripe.
export const CREDIT_RESERVATION_TTL_MS = 30 * 60 * 1000;

function requireTransaction(transaction, operation) {
  if (!transaction) {
    throw new AppError(
      500,
      `${operation} requires a database transaction`,
      false,
    );
  }
  return transaction;
}

/**
 * Serialises every credit mutation for a user. All reservation/spend paths
 * lock the same User row first so two checkouts can never read the same
 * available balance and both spend it.
 */
export async function lockUserForCredit(userId, transaction) {
  const tx = requireTransaction(transaction, "Credit operation");
  const user = await db.User.findByPk(userId, {
    transaction: tx,
    lock: tx.LOCK.UPDATE,
  });
  if (!user) {
    throw new AppError(404, "User not found", true, "User not found");
  }
  return user;
}

async function rawClientBalance(userId, transaction = null) {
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

function activeReservationWhere(userId) {
  const now = new Date();
  return {
    userId,
    status: "reserved",
    [Op.or]: [{ expiresAt: null }, { expiresAt: { [Op.gt]: now } }],
  };
}

async function reservedClientCredit(userId, transaction = null) {
  const value = await db.CreditReservation.sum("amountEuros", {
    where: activeReservationWhere(userId),
    transaction,
  });
  return toAmount(value || 0);
}

/** Sum of ledger credit entries, before subtracting active reservations. */
export async function getRawClientBalance(userId, transaction = null) {
  return rawClientBalance(userId, transaction);
}

/**
 * Spendable client credit: ledger credit minus active reservations. Kept
 * non-negative even if legacy data contains a stray debit entry.
 */
export async function getClientBalance(userId, transaction = null) {
  const [raw, reserved] = await Promise.all([
    rawClientBalance(userId, transaction),
    reservedClientCredit(userId, transaction),
  ]);
  return toAmount(Math.max(raw - reserved, 0));
}

/**
 * Release reservations whose checkout window elapsed. Callers must already
 * hold the user lock (or otherwise serialise per user) inside `transaction`.
 */
export async function releaseExpiredCreditReservations(
  userId,
  transaction = null,
) {
  if (!userId) return 0;
  const where = {
    userId,
    status: "reserved",
    expiresAt: { [Op.ne]: null, [Op.lte]: new Date() },
  };
  if (!transaction) {
    const expired = await db.CreditReservation.findAll({ where });
    for (const reservation of expired) {
      await reservation.update({
        status: "released",
        releasedAt: new Date(),
        releaseReason: "expired",
      });
    }
    return expired.length;
  }
  const expired = await db.CreditReservation.findAll({
    where,
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  const now = new Date();
  for (const reservation of expired) {
    await reservation.update(
      {
        status: "released",
        releasedAt: now,
        releaseReason: "expired",
      },
      { transaction },
    );
  }
  return expired.length;
}

/**
 * Create a server-side hold for `amountEuros` of a user's credit. Must run in
 * a transaction after the user row is locked. Throws 409 if the user does not
 * have enough un-reserved credit.
 */
export async function reserveCredit({
  userId,
  amountEuros,
  reference = null,
  idempotencyKey = null,
  orderId = null,
  paymentIntentId = null,
  metadata = {},
  currency = "eur",
  expiresAt = null,
  transaction,
}) {
  const tx = requireTransaction(transaction, "Reserve credit");
  const amount = toAmount(amountEuros);
  if (amount < 0) {
    throw new AppError(422, "Invalid credit amount", true, "Invalid credit amount");
  }
  await lockUserForCredit(userId, tx);
  await releaseExpiredCreditReservations(userId, tx);
  if (amount > 0) {
    const [raw, reserved] = await Promise.all([
      rawClientBalance(userId, tx),
      reservedClientCredit(userId, tx),
    ]);
    const available = toAmount(Math.max(raw - reserved, 0));
    if (amount > available + 0.001) {
      throw new AppError(
        409,
        "Insufficient account credit",
        true,
        "Insufficient credit",
      );
    }
  }
  const ref = reference || `credit-reservation:${randomUUID()}`;
  const expires =
    expiresAt ||
    new Date(Date.now() + Math.max(Number(CREDIT_RESERVATION_TTL_MS) || 0, 0));
  try {
    return await db.CreditReservation.create(
      {
        userId,
        orderId,
        paymentIntentId,
        reference: ref,
        idempotencyKey: idempotencyKey || null,
        amountEuros: amount,
        currency: String(currency || "eur").toLowerCase(),
        status: "reserved",
        expiresAt: expires,
        metadata: metadata || {},
      },
      { transaction: tx },
    );
  } catch (error) {
    // Unique reference/idempotency race: return the committed winner when it
    // belongs to this user.
    if (error?.name === "SequelizeUniqueConstraintError") {
      const existing = await db.CreditReservation.findOne({
        where: {
          userId,
          ...(idempotencyKey
            ? { idempotencyKey }
            : { reference: ref }),
        },
        transaction: tx,
        lock: tx.LOCK.UPDATE,
      });
      if (existing) return existing;
    }
    throw error;
  }
}

/**
 * Mark a reserved hold as consumed by an order. Idempotent: an already
 * consumed reservation is returned unchanged.
 */
export async function markCreditReservationConsumed(
  reservation,
  { transaction, orderId = null, paymentIntentId = null } = {},
) {
  const tx = requireTransaction(transaction, "Consume credit reservation");
  if (!reservation) {
    throw new AppError(500, "Credit reservation is missing", false);
  }
  const locked =
    typeof reservation.update === "function" && reservation.status !== undefined
      ? reservation
      : await db.CreditReservation.findByPk(reservation.id, {
          transaction: tx,
          lock: tx.LOCK.UPDATE,
        });
  if (!locked) {
    throw new AppError(500, "Credit reservation is missing", false);
  }
  if (locked.status === "consumed") return locked;
  if (locked.status !== "reserved") {
    throw new AppError(
      409,
      "This credit reservation is no longer active",
      true,
      "Credit reservation not active",
    );
  }
  await locked.update(
    {
      status: "consumed",
      consumedAt: new Date(),
      ...(orderId ? { orderId } : {}),
      ...(paymentIntentId && !locked.paymentIntentId
        ? { paymentIntentId }
        : {}),
    },
    { transaction: tx },
  );
  return locked;
}

/**
 * Release a reservation so the held credit becomes available again. Consumed
 * reservations are never released. Must run in a transaction.
 */
export async function releaseCreditReservation({
  reservation = null,
  reservationId = null,
  reference = null,
  paymentIntentId = null,
  userId = null,
  reason = "released",
  transaction,
}) {
  const tx = requireTransaction(transaction, "Release credit reservation");
  let targetUserId = userId;
  if (!targetUserId && reservation) targetUserId = reservation.userId;
  if (!targetUserId && reservationId) {
    const peek = await db.CreditReservation.findByPk(reservationId, {
      transaction: tx,
    });
    targetUserId = peek?.userId || null;
  }
  if (targetUserId) await lockUserForCredit(targetUserId, tx);
  await releaseExpiredCreditReservations(targetUserId, tx);
  const where = {};
  if (reservation?.id) where.id = reservation.id;
  else if (reservationId) where.id = reservationId;
  else if (reference) where.reference = reference;
  else if (paymentIntentId) where.paymentIntentId = paymentIntentId;
  else return null;
  if (targetUserId) where.userId = targetUserId;
  const locked = await db.CreditReservation.findOne({
    where,
    transaction: tx,
    lock: tx.LOCK.UPDATE,
  });
  if (!locked) return null;
  if (locked.status !== "reserved") return locked;
  await locked.update(
    {
      status: "released",
      releasedAt: new Date(),
      releaseReason: String(reason || "released").slice(0, 255),
    },
    { transaction: tx },
  );
  return locked;
}

/**
 * Lock the user and reservation in the shared order (user then reservation)
 * before validating a webhook consumption. Expired holds are released first.
 */
export async function lockCreditReservation({
  reference,
  userId,
  transaction,
}) {
  const tx = requireTransaction(transaction, "Lock credit reservation");
  await lockUserForCredit(userId, tx);
  await releaseExpiredCreditReservations(userId, tx);
  return db.CreditReservation.findOne({
    where: { reference },
    transaction: tx,
    lock: tx.LOCK.UPDATE,
  });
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
  {
    order,
    cashCents = null,
    creditAppliedEuros = 0,
    reservation = null,
    actorType = "client",
    actorId = null,
  },
  transaction = null,
) {
  if (!order) return [];
  const cash = toAmount(
    cashCents === null ? orderEuros(order) : Number(cashCents) / 100,
  );
  const credit = toAmount(creditAppliedEuros);
  if (credit > 0) {
    // Credit may only be booked from an already validated, consumed
    // reservation for this exact order/user; arbitrary metadata is refused.
    const validReservation =
      reservation &&
      reservation.status === "consumed" &&
      Number(reservation.userId) === Number(order.userId) &&
      Math.abs(toAmount(reservation.amountEuros) - credit) <= 0.005 &&
      (!reservation.orderId ||
        Number(reservation.orderId) === Number(order.id));
    if (!validReservation) {
      throw new AppError(
        409,
        "Credit applied to this order has not been validated",
        false,
        "Invalid credit application",
      );
    }
  }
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

async function applyCreditToOrderInTransaction(order, transaction) {
  await lockUserForCredit(order.userId, transaction);
  const existing = await db.LedgerEntry.findOne({
    where: { reference: `order:${order.id}:credit-applied` },
    transaction,
  });
  if (existing) return existing;
  await releaseExpiredCreditReservations(order.userId, transaction);
  const [raw, reserved] = await Promise.all([
    rawClientBalance(order.userId, transaction),
    reservedClientCredit(order.userId, transaction),
  ]);
  const balance = toAmount(Math.max(raw - reserved, 0));
  const orderTotal = toAmount(orderEuros(order));
  const applied = toAmount(Math.min(balance, orderTotal));
  if (applied <= 0) return null;
  const reservation = await reserveCredit({
    userId: order.userId,
    amountEuros: applied,
    reference: `order:${order.id}:credit-reservation`,
    orderId: order.id,
    metadata: { orderId: order.id },
    transaction,
  });
  await markCreditReservationConsumed(reservation, {
    transaction,
    orderId: order.id,
  });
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

export async function applyCreditToOrder(order, transaction = null) {
  if (!order) return null;
  if (transaction) {
    return applyCreditToOrderInTransaction(order, transaction);
  }
  const t = await sequelize.transaction();
  try {
    const result = await applyCreditToOrderInTransaction(order, t);
    await t.commit();
    return result;
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }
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
  getRawClientBalance,
  getClientTotalSpent,
  getClientLedger,
  recordOrderPayment,
  recordCheckout,
  recordRefundCredit,
  recordCardRefund,
  applyCreditToOrder,
  recordProviderEarning,
  getOrderCheckoutBreakdown,
  lockUserForCredit,
  releaseExpiredCreditReservations,
  reserveCredit,
  markCreditReservationConsumed,
  releaseCreditReservation,
  lockCreditReservation,
  CREDIT_KINDS,
  CREDIT_RESERVATION_TTL_MS,
};

export default ledgerService;
