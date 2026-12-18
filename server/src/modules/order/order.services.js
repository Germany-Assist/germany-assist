import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import stripeUtils from "../../utils/stripe.util.js";
import orderRepository from "./order.repository.js";
import { v4 as uuidv4 } from "uuid";
import { createHash } from "node:crypto";
import ordersMapper from "./order.mapper.js";
import { Sequelize, Op } from "sequelize";
import { sequelize } from "../../configs/database.js";
import auditLogsRepository from "../auditLogs/auditLogs.repository.js";
import { AUDIT_LOGS_CONSTANTS, NOTIFICATION_EVENTS } from "../../configs/constants.js";
import escrowService from "../../services/escrow.service.js";
import ledgerService from "../../services/ledger.service.js";
import refundService from "../../services/refund.service.js";
import notificationQueue from "../../jobs/queues/notification.queue.js";
import { maskContactInfo } from "../../utils/contactMask.util.js";
import {
  ACCEPTANCE_WINDOW_DAYS,
  ESCROW_HOLD_DAYS,
} from "../../configs/serverConfig.js";
import { errorLogger } from "../../utils/loggers.js";
import { endOfUtcDay } from "../../utils/date.util.js";
import safetyEmissionService from "../safety/safetyEmission.service.js";

const LIVE_ORDER_STATUSES = [
  "pending_acceptance",
  "active",
  "pending_completion",
  "completed",
];

function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * 24 * 60 * 60 * 1000);
}

function acceptanceDeadline(now = new Date()) {
  return addDays(now, ACCEPTANCE_WINDOW_DAYS);
}

export function isAcceptanceWindowExpired(order, now = new Date()) {
  if (!order) return false;
  const deadline = order.acceptanceDeadline
    ? new Date(order.acceptanceDeadline)
    : null;
  if (deadline && !Number.isNaN(deadline.getTime())) {
    return deadline.getTime() <= now.getTime();
  }
  // Legacy rows created before acceptanceDeadline existed follow the same
  // 3-day window used by the expiry cron.
  if (order.createdAt) {
    const legacyDeadline = addDays(order.createdAt, ACCEPTANCE_WINDOW_DAYS);
    return legacyDeadline.getTime() <= now.getTime();
  }
  return false;
}

function assertAcceptanceWindowOpen(order) {
  if (isAcceptanceWindowExpired(order)) {
    throw new AppError(
      409,
      "The acceptance window for this order has passed",
      true,
      "Acceptance deadline passed",
    );
  }
}

/**
 * Webhook orders queue this event from the Stripe processor. Free and fully
 * credit-funded orders never reach Stripe, so they must queue it here or the
 * provider is never told that the purchase happened.
 */
async function queueOrderActiveNotification(order) {
  if (!order) return;
  await notificationQueue
    .add(NOTIFICATION_EVENTS.ORDER.ACTIVE, {
      orderId: order.id,
      userId: order.userId,
      serviceId: order.serviceId,
      serviceProviderId: order.serviceProviderId,
      relatedType: order.relatedType,
      relatedId: order.relatedId,
      amount: Number(order.amount) || 0,
    })
    .catch((error) =>
      errorLogger("Failed to queue order active notification:", error),
    );
}

async function enrollmentContext({ serviceId, optionId, type, transaction }) {
  const service = await db.Service.findOne({
    where: { id: serviceId, status: "approved", isPaused: false },
    include:
      type === "timeline"
        ? [
            {
              model: db.Timeline,
              as: "timelines",
              where: { id: optionId },
              required: true,
            },
          ]
        : [
            {
              model: db.Variant,
              as: "variants",
              where: { id: optionId },
              required: true,
            },
          ],
    transaction,
  });
  if (!service) {
    throw new AppError(
      409,
      "This listing is no longer available",
      true,
      "Service not available",
    );
  }
  const option =
    type === "timeline" ? service.timelines?.[0] : service.variants?.[0];
  if (!option) {
    throw new AppError(
      404,
      "The selected option was not found",
      true,
      "Option not found",
    );
  }
  return { service, option };
}

/**
 * Capacity, registration deadline, archive state and duplicate enrollment are
 * enforced before a payment intent is created and again inside the webhook,
 * under a row lock, so concurrent buyers cannot overbook a cohort.
 */
