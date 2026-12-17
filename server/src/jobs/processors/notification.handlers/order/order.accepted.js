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

async function handleOrderAccepted({ orderId }) {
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
  const hashedOrderId = hashIdUtil.hashIdEncode(order.id);
  const orderPath = `/dashboard/orders/${hashedOrderId}`;
  const serviceTitle = order.Service.title;
  const dueDate =
    order.dueAt && !Number.isNaN(new Date(order.dueAt).getTime())
      ? new Date(order.dueAt).toISOString()
      : null;
  const templateParams = {
    orderRef: hashedOrderId,
    serviceTitle,
    ...(dueDate ? { dueDate } : {}),
  };
  const dueCopy = order.dueAt
    ? ` The completion deadline is ${new Date(order.dueAt).toLocaleString(
        "en-GB",
        { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" },
      )} UTC.`
    : "";
  const userMessage = `${order.ServiceProvider.name} accepted order #${hashedOrderId} for "${serviceTitle}".${dueCopy} You can message the provider from the order page.`;
  const providerMessage = `You accepted order #${hashedOrderId} for "${serviceTitle}".${dueCopy}`;
  const notifyProvider = await isProviderNotificationEnabled(
    order.ServiceProvider.id,
    "orderUpdates",
  );

  const transaction = await sequelize.transaction();
  try {
    const userNotification = await db.Notification.create(
      {
        message: userMessage,
        url: orderPath,
        type: "info",
        category: "orders",
        title: "Order accepted",
        userId: order.User.id,
        metadata: {
          serviceProviderId: order.ServiceProvider.id,
          serviceId: order.Service.id,
          orderId,
          templateKey: "order.accepted",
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
            category: "orders",
            title: "Order accepted",
            serviceProviderId: order.ServiceProvider.id,
            metadata: {
              serviceProviderId: order.ServiceProvider.id,
              serviceId: order.Service.id,
              orderId,
              templateKey: "order.accepted",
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
      title: "Your order was accepted",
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
        subject: "Your Order Was Accepted - Germany Assist",
        html: userEmailHtml,
      }),
    ];
    if (notifyProvider && order.ServiceProvider.email) {
      const providerEmailHtml = orderStatusEmail({
        title: "Order accepted",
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
          subject: "Order Accepted - Germany Assist",
          html: providerEmailHtml,
        }),
      );
    }
    await Promise.all(emails);
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    errorLogger("Failed handling order accepted:", error);
    throw error;
  }
  return { success: true };
}

export default handleOrderAccepted;
