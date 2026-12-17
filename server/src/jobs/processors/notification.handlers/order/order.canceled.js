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
      return "The amount you paid was refunded to your original card.";
    case "credit":
      return "The amount you paid was added to your Germany Assist account credit.";
    case "mixed":
      return "Part of the amount you paid was refunded to your card and the rest was added to your account credit.";
    default:
      return "No payment was taken for this order.";
  }
}

// Triggered by provider decline, provider cancellation, agreed client
// cancellation and acceptance expiry.
async function handleOrderCanceled({
  orderId,
  cancelledBy = null,
  cancellationReason = null,
  refundMethod = null,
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
  const method = order.refundMethod || refundMethod || "none";
  const who = order.cancelledBy || cancelledBy || "system";
  const reason =
    cancellationReason ||
    order.cancellationReason ||
    order.declineReason ||
    "No reason was recorded.";
  const notifyProvider = await isProviderNotificationEnabled(
    order.ServiceProvider.id,
    "orderUpdates",
  );

  const userMessage = `Order #${hashedOrderId} for "${serviceTitle}" was cancelled. ${refundMessage(method)} Reason: ${reason}`;
  const providerMessage = `Order #${hashedOrderId} for "${serviceTitle}" was cancelled ${
    who === "provider" ? "by you" : who === "system" ? "automatically" : "after the client's request"
  }. Reason: ${reason}`;
  const templateParams = { orderRef: hashedOrderId, serviceTitle };

  const transaction = await sequelize.transaction();
  try {
    const userNotification = await db.Notification.create(
      {
        message: userMessage,
        url: orderPath,
        type: "warning",
        category: "orders",
        title: "Order cancelled",
        userId: order.User.id,
        metadata: {
          serviceProviderId: order.ServiceProvider.id,
          serviceId: order.Service.id,
          orderId,
          refundMethod: method,
          reason,
          cancelledBy: who,
          templateKey: "order.cancelled",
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
            type: "warning",
            category: "orders",
            title: "Order cancelled",
            serviceProviderId: order.ServiceProvider.id,
            metadata: {
              serviceProviderId: order.ServiceProvider.id,
              serviceId: order.Service.id,
              orderId,
              reason,
              cancelledBy: who,
              templateKey: "order.cancelled",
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
      title: "Your order was cancelled",
      recipientName: order.User.email,
      mainMessage: userMessage,
      orderId: hashedOrderId,
      serviceTitle,
      actionUrl: absoluteFrontendUrl(orderPath),
      actionLabel: "View order",
    });
    const providerEmailHtml = orderStatusEmail({
      title: "Order cancelled",
      recipientName: order.ServiceProvider.name || order.ServiceProvider.email,
      mainMessage: providerMessage,
      orderId: hashedOrderId,
      serviceTitle,
      actionUrl: absoluteFrontendUrl(orderPath),
      actionLabel: "View order",
    });

    const emails = [
      emailQueue.add("sendEmail", {
        to: order.User.email,
        subject: "Your Order Was Cancelled - Germany Assist",
        html: userEmailHtml,
      }),
    ];
    if (notifyProvider && order.ServiceProvider.email) {
      emails.push(
        emailQueue.add("sendEmail", {
          to: order.ServiceProvider.email,
          subject: "Order Cancelled - Germany Assist",
          html: providerEmailHtml,
        }),
      );
    }
    await Promise.all(emails);
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    errorLogger("Failed handling order cancelled:", error);
    throw error;
  }
  return { success: true };
}

export default handleOrderCanceled;