export async function assertCanEnroll({
  serviceId,
  optionId,
  type,
  userId,
  transaction = null,
}) {
  const { service, option } = await enrollmentContext({
    serviceId,
    optionId,
    type,
    transaction,
  });

  if (type === "timeline") {
    if (option.isArchived) {
      throw new AppError(
        409,
        "This course is archived and no longer accepts enrollments",
        true,
        "Timeline archived",
      );
    }
    if (
      option.deadlineDate &&
      endOfUtcDay(option.deadlineDate) < new Date()
    ) {
      throw new AppError(
        409,
        "Registration for this course has closed",
        true,
        "Registration deadline passed",
      );
    }
    if (option.maxParticipants) {
      const enrolled = await db.Order.count({
        where: {
          relatedType: "timeline",
          relatedId: option.id,
          status: { [Op.in]: LIVE_ORDER_STATUSES },
        },
        transaction,
        lock: transaction ? transaction.LOCK.UPDATE : undefined,
      });
      if (enrolled >= option.maxParticipants) {
        throw new AppError(
          409,
          "This course is fully booked",
          true,
          "Timeline capacity reached",
        );
      }
    }
    if (userId) {
      const duplicate = await db.Order.findOne({
        where: {
          userId,
          relatedType: "timeline",
          relatedId: option.id,
          status: { [Op.in]: LIVE_ORDER_STATUSES },
        },
        transaction,
      });
      if (duplicate) {
        throw new AppError(
          409,
          "You are already enrolled in this course",
          true,
          "Duplicate enrollment",
        );
      }
    }
  }

  return { service, option };
}

function enrollmentDeadline(type, option, purchasedAt = new Date()) {
  if (type === "timeline") {
    return option.endDate ? endOfUtcDay(option.endDate) : null;
  }
  if (option.deliveryTime === null || option.deliveryTime === undefined) {
    return null;
  }
  return addDays(purchasedAt, Number(option.deliveryTime) || 0);
}


export async function getOrdersForSP(SPId, filters) {
  const orders = await orderRepository.getOrdersForSP(SPId, filters);
  return { ...orders, data: ordersMapper.sanitizeOrders(orders.data) };
}
async function checkIfUserBoughtService(data) {
  const userId = data.userId;
  const serviceId = hashIdUtil.hashIdDecode(data.serviceId);
  const bought = await orderRepository.checkIfUserBoughtService(
    userId,
    serviceId,
  );
  if (!bought || bought.length < 1) return false;
  return bought.map((i) => hashIdUtil.hashIdEncode(i.relatedId));
}
function toAmount(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(numeric * 100) / 100;
}

function deterministicIntentId(prefix, userId, idempotencyKey) {
  const digest = createHash("sha256")
    .update(`${userId}:${idempotencyKey}`)
    .digest("hex")
    .slice(0, 32);
  return `${prefix}_${digest}`;
}

function checkoutSnapshot({
  service,
  serviceId,
  optionId,
  type,
  fullPrice,
  option,
  presentmentCurrency = "eur",
}) {
  return {
    serviceId,
    optionId,
    relatedType: type,
    serviceProviderId: service.serviceProviderId,
    orderAmountEuros: fullPrice,
    presentmentCurrency,
    deliveryDays:
      type === "oneTime" ? Number(option.deliveryTime) || 0 : undefined,
    timelineEndDate:
      type === "timeline" && option.endDate
        ? new Date(option.endDate).toISOString()
        : undefined,
  };
}

function snapshotMatchesCheckout(
  snapshot,
  { service, serviceId, optionId, type, fullPrice, presentmentCurrency = "eur" },
) {
  if (!snapshot) return false;
  return (
    Number(snapshot.serviceId) === Number(serviceId) &&
    Number(snapshot.optionId) === Number(optionId) &&
    snapshot.relatedType === type &&
    Number(snapshot.serviceProviderId) === Number(service.serviceProviderId) &&
    Math.abs(Number(snapshot.orderAmountEuros) - fullPrice) <= 0.005 &&
    (snapshot.presentmentCurrency || "eur") === presentmentCurrency
  );
}

function buildCheckoutMetadata(userId, snapshot, creditApplied, reservationRef) {
  return {
    serviceId: snapshot.serviceId,
    userId,
    serviceProviderId: snapshot.serviceProviderId,
    relatedType: snapshot.relatedType,
    relatedId: snapshot.optionId,
    orderAmountEuros: snapshot.orderAmountEuros,
    presentmentCurrency: snapshot.presentmentCurrency || "eur",
    creditAppliedEuros: creditApplied,
    creditReservationRef: reservationRef || undefined,
    deliveryDays: snapshot.deliveryDays,
    timelineEndDate: snapshot.timelineEndDate,
  };
}

/**
 * Creates an order without an immediate card charge (free or fully credited)
 * inside the caller's user-locked transaction and makes it idempotent when the
 * client supplied an idempotency key.
 */
