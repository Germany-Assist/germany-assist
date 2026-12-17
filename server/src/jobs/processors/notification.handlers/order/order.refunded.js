import db from "../../../../database/index.js";
import socketNotificationServices from "../../../../sockets/services/notificationService.js";
import { sequelize } from "../../../../configs/database.js";
import hashIdUtil from "../../../../utils/hashId.util.js";
import { errorLogger } from "../../../../utils/loggers.js";
import { orderStatusEmail } from "../../../../services/email/templates/orderStatusEmail.js";
import emailQueue from "../../../../jobs/queues/email.queue.js";
import { isProviderNotificationEnabled } from "../../../../utils/providerPreferences.util.js";
import { FRONTEND_URL } from "../../../../configs/serverConfig.js";

function absoluteFrontendUrl(path) {
  const base = String(FRONTEND_URL || "").trim().replace(/\/$/, "");
  if (!base) return path;
  const origin = /^https?:\/\//i.test(base) ? base : `https://${base}`;
  return `${origin}${path}`;
}

function refundMessage(method) {
  switch (method) {
    case "card":
      return "The refund was sent to the client's original card.";
    case "credit":
      return "The refund was added to the client's Germany Assist account credit.";
    case "mixed":
      return "Part of the refund was sent to the client's original card and the rest added to account credit.";
    default:
      return "No payment was returned.";
  }
}

// Triggered when a dispute resolution refunds the client (full or partial).
async function handleOrderRefunded({
  orderId,
  refundMethod = null,
  refundAmount = null,
  fallbackToCredit = false,
  reason = "Order refunded",
}) {
  if (!orderId) throw new Error("orderId is required");
  const order = await db.Order.findOne({
    where: { id: orderId },
    include: [
      { model: db.User, attributes: ["id", "email"] },
      { model: db.ServiceProvider, attributes: ["id", "email", "name"] },
      { model: db.Service, attributes: ["id", "title"] },
    ],
  });
  if (!order || !order.User || !order.ServiceProvider || !order.Service) {
    throw new Error(
      `Order ${orderId} or its relations (User/ServiceProvider/Service) not found`,
    );
  }

  const hashedOrderId = hashIdUtil.hashIdEncode(orderId);
  const orderPath = `/dashboard/orders/${hashedOrderId}`;
  const serviceTitle = order.Service.title;
  const method = order.refundMethod || refundMethod || "credit";
  const amountCopy =
    refundAmount !== null && refundAmount !== undefined
      ? ` (€${Number(refundAmount).toFixed(2)})`
      : "";
  const notifyProvider = await isProviderNotificationEnabled(
    order.ServiceProvider.id,
    "orderUpdates",
  );

  const userMessage = `Order #${hashedOrderId} for "${serviceTitle}" was refunded${amountCopy}. ${refundMessage(method)}${
    fallbackToCredit
      ? " The card refund could not be completed immediately, so the amount was returned as account credit."
      : ""
  }`;
  const providerMessage = `Dispute review for order #${hashedOrderId} for "${serviceTitle}" resulted in a client refund${amountCopy}. ${reason}`;
  const templateParams = {
    orderRef: hashedOrderId,
    serviceTitle,
    ...(refundAmount !== null && refundAmount !== undefined
      ? {
          amount: Number(refundAmount),
          currency: String(order.currency || "eur"),
        }
      : {}),
  };

  const transaction = await sequelize.transaction();
  try {
    const userNotification = await db.Notification.create(
      {
        message: userMessage,
        url: orderPath,
        type: "warning",
        category: "finance",
        title: "Order refunded",
        userId: order.User.id,
        metadata: {
          serviceProviderId: order.ServiceProvider.id,
          serviceId: order.Service.id,
          orderId,
          refundMethod: method,
          refundAmount,
          templateKey: "order.refunded",
          templateParams,
          actions: [
            {
              id: "viewOrder",
              label: "View order",
              url: orderPath,
              tone: "secondary",
            },
          ],
        },
      },
      { transaction },
    );
    const providerNotification = notifyProvider
      ? await db.Notification.create(
          {
            message: providerMessage,
            url: orderPath,
            type: "info",
            category: "finance",
            title: "Order refunded",
            serviceProviderId: order.ServiceProvider.id,
            metadata: {
              serviceProviderId: order.ServiceProvider.id,
              serviceId: order.Service.id,
              orderId,
              refundMethod: method,
              templateKey: "order.refunded",
              templateParams,
            },
          },
          { transaction },
        )
      : null;
    await transaction.commit();

    socketNotificationServices.sendSocketNotification(order.User.id, {
      id: hashIdUtil.hashIdEncode(userNotification.id),
      message: userMessage,
    });
    if (providerNotification) {
      socketNotificationServices.sendSocketNotificationToProvider(
        order.ServiceProvider.id,
        {
          id: hashIdUtil.hashIdEncode(providerNotification.id),
          message: providerMessage,
        },
      );
    }

    const userEmailHtml = orderStatusEmail({
      title: "Your order was refunded",
      recipientName: order.User.email,
      mainMessage: userMessage,
      orderId: hashedOrderId,
      serviceTitle,
      actionUrl: absoluteFrontendUrl(orderPath),
      actionLabel: "View order",
    });
    const emails = [
      emailQueue.add("sendEmail", {
        to: order.User.email,
        subject: "Your Order Was Refunded - Germany Assist",
        html: userEmailHtml,
      }),
    ];
    if (notifyProvider && order.ServiceProvider.email) {
      const providerEmailHtml = orderStatusEmail({
        title: "Order refunded",
        recipientName:
          order.ServiceProvider.name || order.ServiceProvider.email,
        mainMessage: providerMessage,
        orderId: hashedOrderId,
        serviceTitle,
        actionUrl: absoluteFrontendUrl(orderPath),
        actionLabel: "View order",
      });
      emails.push(
        emailQueue.add("sendEmail", {
          to: order.ServiceProvider.email,
          subject: "Order Refunded - Germany Assist",
          html: providerEmailHtml,
        }),
      );
    }
    await Promise.all(emails);
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    errorLogger("Failed handling order refunded:", error);
    throw error;
  }
  return { success: true };
}

export default handleOrderRefunded;
