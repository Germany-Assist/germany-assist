import db from "../../../../database/index.js";
import socketNotificationServices from "../../../../sockets/services/notificationService.js";
import { sequelize } from "../../../../configs/database.js";
import { AppError } from "../../../../utils/error.class.js";
import hashIdUtil from "../../../../utils/hashId.util.js";
import { successfulPaymentEmail } from "../../../../services/email/templates/successfulPayment.js";
import emailQueue from "../../../../jobs/queues/email.queue.js";
import { errorLogger } from "../../../../utils/loggers.js";
import { isProviderNotificationEnabled } from "../../../../utils/providerPreferences.util.js";

// triggered on successful payment
async function handleOrderActive(data) {
  const {
    orderId,
    serviceId,
    userId,
    serviceProviderId,
    relatedType,
    relatedId,
    amount,
  } = data;
  const notifyProvider = await isProviderNotificationEnabled(
    serviceProviderId,
    "orderUpdates",
  );

  // 1 Fetch data outside transaction
  const [user, service] = await Promise.all([
    db.User.findByPk(userId, { attributes: ["id", "email"] }),
    db.Service.findByPk(serviceId, {
      include: [{ model: db.ServiceProvider }],
    }),
  ]);

  if (!user || !service || !service.ServiceProvider) {
    throw new AppError(
      `User, Service or ServiceProvider not found: userId=${userId}, serviceId=${serviceId}`,
    );
  }

  const relatedHashId = hashIdUtil.hashIdEncode(relatedId);
  const orderRef = orderId ? hashIdUtil.hashIdEncode(orderId) : relatedHashId;
  const templateParams = { orderRef, serviceTitle: service.title };

  const providerMessage = `Successful payment from user ${user.email} for ${relatedType} ${relatedHashId} of service ${service.title}`;

  const userMessage = `Your payment was successful for ${relatedType} ${relatedHashId} of service ${service.title}`;

  const transaction = await sequelize.transaction();

  try {
    const userNotification = await db.Notification.create(
      {
        message: userMessage,
        url: "",
        type: "info",
        category: "orders",
        title: "Payment confirmed",
        userId: userId,
        metadata: {
          ...(orderId ? { orderId } : {}),
          serviceProviderId,
          serviceId: service.id,
          relatedId,
          templateKey: "order.paymentConfirmed",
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
            title: "Payment confirmed",
            serviceProviderId: serviceProviderId,
            metadata: {
              ...(orderId ? { orderId } : {}),
              serviceProviderId,
              serviceId: service.id,
              relatedId,
              templateKey: "order.paymentConfirmed",
              templateParams,
            },
          },
          { transaction },
        )
      : null;

    await transaction.commit();

    // socket
    socketNotificationServices.sendSocketNotification(userId, {
      id: hashIdUtil.hashIdEncode(userNotification.id),
      message: userMessage,
    });

    if (providerNotification) {
      socketNotificationServices.sendSocketNotificationToProvider(
        serviceProviderId,
        {
          id: hashIdUtil.hashIdEncode(providerNotification.id),
          message: providerMessage,
        },
      );
    }

    // email template
    const html = successfulPaymentEmail({
      providerName: service.ServiceProvider.name,
      userEmail: user.email,
      relatedType,
      relatedHashId,
      serviceTitle: service.title,
      amount: amount / 100,
    });

    // Queue emails in parallel
    const emails = [
      emailQueue.add("sendEmail", {
        to: user.email,
        subject: "Successful Purchase from Germany-Assist",
        html,
      }),
    ];
    if (notifyProvider && service.ServiceProvider?.email) {
      emails.push(
        emailQueue.add("sendEmail", {
          to: service.ServiceProvider.email,
          subject: "Successful Purchase from Germany-Assist",
          html,
        }),
      );
    }
    await Promise.all(emails);
  } catch (externalError) {
    if (transaction && !transaction.finished) {
      await transaction.rollback();
    }
    errorLogger("Failed handling order active:", externalError);
    throw externalError;
  }

  return { success: true };
}

export default handleOrderActive;