async function createImmediateOrder({
  transaction,
  userId,
  service,
  serviceId,
  optionId,
  type,
  option,
  fullPrice,
  snapshot,
  idempotencyKey,
  kind,
  reusableReservation = null,
}) {
  const intentId =
    kind === "free"
      ? idempotencyKey
        ? deterministicIntentId("free", userId, idempotencyKey)
        : uuidv4()
      : idempotencyKey
        ? deterministicIntentId("credit", userId, idempotencyKey)
        : `credit_${uuidv4()}`;

  const existingOrder = await orderRepository.findOrderByPaymentIntentId(
    intentId,
    transaction,
  );
  if (existingOrder) {
    if (kind === "free") {
      return { order: existingOrder, creditApplied: 0, idempotentReplay: true };
    }
    const existingEntry = await db.LedgerEntry.findOne({
      where: { orderId: existingOrder.id, kind: "credit_applied" },
      transaction,
    });
    return {
      order: existingOrder,
      creditApplied: existingEntry
        ? toAmount(Math.abs(Number(existingEntry.amount)))
        : 0,
      idempotentReplay: true,
    };
  }

  const now = new Date();
  const orderData =
    kind === "free"
      ? {
          amount: 0,
          status: "pending_acceptance",
          acceptanceDeadline: acceptanceDeadline(now),
          dueAt: enrollmentDeadline(type, option, now),
          userId,
          serviceId,
          serviceProviderId: service.serviceProviderId,
          relatedType: type,
          relatedId: optionId,
          stripePaymentIntentId: intentId,
          currency: "eur",
        }
      : {
          amount: Math.round(fullPrice * 100),
          status: "pending_acceptance",
          acceptanceDeadline: acceptanceDeadline(now),
          dueAt: enrollmentDeadline(type, option, now),
          userId,
          serviceId,
          serviceProviderId: service.serviceProviderId,
          relatedType: type,
          relatedId: optionId,
          stripePaymentIntentId: intentId,
          currency: "eur",
        };

  let reservation = reusableReservation;
  if (!reservation) {
    if (kind === "credit") {
      reservation = await ledgerService.reserveCredit({
        userId,
        amountEuros: fullPrice,
        reference: `checkout:${intentId}:credit`,
        idempotencyKey: idempotencyKey || null,
        metadata: { checkout: { ...snapshot, kind } },
        transaction,
      });
    } else if (idempotencyKey) {
      reservation = await ledgerService.reserveCredit({
        userId,
        amountEuros: 0,
        reference: `checkout:${intentId}:free`,
        idempotencyKey,
        metadata: { checkout: { ...snapshot, kind } },
        transaction,
      });
    }
  }

  const creditApplied =
    kind === "credit"
      ? reusableReservation
        ? toAmount(reservation.amountEuros)
        : fullPrice
      : 0;
  const order = await orderRepository.createOrder(orderData, transaction);
  if (reservation) {
    await ledgerService.markCreditReservationConsumed(reservation, {
      transaction,
      orderId: order.id,
    });
  }
  await ledgerService.recordCheckout(
    kind === "credit"
      ? {
          order,
          cashCents: 0,
          creditAppliedEuros: creditApplied,
          reservation,
        }
      : { order },
    transaction,
  );
  await auditLogsRepository.createNewLogRecord(
    {
      orderId: order.id,
      action: AUDIT_LOGS_CONSTANTS.ORDER_CREATE,
      reason: kind === "free" ? "free service" : "paid with account credit",
      newValue: order.toJSON(),
      actorType:
        kind === "free"
          ? AUDIT_LOGS_CONSTANTS.ACTOR_SYSTEM
          : AUDIT_LOGS_CONSTANTS.ACTOR_CLIENT,
    },
    transaction,
  );
  // ADR 0013 Layer 1: signup-to-purchase velocity signal (same transaction,
  // so a rolled-back checkout leaves no signal behind).
  await safetyEmissionService.recordOrderCreatedSignal({ order, transaction });
  return {
    order,
    creditApplied,
    idempotentReplay: false,
  };
}

