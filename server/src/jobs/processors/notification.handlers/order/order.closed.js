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

// triggered when the provider closes onetime order
// triggered when the job closes the timeline order

async function handleOrderClosed({ orderId }) {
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
  const orderPath = `/dashboard/orders/${hashedOrderId}`;
  const reviewEndsLabel = order.reviewEndsAt
    ? new Date(order.reviewEndsAt).toLocaleString("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "UTC",
      }) + " UTC"
    : null;
  const notifyProvider = await isProviderNotificationEnabled(
    order.ServiceProvider.id,
    "orderUpdates",
  );

  const providerMessage = `Successfully closed order #${hashedOrderId} of service "${order.Service.title}". Your payout is released after the review window passes without a dispute.`;

  const userMessage = `The service provider ${order.ServiceProvider.name} closed your order #${hashedOrderId} for service "${order.Service.title}".${
    reviewEndsLabel
      ? ` Review the delivery and confirm it, or open a dispute before ${reviewEndsLabel}.`
      : " Please confirm delivery or open a dispute if needed."
  } If you take no action, the payment is released automatically after the review window.`;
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
    title: "Your Order Has Been Closed",
    recipientName: order.User.email,
    mainMessage: userMessage,
    orderId: hashedOrderId,
    serviceTitle: order.Service.title,
    deadline: reviewEndsLabel,
    actionUrl: absoluteFrontendUrl(orderPath),
    actionLabel: "Review order",
  });

  try {
    const userNotification = await db.Notification.create(
      {
        message: userMessage,
        url: orderPath,
        type: "info",
        category: "orders",
        title: "Order closed",
        userId: order.User.id,
        metadata: {
          serviceProviderId: order.ServiceProvider.id,
          serviceId: order.Service.id,
          orderId,
          templateKey: "order.closed",
          templateParams,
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
            title: "Order closed",
            serviceProviderId: order.ServiceProvider.id,
            metadata: {
              serviceProviderId: order.ServiceProvider.id,
              serviceId: order.Service.id,
              orderId,
              templateKey: "order.closed",
              templateParams,
            },
          },
          { transaction },
        )
      : null;

    await transaction.commit();

    // Socket Notifications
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
        subject: "Your Order Has Been Closed - Germany Assist",
        html: userEmailHtml,
      }),
    ];
    if (notifyProvider && order.ServiceProvider.email) {
      emails.push(
        emailQueue.add("sendEmail", {
          to: order.ServiceProvider.email,
          subject: "Order Successfully Closed - Germany Assist",
          html: providerEmailHtml,
        }),
      );
    }
    await Promise.all(emails);
    } catch (externalError) {
    if (transaction && !transaction.finished) {
      await transaction.rollback();
    }
    errorLogger("Failed handling order closed:", externalError);
    throw externalError;
    }

  return { success: true };
}

export default handleOrderClosed;
