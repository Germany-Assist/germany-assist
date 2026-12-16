import orderService, { getOrdersForSP } from "../order/order.services.js";
import hashIdUtil from "../../utils/hashId.util.js";
import authUtil from "../../utils/authorize.util.js";
import { sequelize } from "../../configs/database.js";
import notificationQueue from "../../jobs/queues/notification.queue.js";
import { NOTIFICATION_EVENTS } from "../../configs/constants.js";
import { AppError } from "../../utils/error.class.js";
import db from "../../database/index.js";
import ledgerService from "../../services/ledger.service.js";
import invoiceService from "../../services/invoice.service.js";
import { getProviderAccess } from "../providerTeam/team.access.js";
import { ESCROW_HOLD_DAYS } from "../../configs/serverConfig.js";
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
    const access = await getProviderAccess(req.auth.id);
    if (!access?.flags?.canAccessFinance) {
      (orders?.data || []).forEach((order) => {
        delete order.payoutId;
        delete order.payoutStatus;
        delete order.amountToPay;
        delete order.payout;
      });
    }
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
    await transaction.commit();
    await notificationQueue
      .add(NOTIFICATION_EVENTS.ORDER.CLOSED, {
        orderId: hashIdUtil.hashIdDecode(orderId),
      })
      .catch(() => {});
    res.send({
      success: true,
      message: `The order was closed successfully and enters the ${ESCROW_HOLD_DAYS}-day escrow review window`,
    });
  } catch (err) {
    if (!transaction.finished) await transaction.rollback();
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

export async function getClientOwnedServiceOrders(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    const data = await orderService.getClientOwnedServiceOrders({
      userId: req.auth.id,
      serviceId: hashIdUtil.hashIdDecode(req.params.serviceId),
    });
    res.send({ data });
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

export async function acceptOrder(req, res, next) {
  try {
    const user = await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_rep",
      "service_provider_root",
    ]);
    await orderService.acceptOrder({
      orderId: hashIdUtil.hashIdDecode(req.params.orderId),
      auth: req.auth,
      user,
    });
    res.send({ success: true, message: "Order accepted" });
  } catch (err) {
    next(err);
  }
}

export async function declineOrder(req, res, next) {
  try {
    const user = await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_rep",
      "service_provider_root",
    ]);
    await orderService.declineOrder({
      orderId: hashIdUtil.hashIdDecode(req.params.orderId),
      auth: req.auth,
      user,
      reason: req.body?.reason,
    });
    res.send({ success: true, message: "Order declined and refunded" });
  } catch (err) {
    next(err);
  }
}

export async function requestCancellation(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    await orderService.requestCancellation({
      orderId: hashIdUtil.hashIdDecode(req.params.orderId),
      userId: req.auth.id,
      reason: req.body?.reason,
    });
    res.send({ success: true, message: "Cancellation requested" });
  } catch (err) {
    next(err);
  }
}

export async function cancelOrderMutually(req, res, next) {
  try {
    const user = await authUtil.checkRoleAndPermission(req.auth, [
      "service_provider_rep",
      "service_provider_root",
    ]);
    await orderService.cancelOrderMutually({
      orderId: hashIdUtil.hashIdDecode(req.params.orderId),
      auth: req.auth,
      user,
      reason: req.body?.reason,
    });
    res.send({ success: true, message: "Order cancelled and refunded" });
  } catch (err) {
    next(err);
  }
}

export async function getWallet(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    const [balance, totalSpent] = await Promise.all([
      ledgerService.getClientBalance(req.auth.id),
      ledgerService.getClientTotalSpent(req.auth.id),
    ]);
    res.send({ balance, totalSpent, currency: "eur" });
  } catch (err) {
    next(err);
  }
}

export async function getLedger(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    const ledger = await ledgerService.getClientLedger(req.auth.id, req.query);
    res.send(ledger);
  } catch (err) {
    next(err);
  }
}

export async function downloadInvoice(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, [
      "client",
      "admin",
      "super_admin",
    ]);
    const orderId = hashIdUtil.hashIdDecode(req.params.orderId);
    const order = await db.Order.findByPk(orderId, {
      include: [
        { model: db.User, required: false },
        { model: db.Service, required: false },
        { model: db.ServiceProvider, required: false },
      ],
    });
    if (!order) throw new AppError(404, "Order not found", true, "Order not found");
    if (
      req.auth.role === "client" &&
      Number(order.userId) !== Number(req.auth.id)
    ) {
      throw new AppError(403, "Forbidden", true, "Forbidden");
    }
    const invoice = await invoiceService.ensureInvoice(order);
    const pdf = await invoiceService.renderInvoicePdf({
      invoice,
      order,
      user: order.User,
      service: order.Service,
      provider: order.ServiceProvider,
    });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${invoice.number}.pdf"`,
    );
    res.send(pdf);
  } catch (err) {
    next(err);
  }
}

const orderController = {
  serviceProviderCloseOrder,
  checkIfUserBoughtService,
  getOrdersAdmin,
  getOrderAdmin,
  getClientOwnedServiceOrders,
  getClientOrderDetail,
  confirmClientOrder,
  getProviderOrderDetail,
  payOrder,
  getOrdersSP,
  getOrdersClient,
  acceptOrder,
  declineOrder,
  requestCancellation,
  cancelOrderMutually,
  getWallet,
  getLedger,
  downloadInvoice,
};

export default orderController;