export async function payOrder(req) {
  const serviceId = hashIdUtil.hashIdDecode(req.query.serviceId);
  const optionId = hashIdUtil.hashIdDecode(req.query.optionId);
  const type = req.query.type;
  const rawIdempotencyKey =
    req.get?.("idempotency-key") || req.headers?.["idempotency-key"];
  const idempotencyKey =
    typeof rawIdempotencyKey === "string" && rawIdempotencyKey.trim()
      ? rawIdempotencyKey.trim().slice(0, 255)
      : null;
  const userId = req.auth.id;
  // Optional presentment currency for the card charge (defaults to EUR). The
  // ledger, fee split and provider balances stay EUR-denominated; Stripe
  // converts to EUR at settlement.
  const presentmentCurrency = stripeUtils.normalizePresentmentCurrency(
    req.query.currency,
  );
  if (!presentmentCurrency) {
    throw new AppError(
      422,
      `Unsupported checkout currency: ${req.query.currency}`,
      true,
      "This currency is not supported at checkout",
    );
  }
  const { service, option } = await assertCanEnroll({
    serviceId,
    optionId,
    type,
    userId,
  });
  const fullPrice = Math.max(Number(option.price) || 0, 0);
  const snapshot = checkoutSnapshot({
    service,
    serviceId,
    optionId,
    type,
    fullPrice,
    option,
    presentmentCurrency,
  });
  let cardCheckout = null;
  const t = await sequelize.transaction();
  try {
    // Serialise every checkout attempt for this user so credit cannot be read
    // twice by concurrent requests.
    await ledgerService.lockUserForCredit(userId, t);
    await ledgerService.releaseExpiredCreditReservations(userId, t);

    let existingReservation = null;
    if (idempotencyKey) {
      existingReservation = await db.CreditReservation.findOne({
        where: { userId, idempotencyKey },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
    }
    if (existingReservation) {
      const storedSnapshot = existingReservation.metadata?.checkout || null;
      if (
        !snapshotMatchesCheckout(storedSnapshot, {
          service,
          serviceId,
          optionId,
          type,
          fullPrice,
          presentmentCurrency,
        })
      ) {
        throw new AppError(
          409,
          "This idempotency key was already used for a different checkout",
          true,
          "Idempotency key reused",
        );
      }
      if (existingReservation.status === "released") {
        throw new AppError(
          409,
          "This checkout attempt has expired; please start again",
          true,
          "Checkout attempt expired",
        );
      }
      if (existingReservation.status === "consumed") {
        const reservedCredit = toAmount(existingReservation.amountEuros);
        const existingOrder = existingReservation.orderId
          ? await db.Order.findByPk(existingReservation.orderId, {
              transaction: t,
            })
          : null;
        await t.commit();
        if (fullPrice === 0) return { success: true };
        const piId = String(
          existingOrder?.stripePaymentIntentId ||
            existingReservation.paymentIntentId ||
            "",
        );
        if (/^pi_/.test(piId)) {
          return {
            success: true,
            alreadyProcessed: true,
            creditApplied: reservedCredit,
            amountDue: toAmount(Math.max(fullPrice - reservedCredit, 0)),
          };
        }
        return { success: true, creditApplied: reservedCredit };
      }
      // Active reservation from an in-flight card checkout: reuse it and ask
      // Stripe for the same idempotent PaymentIntent again.
      const reservedCredit = toAmount(existingReservation.amountEuros);
      const due = toAmount(
        Math.max(Math.round((fullPrice - reservedCredit) * 100) / 100, 0),
      );
      if (due > 0) {
        cardCheckout = {
          reservation: existingReservation,
          creditApplied: reservedCredit,
          amountDue: due,
          presentmentCurrency,
          metadata: buildCheckoutMetadata(
            userId,
            storedSnapshot,
            reservedCredit,
            existingReservation.reference,
          ),
          createdNewReservation: false,
        };
        await t.commit();
        return await submitCardCheckout(cardCheckout, idempotencyKey, userId);
      }
      // A reserved hold that covers the full price is consumed below like a
      // credit-only order.
      const result = await createImmediateOrder({
        transaction: t,
        userId,
        service,
        serviceId,
        optionId,
        type,
        option,
        fullPrice,
        snapshot,
        idempotencyKey,
        kind: "credit",
        reusableReservation: existingReservation,
      });
      if (result.idempotentReplay) {
        await t.commit();
        return { success: true, creditApplied: result.creditApplied };
      }
      await t.commit();
      await queueOrderActiveNotification(result.order);
      return { success: true, creditApplied: result.creditApplied };
    }

    if (fullPrice === 0) {
      const result = await createImmediateOrder({
        transaction: t,
        userId,
        service,
        serviceId,
        optionId,
        type,
        option,
        fullPrice,
        snapshot,
        idempotencyKey,
        kind: "free",
      });
      await t.commit();
      if (!result.idempotentReplay) {
        await queueOrderActiveNotification(result.order);
      }
      return { success: true };
    }

    const balance = Math.max(
      toAmount(await ledgerService.getClientBalance(userId, t)),
      0,
    );
    const creditApplied = toAmount(Math.min(balance, fullPrice));
    const amountDue = toAmount(
      Math.max(Math.round((fullPrice - creditApplied) * 100) / 100, 0),
    );

    if (amountDue === 0) {
      // Credit covers the whole order: create it without a card charge, but
      // keep the full price on the order so payout/invoice math stay correct.
      const result = await createImmediateOrder({
        transaction: t,
        userId,
        service,
        serviceId,
        optionId,
        type,
        option,
        fullPrice,
        snapshot,
        idempotencyKey,
        kind: "credit",
      });
      await t.commit();
      if (!result.idempotentReplay) {
        await queueOrderActiveNotification(result.order);
      }
      return { success: true, creditApplied: result.creditApplied };
    }

    // Paid service: hold the credit portion before creating the PaymentIntent.
    const reservation = await ledgerService.reserveCredit({
      userId,
      amountEuros: creditApplied,
      reference: `checkout:${uuidv4()}`,
      idempotencyKey,
      metadata: { checkout: snapshot },
      transaction: t,
    });
    cardCheckout = {
      reservation,
      creditApplied,
      amountDue,
      presentmentCurrency,
      metadata: buildCheckoutMetadata(
        userId,
        snapshot,
        creditApplied,
        reservation.reference,
      ),
      createdNewReservation: true,
    };
    await t.commit();
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }

  if (!cardCheckout) {
    // Unreachable: every branch above returns or populates cardCheckout.
    throw new AppError(500, "Checkout could not be initialised", false);
  }
  return await submitCardCheckout(cardCheckout, idempotencyKey, userId);
}

async function submitCardCheckout(checkout, idempotencyKey, userId) {
  try {
    // Platform credit is EUR-denominated and cannot be reconciled against a
    // non-EUR card charge, so the combination is rejected before any Stripe
    // call instead of being auto-refunded by the webhook later.
    if (checkout.presentmentCurrency !== "eur" && checkout.creditApplied > 0) {
      throw new AppError(
        422,
        `Checkout currency ${checkout.presentmentCurrency} cannot be combined with platform credit`,
        true,
        "Platform credit can only be used with EUR checkout",
      );
    }
    const pi = await stripeUtils.createPaymentIntent({
      amount: checkout.amountDue,
      currency: checkout.presentmentCurrency,
      metadata: checkout.metadata,
      idempotencyKey,
    });
    if (pi?.id) {
      await db.CreditReservation.update(
        { paymentIntentId: pi.id },
        {
          where: {
            id: checkout.reservation.id,
            paymentIntentId: null,
          },
        },
      ).catch((error) =>
        errorLogger("Failed to store PaymentIntent id on reservation:", error),
      );
    }
    return {
      clientSecret: pi.client_secret,
      creditApplied: checkout.creditApplied,
      amountDue: checkout.amountDue,
    };
  } catch (error) {
    if (checkout.createdNewReservation) {
      const releaseTx = await sequelize.transaction();
      try {
        await ledgerService.releaseCreditReservation({
          reservationId: checkout.reservation.id,
          userId,
          reason: "stripe_intent_failed",
          transaction: releaseTx,
        });
        await releaseTx.commit();
      } catch (releaseError) {
        if (!releaseTx.finished) await releaseTx.rollback();
        errorLogger("Failed to release credit reservation:", releaseError);
      }
    }
    throw error;
  }
}

async function assertOrderHasNoRefundState(order, transaction, message) {
  if (order.refundedAt || order.cancelledAt) {
    throw new AppError(
      409,
      message || "This order has already been cancelled or refunded",
      true,
      "Order already refunded or cancelled",
    );
  }
  const refundEntry = await db.LedgerEntry.findOne({
    where: {
      orderId: order.id,
      kind: { [Op.in]: ["refund", "refund_card"] },
    },
    transaction,
  });
  if (refundEntry) {
    throw new AppError(
      409,
      message || "This order has already been cancelled or refunded",
      true,
      "Order already refunded or cancelled",
    );
  }
}

export async function serviceProviderCloseOrder({
  orderId,
  auth,
  user,
  transaction,
}) {
  // serviceProviderFindOrder locks the order row (FOR UPDATE) and requires
  // status='active', so a concurrent cancel/refund cannot be overwritten by a
  // stale read here.
  const order = await orderRepository.serviceProviderFindOrder({
    orderId,
    SPID: auth.relatedId,
    transaction,
  });
  if (!order)
    throw new AppError(404, "order not found", false, "something went wrong");
  if (order.status !== "active") {
    throw new AppError(
      409,
      "Only active orders can be delivered",
      true,
      "Order is not active",
    );
  }
  await assertOrderHasNoRefundState(
    order,
    transaction,
    "A cancelled or refunded order cannot be marked as delivered",
  );
  const now = new Date();
  const oldValue = order.toJSON();
  const newValue = {
    ...oldValue,
    status: "pending_completion",
    deliveredAt: now,
    reviewEndsAt: addDays(now, ESCROW_HOLD_DAYS),
    cancellationRequestedAt: null,
    cancellationRequestedBy: null,
    cancellationReason: null,
  };
  await order.update(
    {
      status: "pending_completion",
      deliveredAt: now,
      reviewEndsAt: addDays(now, ESCROW_HOLD_DAYS),
      cancellationRequestedAt: null,
      cancellationRequestedBy: null,
      cancellationReason: null,
    },
    { transaction },
  );
  await auditLogsRepository.createNewLogRecord(
    {
      orderId: order.id,
      action: AUDIT_LOGS_CONSTANTS.ORDER_UPDATE,
      reason: "Order was closed by the service provider",
      actorSnapshot: user,
      oldValue,
      newValue,
      actorType: AUDIT_LOGS_CONSTANTS.ACTOR_PROVIDER,
    },
    transaction,
  );
  return order;
}

/**
 * Provider accepts a paid/free order inside the 3-day window.
 */
export async function acceptOrder({ orderId, auth, user }) {
  const transaction = await sequelize.transaction();
  try {
    const order = await db.Order.findOne({
      where: {
        id: orderId,
        serviceProviderId: auth.relatedId,
        status: "pending_acceptance",
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!order) {
      throw new AppError(
        404,
        "Order not found or already handled",
        true,
        "Order not pending acceptance",
      );
    }
    assertAcceptanceWindowOpen(order);
    const oldValue = order.toJSON();
    await order.update(
      { status: "active", acceptedAt: new Date() },
      { transaction },
    );
    await auditLogsRepository.createNewLogRecord(
      {
        orderId: order.id,
        action: AUDIT_LOGS_CONSTANTS.ORDER_UPDATE,
        reason: "Order accepted by the service provider",
        actorSnapshot: user,
        oldValue,
        newValue: order.toJSON(),
        actorType: AUDIT_LOGS_CONSTANTS.ACTOR_PROVIDER,
      },
      transaction,
    );
    await transaction.commit();
    await notificationQueue
      .add(NOTIFICATION_EVENTS.ORDER.ACCEPTED, { orderId: order.id })
      .catch((error) =>
        errorLogger("Failed to queue order accepted notification:", error),
      );
    return order;
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
}

function cleanReason(reason, fallback = null) {
  const text = maskContactInfo(String(reason ?? "").trim()).text.slice(0, 500);
  if (text) return text;
  return fallback;
}

async function assertNoOpenDispute(orderId, transaction, actionLabel = "cancelled") {
  const dispute = await db.Dispute.findOne({
    where: {
      orderId,
      status: { [Op.in]: ["open", "in_review"] },
    },
    transaction,
    lock: transaction?.LOCK?.UPDATE,
  });
  if (dispute) {
    throw new AppError(
      409,
      `This order has an open dispute and cannot be ${actionLabel} until the dispute is resolved`,
      true,
      "Open dispute",
    );
  }
}

function queueOrderCanceledNotification(order, extra = {}) {
  return notificationQueue
    .add(NOTIFICATION_EVENTS.ORDER.CANCELED, {
      orderId: order.id,
      cancelledBy: order.cancelledBy || null,
      cancellationReason: order.cancellationReason || order.declineReason || null,
      refundMethod: order.refundMethod || null,
      ...extra,
    })
    .catch((error) =>
      errorLogger("Failed to queue order cancellation notification:", error),
    );
}

/**
 * Provider declines an order inside the 3-day window. Funds are returned to
 * the client as card refund + ledger credit.
 */
export async function declineOrder({ orderId, auth, user, reason }) {
  const cleanDeclineReason = cleanReason(reason);
  if (!cleanDeclineReason) {
    throw new AppError(
      422,
      "A reason is required to decline an order",
      true,
      "Reason is required",
    );
  }
  const transaction = await sequelize.transaction();
  let order;
  try {
    order = await db.Order.findOne({
      where: {
        id: orderId,
        serviceProviderId: auth.relatedId,
        status: "pending_acceptance",
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!order) {
      throw new AppError(
        404,
        "Order not found or already handled",
        true,
        "Order not pending acceptance",
      );
    }
    assertAcceptanceWindowOpen(order);
    await assertNoOpenDispute(order.id, transaction, "declined");
    const oldValue = order.toJSON();
    const now = new Date();
    const refund = await refundService.refundOrderToClient({
      order,
      reason: cleanDeclineReason,
      actorType: "provider",
      actorId: auth.id,
      transaction,
      idempotencyKey: `order-${order.id}-refund`,
      metadata: { trigger: "provider_declined" },
    });
    await order.update(
      {
        status: "cancelled",
        declinedAt: now,
        cancelledAt: now,
        declineReason: cleanDeclineReason,
        cancellationReason: cleanDeclineReason,
        cancelledBy: "provider",
        refundMethod: refund.method,
        refundedAt: refund.method === "none" ? null : now,
      },
      { transaction },
    );
    await auditLogsRepository.createNewLogRecord(
      {
        orderId: order.id,
        action: AUDIT_LOGS_CONSTANTS.ORDER_UPDATE,
        reason: `Order declined by provider: ${cleanDeclineReason}`,
        actorSnapshot: user,
        oldValue,
        newValue: {
          ...order.toJSON(),
          refund: {
            method: refund.method,
            amountEuros: refund.amountEuros,
            fallbackToCredit: refund.fallbackToCredit,
          },
        },
        actorType: AUDIT_LOGS_CONSTANTS.ACTOR_PROVIDER,
      },
      transaction,
    );
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  await queueOrderCanceledNotification(order, { trigger: "declined" });
  // ADR 0013 Layer 1: post-chat cancellation signal for provider declines.
  await safetyEmissionService.recordProviderCancellationSignal({
    order,
    actorUserId: auth.id,
    cancelledBy: "provider",
  });
  return order;
}

/**
 * A client asks to cancel; the provider must agree (mutual cancellation).
 */
export async function requestCancellation({ orderId, userId, reason }) {
  const transaction = await sequelize.transaction();
  let order;
  try {
    order = await db.Order.findOne({
      where: { id: orderId, userId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!order) throw new AppError(404, "Order not found", true, "Order not found");
    if (!["pending_acceptance", "active"].includes(order.status)) {
      throw new AppError(
        409,
        "This order can no longer be cancelled",
        true,
        "Order not cancellable",
      );
    }
    await assertNoOpenDispute(order.id, transaction);
    if (order.cancellationRequestedBy === "client") {
      throw new AppError(
        409,
        "A cancellation request is already waiting for the provider",
        true,
        "Cancellation already requested",
      );
    }
    await order.update(
      {
        cancellationRequestedAt: new Date(),
        cancellationRequestedBy: "client",
        cancellationReason: cleanReason(reason, "Client requested cancellation"),
      },
      { transaction },
    );
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  await notificationQueue
    .add(NOTIFICATION_EVENTS.ORDER.CANCELLATION_REQUESTED, {
      orderId: order.id,
    })
    .catch((error) =>
      errorLogger("Failed to queue cancellation request notification:", error),
    );
  return order;
}

/**
 * Provider agrees to a client cancellation request, or cancels on their own
 * before delivery. Both paths return the client's money as credit.
 */
export async function cancelOrderMutually({ orderId, auth, user, reason }) {
  const transaction = await sequelize.transaction();
  let order;
  try {
    order = await db.Order.findOne({
      where: { id: orderId, serviceProviderId: auth.relatedId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!order) throw new AppError(404, "Order not found", true, "Order not found");
    if (!["pending_acceptance", "active"].includes(order.status)) {
      throw new AppError(
        409,
        "Only orders that have not been delivered can be cancelled",
        true,
        "Order not cancellable",
      );
    }
    await assertNoOpenDispute(order.id, transaction);
    const clientRequested =
      order.cancellationRequestedBy === "client" &&
      Boolean(order.cancellationRequestedAt);
    const cleanNote = cleanReason(reason);
    if (!clientRequested && !cleanNote) {
      throw new AppError(
        422,
        "A reason is required to cancel an order",
        true,
        "Reason is required",
      );
    }
    const cancellationReason = clientRequested
      ? cleanNote || order.cancellationReason || "Client requested cancellation"
      : cleanNote;
    const oldValue = order.toJSON();
    const now = new Date();
    const refund = await refundService.refundOrderToClient({
      order,
      reason: cancellationReason,
      actorType: "provider",
      actorId: auth.id,
      transaction,
      idempotencyKey: `order-${order.id}-refund`,
      metadata: {
        trigger: clientRequested ? "client_request_agreed" : "provider_cancelled",
      },
    });
    await order.update(
      {
        status: "cancelled",
        cancelledAt: now,
        cancellationReason,
        cancelledBy: clientRequested ? "client" : "provider",
        refundMethod: refund.method,
        refundedAt: refund.method === "none" ? null : now,
      },
      { transaction },
    );
    await auditLogsRepository.createNewLogRecord(
      {
        orderId: order.id,
        action: AUDIT_LOGS_CONSTANTS.ORDER_UPDATE,
        reason: clientRequested
          ? `Order cancelled after client request: ${cancellationReason}`
          : `Order cancelled by provider: ${cancellationReason}`,
        actorSnapshot: user,
        oldValue,
        newValue: {
          ...order.toJSON(),
          refund: {
            method: refund.method,
            amountEuros: refund.amountEuros,
            fallbackToCredit: refund.fallbackToCredit,
          },
        },
        actorType: AUDIT_LOGS_CONSTANTS.ACTOR_PROVIDER,
      },
      transaction,
    );
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }
  await queueOrderCanceledNotification(order, {
    trigger: order.cancelledBy === "client" ? "client_request_agreed" : "provider_cancelled",
  });
  // ADR 0013 Layer 1: post-chat cancellation signal. Only provider-initiated
  // cancellations are signaled — agreeing to a client request is not abuse.
  if (order.cancelledBy === "provider") {
    await safetyEmissionService.recordProviderCancellationSignal({
      order,
      actorUserId: auth.id,
      cancelledBy: "provider",
    });
  }
  return order;
}

/**
 * Cron: expire pending acceptances after the 3-day window.
 */
export async function expirePendingAcceptances() {
  const cutoff = new Date();
  const legacyCutoff = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
  const orders = await db.Order.findAll({
    where: {
      status: "pending_acceptance",
      [Op.or]: [
        { acceptanceDeadline: { [Op.lte]: cutoff } },
        {
          acceptanceDeadline: null,
          createdAt: { [Op.lte]: legacyCutoff },
        },
      ],
    },
    attributes: ["id"],
  });
  let expired = 0;
  for (const row of orders) {
    const transaction = await sequelize.transaction();
    let order;
    let refund;
    try {
      order = await db.Order.findByPk(row.id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!order || order.status !== "pending_acceptance") {
        await transaction.commit();
        continue;
      }
      const oldValue = order.toJSON();
      const now = new Date();
      refund = await refundService.refundOrderToClient({
        order,
        reason: "Provider did not accept within 3 days",
        actorType: "system",
        actorId: null,
        transaction,
        idempotencyKey: `order-${order.id}-refund`,
        metadata: { trigger: "acceptance_expired" },
      });
      await order.update(
        {
          status: "cancelled",
          cancelledAt: now,
          cancellationReason: "Provider did not accept within 3 days",
          cancelledBy: "system",
          refundMethod: refund.method,
          refundedAt: refund.method === "none" ? null : now,
        },
        { transaction },
      );
      await auditLogsRepository.createNewLogRecord(
        {
          orderId: order.id,
          action: AUDIT_LOGS_CONSTANTS.ORDER_UPDATE,
          reason: "Order expired because the provider did not accept within 3 days",
          oldValue,
          newValue: {
            ...order.toJSON(),
            refund: {
              method: refund.method,
              amountEuros: refund.amountEuros,
              fallbackToCredit: refund.fallbackToCredit,
            },
          },
          actorType: AUDIT_LOGS_CONSTANTS.ACTOR_SYSTEM,
        },
        transaction,
      );
      await transaction.commit();
      expired += 1;
      await queueOrderCanceledNotification(order, {
        trigger: "acceptance_expired",
      });
    } catch (error) {
      if (!transaction.finished) await transaction.rollback();
      errorLogger(`Failed to expire order ${row.id}:`, error);
    }
  }
  return expired;
}

export async function getOrdersForClient(userId, filters) {
  const orders = await orderRepository.getOrdersForClient(userId, filters);
  return { ...orders, data: ordersMapper.sanitizeOrders(orders.data) };
}

export async function confirmClientOrder({ userId, orderId }) {
  const order = await db.Order.findOne({
    where: { id: orderId, userId },
  });
  if (!order) {
    throw new AppError(404, "Order not found", true, "Order not found");
  }
  if (order.status !== "pending_completion") {
    throw new AppError(
      409,
      "Only orders awaiting completion can be confirmed",
      true,
      "Order is not awaiting completion",
    );
  }
  return escrowService.releaseOrderToPayout({
    orderId: order.id,
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_CLIENT,
    actorId: userId,
    reason: "Client confirmed delivery and released escrow",
  });
}

export async function getOrdersForAdmin(filters) {
  const orders = await orderRepository.getOrdersAdmin(filters);
  return { ...orders, data: ordersMapper.sanitizeOrders(orders.data) };
}

export async function getOrderById(orderId) {
  const order = await orderRepository.getOrderById(orderId);
  if (!order) return null;
  const related = await orderRepository.getRelatedOrderItem(order);
  if (related) {
    order.setDataValue("relatedLabel", related.label || null);
  }
  return ordersMapper.sanitizeOrders([order])[0];
}

/**
 * Read-only owned-service summary for the signed-in client: every order the
 * client has for one service, newest first, with hashed ids and only the
 * fields the public service page needs to render its owned state.
 */
export async function getClientOwnedServiceOrders({ userId, serviceId }) {
  if (!userId || !serviceId) return [];
  const orders = await db.Order.findAll({
    where: { userId, serviceId },
    include: [
      {
        model: db.Dispute,
        attributes: ["status"],
        required: false,
      },
      {
        model: db.Variant,
        as: "variant",
        attributes: ["id", "label"],
        required: false,
      },
      {
        model: db.Timeline,
        as: "timeline",
        attributes: ["id", "label"],
        required: false,
      },
    ],
    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
  });

  return orders.map((order) => {
    const isTimeline = order.relatedType === "timeline";
    const option = isTimeline ? order.timeline : order.variant;
    const hashedOptionId = order.relatedId
      ? hashIdUtil.hashIdEncode(order.relatedId)
      : null;
    return {
      id: hashIdUtil.hashIdEncode(order.id),
      serviceId: hashIdUtil.hashIdEncode(order.serviceId),
      serviceType: order.relatedType,
      optionId: hashedOptionId,
      optionLabel: option?.label ?? null,
      status: order.status,
      dueAt: order.dueAt ?? null,
      timelineId: isTimeline ? hashedOptionId : null,
      dispute: order.Dispute ? { status: order.Dispute.status } : null,
    };
  });
}

export async function getClientOrderDetail(userId, orderId) {
  const order = await orderRepository.getOrderDetailById(orderId);
  if (!order) throw new AppError(404, "Order not found", true, "Order not found");
  if (Number(order.userId) !== Number(userId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  const related = await orderRepository.getRelatedOrderItem(order);
  return ordersMapper.sanitizeOrderDetail(order, {
    perspective: "client",
    related,
  });
}

export async function getProviderOrderDetail(serviceProviderId, orderId) {
  const order = await orderRepository.getOrderDetailById(orderId);
  if (!order) throw new AppError(404, "Order not found", true, "Order not found");
  if (Number(order.serviceProviderId) !== Number(serviceProviderId)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  const related = await orderRepository.getRelatedOrderItem(order);
  return ordersMapper.sanitizeOrderDetail(order, {
    perspective: "provider",
    related,
  });
}

export const orderService = {
  getOrdersForSP,
  getOrdersForAdmin,
  getOrderById,
  getClientOwnedServiceOrders,
  getClientOrderDetail,
  getProviderOrderDetail,
  serviceProviderCloseOrder,
  getOrdersForClient,
  payOrder,
  confirmClientOrder,
  checkIfUserBoughtService,
  acceptOrder,
  declineOrder,
  requestCancellation,
  cancelOrderMutually,
  expirePendingAcceptances,
  assertCanEnroll,
};
export default orderService;
