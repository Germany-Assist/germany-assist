import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import stripeUtils from "../../utils/stripe.util.js";
import orderRepository from "./order.repository.js";
import { v4 as uuidv4 } from "uuid";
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
export async function payOrder(req) {
  const serviceId = hashIdUtil.hashIdDecode(req.query.serviceId);
  const optionId = hashIdUtil.hashIdDecode(req.query.optionId);
  const type = req.query.type;
  const idempotencyKey =
    req.get?.("idempotency-key") || req.headers?.["idempotency-key"];
  const { service, option } = await assertCanEnroll({
    serviceId,
    optionId,
    type,
    userId: req.auth.id,
  });
  const fullPrice = Math.max(Number(option.price) || 0, 0);
  const balance = Math.max(
    Number(await ledgerService.getClientBalance(req.auth.id)) || 0,
    0,
  );
  const creditApplied = Math.min(balance, fullPrice);
  const amountDue = Math.max(
    Math.round((fullPrice - creditApplied) * 100) / 100,
    0,
  );
  const metadata = {
    serviceId,
    userId: req.auth.id,
    serviceProviderId: service.serviceProviderId,
    relatedType: type,
    relatedId: optionId,
    orderAmountEuros: fullPrice,
    creditAppliedEuros: creditApplied,
    deliveryDays:
      type === "oneTime" ? Number(option.deliveryTime) || 0 : undefined,
    timelineEndDate:
      type === "timeline" && option.endDate
        ? new Date(option.endDate).toISOString()
        : undefined,
  };
  // // in the future subscription may go here
  if (fullPrice === 0) {
    const t = await sequelize.transaction();
    try {
      const now = new Date();
      // Free services still go through provider acceptance.
      const orderData = {
        amount: 0,
        status: "pending_acceptance",
        acceptanceDeadline: acceptanceDeadline(now),
        dueAt: enrollmentDeadline(type, option, now),
        userId: metadata.userId,
        serviceId: metadata.serviceId,
        serviceProviderId: service.serviceProviderId,
        relatedType: type,
        relatedId: optionId,
        stripePaymentIntentId: uuidv4(),
        currency: "eur",
      };
      const order = await orderRepository.createOrder(orderData, t);
      await ledgerService.recordCheckout({ order }, t);
      const logData = {
        orderId: order.id,
        action: AUDIT_LOGS_CONSTANTS.ORDER_CREATE,
        reason: "free service",
        newValue: order.toJSON(),
        actorType: AUDIT_LOGS_CONSTANTS.ACTOR_SYSTEM,
      };
      await auditLogsRepository.createNewLogRecord(logData, t);
      await t.commit();
      await queueOrderActiveNotification(order);
    } catch (error) {
      if (!t.finished) await t.rollback();
      throw error;
    }

    return { success: true };
  }

  if (amountDue === 0) {
    // Credit covers the whole order: create it without a card charge, but keep
    // the full price on the order so payout and invoice math stay correct.
    const t = await sequelize.transaction();
    try {
      const now = new Date();
      const order = await orderRepository.createOrder(
        {
          amount: Math.round(fullPrice * 100),
          status: "pending_acceptance",
          acceptanceDeadline: acceptanceDeadline(now),
          dueAt: enrollmentDeadline(type, option, now),
          userId: metadata.userId,
          serviceId: metadata.serviceId,
          serviceProviderId: service.serviceProviderId,
          relatedType: type,
          relatedId: optionId,
          stripePaymentIntentId: `credit_${uuidv4()}`,
          currency: "eur",
        },
        t,
      );
      await ledgerService.recordCheckout(
        { order, cashCents: 0, creditAppliedEuros: creditApplied },
        t,
      );
      await auditLogsRepository.createNewLogRecord(
        {
          orderId: order.id,
          action: AUDIT_LOGS_CONSTANTS.ORDER_CREATE,
          reason: "paid with account credit",
          newValue: order.toJSON(),
          actorType: AUDIT_LOGS_CONSTANTS.ACTOR_CLIENT,
        },
        t,
      );
      await t.commit();
      await queueOrderActiveNotification(order);
      return { success: true, creditApplied };
    } catch (error) {
      if (!t.finished) await t.rollback();
      throw error;
    }
  }

  {
    //paid service
    const pi = await stripeUtils.createPaymentIntent({
      amount: amountDue,
      metadata,
      idempotencyKey,
    });
    return {
      clientSecret: pi.client_secret,
      creditApplied,
      amountDue,
    };
  }
}

export async function serviceProviderCloseOrder({
  orderId,
  auth,
  user,
  transaction,
}) {
  const order = await orderRepository.serviceProviderFindOrder({
    orderId,
    SPID: auth.relatedId,
    transaction,
  });
  if (!order)
    throw new AppError(404, "order not found", false, "something went wrong");
  const logData = {
    orderId: order.id,
    action: AUDIT_LOGS_CONSTANTS.ORDER_UPDATE,
    reason: "Order was closed by the service provider",
    actorSnapshot: user,
    oldValue: order.toJSON(),
    newValue: { ...order.toJSON(), status: "pending_completion" },
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_PROVIDER,
  };
  const now = new Date();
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
  await auditLogsRepository.createNewLogRecord(logData, transaction);
  return;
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
  return await orderRepository.getOrderById(orderId);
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
