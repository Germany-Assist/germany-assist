import db from "../../../../database/index.js";
import socketNotificationServices from "../../../../sockets/services/notificationService.js";
import { sequelize } from "../../../../configs/database.js";
import hashIdUtil from "../../../../utils/hashId.util.js";
import { errorLogger } from "../../../../utils/loggers.js";
import serviceStatusEmail from "../../../../services/email/templates/serviceStatusEmail.js";
import emailQueue from "../../../queues/email.queue.js";

// Called only after the service is passed
async function handleServicePaused({ serviceId }) {
  if (!serviceId) {
    throw new Error("serviceId is required");
  }
  const service = await db.Service.findOne({
    where: { id: serviceId },
    include: [
      { model: db.ServiceProvider, attributes: ["id", "email", "name"] },
    ],
  });
  if (!service || !service.ServiceProvider) {
    throw new Error(`Service ${serviceId} or its ServiceProvider not found`);
  }
  const hashedServiceId = hashIdUtil.hashIdEncode(serviceId);
  const providerMessage = `Successfully Paused service "${service.title}" with id ${hashedServiceId}. The service won’t be live, but you can Resume it anytime.`;
  const providerEmailHtml = serviceStatusEmail({
    title: "Service Successfully Paused",
    recipientName: service.ServiceProvider.name,
    mainMessage: providerMessage,
    serviceId: hashedServiceId,
    serviceTitle: service.title,
    status: "Paused",
  });
  const templateParams = {
    serviceTitle: service.title,
    serviceId: hashedServiceId,
  };
  const transaction = await sequelize.transaction();
  try {
    // Create notifications in parallel
    const providerNotification = await db.Notification.create(
      {
        message: providerMessage,
        url: "",
        type: "info",
        category: "orders",
        title: "Service paused",
        serviceProviderId: service.ServiceProvider.id,
        metadata: {
          serviceProviderId: service.ServiceProvider.id,
          serviceId: hashedServiceId,
          templateKey: "service.paused",
          templateParams,
        },
      },
      { transaction },
    );
    // Commit DB changes first
    await transaction.commit();

    // Fire-and-forget socket notifications
    socketNotificationServices.sendSocketNotificationToProvider(
      service.ServiceProvider.id,
      {
        id: hashIdUtil.hashIdEncode(providerNotification.id),
        message: providerMessage,
      },
    );

    // Queue email
    await emailQueue.add("sendEmail", {
      to: service.ServiceProvider.email,
      subject: "Service Paused - Germany Assist",
      html: providerEmailHtml,
    });

    return { success: true };
  } catch (error) {
    if (transaction && !transaction.finished) {
      await transaction.rollback();
    }
    errorLogger("Failed handling service pause:", error);
    throw error;
  }
}

export default handleServicePaused;
