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

// triggered only by worker to complete the order after the review window

async function handleOrderCompleted({ orderId }) {
  if (!orderId) {
    throw new Error("orderId is required");
  }
  const order = await db.Order.findOne({
    where: { id: orderId },
    include: [
      { model: db.User, attributes: ["id", "email"] },
      { model: db.ServiceProvider, attributes: ["id", "email", "name"] },
      { model: db.Service, attributes: ["id", "title"] },
    ],
  });

  if (!order || !order.User || !order.ServiceProvider || !order.Service) {
    throw new Error(`Order ${orderId} or its relations (User/ServiceProvider/Service) not found`);
  }

  const hashedOrderId = hashIdUtil.hashIdEncode(orderId);
  const hashedServiceId = hashIdUtil.hashIdEncode(order.Service.id);
  const reviewPath = `/service/${hashedServiceId}#reviews`;
  const reviewUrl = absoluteFrontendUrl(reviewPath);
  const notifyProvider = await isProviderNotificationEnabled(
    order.ServiceProvider.id,
    "orderUpdates",
  );

  const providerMessage = `Successfully completed order #${hashedOrderId} of service "${order.Service.title}". Your earnings are available in your provider balance after the review window.`;

  const userMessage = `Your order #${hashedOrderId} for service "${order.Service.title}" is complete. Leave a review and share your experience with other clients.`;
  const templateParams = {
    orderRef: hashedOrderId,
    serviceTitle: order.Service.title,
  };

  const transaction = await sequelize.transaction();

  const providerEmailHtml = orderStatusEmail({
    title: "Order Successfully completed",
    recipientName: order.ServiceProvider.name,
    mainMessage: providerMessage,
    orderId: hashedOrderId,
    serviceTitle: order.Service.title,
    paidBy: order.User.email,
  });

  const userEmailHtml = orderStatusEmail({
    title: "Order completed — leave a review",
    recipientName: order.User.email,
    mainMessage: userMessage,
    orderId: hashedOrderId,
    serviceTitle: order.Service.title,
    actionUrl: reviewUrl,
    actionLabel: "Leave a review",
  });

  try {
    const userNotification = await db.Notification.create(
      {
        message: userMessage,
        url: reviewPath,
        type: "info",
        category: "orders",
        tag: "review",
        title: `Leave a review for ${order.Service.title}`,
        userId: order.User.id,
        metadata: {
          serviceProviderId: order.ServiceProvider.id,
          serviceId: order.Service.id,
          orderId,
          reviewUrl: reviewPath,
          templateKey: "order.completed",
          templateParams,
          actions: [
            {
              id: "leaveReview",
              label: "Leave a review",
              url: reviewPath,
              tone: "primary",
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
            url: "",
            type: "info",
            category: "orders",
            title: "Order completed",
            serviceProviderId: order.ServiceProvider.id,
            metadata: {
              serviceProviderId: order.ServiceProvider.id,
              serviceId: order.Service.id,
              orderId,
              templateKey: "order.completed",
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

    // Queue emails
    const emails = [
      emailQueue.add("sendEmail", {
        to: order.User.email,
        subject:
          "Your Order Has Been Completed - Leave a Review - Germany Assist",
        html: userEmailHtml,
      }),
    ];
    if (notifyProvider && order.ServiceProvider.email) {
      emails.push(
        emailQueue.add("sendEmail", {
          to: order.ServiceProvider.email,
          subject: "Order Successfully Completed - Germany Assist",
          html: providerEmailHtml,
        }),
      );
    }
    await Promise.all(emails);
    } catch (externalError) {
    if (transaction && !transaction.finished) {
      await transaction.rollback();
    }
    errorLogger("Failed handling order completion:", externalError);
    throw externalError;
    }

  return { success: true };
}

export default handleOrderCompleted;
