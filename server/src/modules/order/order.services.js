import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import stripeUtils from "../../utils/stripe.util.js";
import orderRepository from "./order.repository.js";
import { v4 as uuidv4 } from "uuid";
import ordersMapper from "./order.mapper.js";
import { Sequelize } from "sequelize";
import { sequelize } from "../../configs/database.js";
import auditLogsRepository from "../auditLogs/auditLogs.repository.js";
import { AUDIT_LOGS_CONSTANTS } from "../../configs/constants.js";
import escrowService from "../../services/escrow.service.js";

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
  const service = await orderRepository.getServiceForPayment({
    serviceId,
    optionId,
    type,
  });
  const metadata = {
    serviceId,
    userId: req.auth.id,
    serviceProviderId: service.serviceProviderId,
    relatedType: type,
    relatedId: optionId,
  };
  const amount =
    type === "timeline" ? service.timelines.price : service.variants.price;
  // // in the future subscription may go here
  if (amount === 0) {
    const t = await sequelize.transaction();
    try {
      //free service
      const orderData = {
        amount: 0,
        status: "active",
        userId: metadata.userId,
        serviceId: metadata.serviceId,
        serviceProviderId: service.serviceProviderId,
        relatedType: type,
        relatedId: optionId,
        stripePaymentIntentId: uuidv4(),
        currency: "eur",
      };
      const order = await orderRepository.createOrder(orderData, t);
      const logData = {
        orderId: order.id,
        action: AUDIT_LOGS_CONSTANTS.ORDER_CREATE,
        reason: "free service",
        newValue: order.toJSON(),
        actorType: AUDIT_LOGS_CONSTANTS.ACTOR_SYSTEM,
      };
      await auditLogsRepository.createNewLogRecord(logData, t);
      await t.commit();
    } catch (error) {
      if (!t.finished) await t.rollback();
      throw error;
    }

    return { success: true };
  } else {
    //paid service
    const pi = await stripeUtils.createPaymentIntent({
      amount,
      metadata,
      idempotencyKey,
    });
    return {
      clientSecret: pi.client_secret,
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
    newValue: { ...order.toJSON(), status: "completed" },
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_PROVIDER,
  };
  await order.update({ status: "pending_completion" }, { transaction });
  await auditLogsRepository.createNewLogRecord(logData, transaction);
  return;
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
};
export default orderService;
