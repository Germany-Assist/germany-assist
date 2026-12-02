import orderService, { getOrdersForSP } from "../order/order.services.js";
import hashIdUtil from "../../utils/hashId.util.js";
import authUtil from "../../utils/authorize.util.js";
import { sequelize } from "../../configs/database.js";
import notificationQueue from "../../jobs/queues/notification.queue.js";
import { NOTIFICATION_EVENTS } from "../../configs/constants.js";
import { AppError } from "../../utils/error.class.js";
export async function payOrder(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"], false);
    const message = await orderService.payOrder(req);
    res.send({
      success: true,
      message,
    });
  } catch (error) {
    next(error);
  }
}

export async function getOrdersSP(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_rep",
      "service_provider_root",
    ]);
    const orders = await orderService.getOrdersForSP(
      req.auth.relatedId,
      req.query,
    );
    res.send(orders);
  } catch (err) {
    next(err);
  }
}
export async function getOrdersClient(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    const orders = await orderService.getOrdersForClient(
      req.auth.id,
      req.query,
    );
    res.send(orders);
  } catch (err) {
    next(err);
  }
}
export async function serviceProviderCloseOrder(req, res, next) {
  const transaction = await sequelize.transaction();
  try {
    const user = await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_rep",
      "service_provider_root",
    ]);
    const { orderId } = req.params;

    await orderService.serviceProviderCloseOrder({
      orderId: hashIdUtil.hashIdDecode(orderId),
      auth: req.auth,
      user,
      transaction,
    });
    await notificationQueue.add(NOTIFICATION_EVENTS.ORDER.CLOSED, {
      orderId: hashIdUtil.hashIdDecode(orderId),
    });
    await transaction.commit();
    res.send({
      success: true,
      message:
        "The Order was closed successfully 14 days for the escrow window",
    });
  } catch (err) {
    await transaction.rollback();
    next(err);
  }
}
export async function getOrdersAdmin(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["admin", "super_admin"]);
    const orders = await orderService.getOrdersForAdmin(req.query);
    res.send(orders);
  } catch (err) {
    next(err);
  }
}

export async function getOrderAdmin(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["admin", "super_admin"]);
    const order = await orderService.getOrderById(
      hashIdUtil.hashIdDecode(req.params.orderId),
    );
    if (!order) throw new AppError(404, "Order not found", true);
    res.send(order);
  } catch (err) {
    next(err);
  }
}

export async function getClientOrderDetail(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    const order = await orderService.getClientOrderDetail(
      req.auth.id,
      hashIdUtil.hashIdDecode(req.params.orderId),
    );
    res.send(order);
  } catch (err) {
    next(err);
  }
}

export async function confirmClientOrder(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    const result = await orderService.confirmClientOrder({
      userId: req.auth.id,
      orderId: hashIdUtil.hashIdDecode(req.params.orderId),
    });
    res.send({
      success: true,
      message: "Delivery confirmed and escrow released",
      payoutId: result.payout?.id || null,
    });
  } catch (err) {
    next(err);
  }
}

export async function getProviderOrderDetail(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_rep",
      "service_provider_root",
    ]);
    const order = await orderService.getProviderOrderDetail(
      req.auth.relatedId,
      hashIdUtil.hashIdDecode(req.params.orderId),
    );
    res.send(order);
  } catch (err) {
    next(err);
  }
}

export async function checkIfUserBoughtService(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    const orders = await orderService.checkIfUserBoughtService({
      userId: req.auth.id,
      serviceId: req.params.serviceId,
    });
    res.send(orders);
  } catch (err) {
    next(err);
  }
}

const orderController = {
  serviceProviderCloseOrder,
  checkIfUserBoughtService,
  getOrdersAdmin,
  getOrderAdmin,
  getClientOrderDetail,
  confirmClientOrder,
  getProviderOrderDetail,
  payOrder,
  getOrdersSP,
  getOrdersClient,
};

export default orderController;
