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

async function handleCancellationRequested({ orderId }) {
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
  const notifyProvider = await isProviderNotificationEnabled(
    order.ServiceProvider.id,
    "orderUpdates",
  );
  if (!notifyProvider) return { success: true, skipped: true };

  const hashedOrderId = hashIdUtil.hashIdEncode(order.id);
  const orderPath = `/dashboard/orders/${hashedOrderId}`;
  const serviceTitle = order.Service.title;
  const reason = order.cancellationReason || "No reason provided";
  const templateParams = { orderRef: hashedOrderId, serviceTitle };
  const message = `${order.User.email} asked to cancel order #${hashedOrderId} for "${serviceTitle}". Reason: ${reason}. Open the order to agree to the cancellation and refund, or keep working and reply to the client.`;

  const transaction = await sequelize.transaction();
  try {
    const notification = await db.Notification.create(
      {
        message,
        url: orderPath,
        type: "warning",
        category: "orders",
        title: "Cancellation requested",
        isUrgent: true,
        serviceProviderId: order.ServiceProvider.id,
        metadata: {
          serviceProviderId: order.ServiceProvider.id,
          serviceId: order.Service.id,
          orderId,
          templateKey: "order.cancellationRequested",
          templateParams,
          actions: [
            {
              id: "viewOrder",
              label: "Review request",
              url: orderPath,
              tone: "danger",
            },
          ],
        },
      },
      { transaction },
    );
    await transaction.commit();

    socketNotificationServices.sendSocketNotificationToProvider(
      order.ServiceProvider.id,
      { id: hashIdUtil.hashIdEncode(notification.id), message },
    );

    if (order.ServiceProvider.email) {
      const emailHtml = orderStatusEmail({
        title: "Cancellation requested",
        recipientName:
          order.ServiceProvider.name || order.ServiceProvider.email,
        mainMessage: message,
        orderId: hashedOrderId,
        serviceTitle,
        actionUrl: absoluteFrontendUrl(orderPath),
        actionLabel: "Review request",
      });
      await emailQueue.add("sendEmail", {
        to: order.ServiceProvider.email,
        subject: "Cancellation Requested - Germany Assist",
        html: emailHtml,
      });
    }
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    errorLogger("Failed handling cancellation request:", error);
    throw error;
  }
  return { success: true };
}

export default handleCancellationRequested;
