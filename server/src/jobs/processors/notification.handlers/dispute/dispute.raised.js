import db from "../../../../database/index.js";
import socketNotificationServices from "../../../../sockets/services/notificationService.js";
import { disputeEmail } from "../../../../services/email/templates/disputeTemplate.js";
import { AppError } from "../../../../utils/error.class.js";
import hashIdUtil from "../../../../utils/hashId.util.js";
import { errorLogger } from "../../../../utils/loggers.js";
import { sequelize } from "../../../../configs/database.js";
import emailQueue from "../../../../jobs/queues/email.queue.js";
import { isProviderNotificationEnabled } from "../../../../utils/providerPreferences.util.js";

const EMAIL_SUBJECT = "Dispute Raised - Germany Assist";

// only on creation
export default async function handleDisputeRaised({ disputeId }) {
  const transaction = await sequelize.transaction();

  try {
    // ✅ Fetch inside transaction
    const dispute = await db.Dispute.findOne({
      where: { id: disputeId },
      transaction,
      include: [
        { model: db.Order, attributes: ["id"] },
        { model: db.User, attributes: ["id", "email", "firstName", "lastName"] },
        {
          model: db.ServiceProvider,
          attributes: ["id", "email", "name"],
        },
      ],
    });

    if (!dispute) {
      throw new AppError(404, `Dispute ${disputeId} not found`, true);
    }

    // ✅ Safety checks
    if (!dispute.Order || !dispute.User || !dispute.ServiceProvider) {
      throw new AppError(500, "Dispute relations missing", true);
    }

    const hashedDisputeId = hashIdUtil.hashIdEncode(dispute.id);
    const hashedOrderId = hashIdUtil.hashIdEncode(dispute.Order.id);
    const notifyProvider = await isProviderNotificationEnabled(
      dispute.ServiceProvider.id,
      "disputeAlerts",
    );

    const message = `A new dispute ${hashedDisputeId} was raised for order "${hashedOrderId}".`;

    // ✅ Emails
    const userEmailHtml = disputeEmail({
      title: "Dispute Raised",
      recipientName:
        [dispute.User.firstName, dispute.User.lastName]
          .filter(Boolean)
          .join(" ") || dispute.User.email,
      message,
      orderId: hashedOrderId,
      disputeId: hashedDisputeId,
    });

    const providerEmailHtml = disputeEmail({
      title: "Dispute Raised",
      recipientName:
        dispute.ServiceProvider.name || dispute.ServiceProvider.email,
      message,
      orderId: hashedOrderId,
      disputeId: hashedDisputeId,
    });

    // ✅ DRY notification creator
    const createNotification = (data) =>
      db.Notification.create(data, { transaction });

    const baseNotification = {
      message,
      url: "/dashboard/disputes",
      type: "alert",
      category: "orders",
      title: "Dispute opened",
      isUrgent: true,
      metadata: {
        disputeId: dispute.id,
        orderId: dispute.Order.id,
        templateKey: "dispute.raised",
        templateParams: {
          orderRef: hashedOrderId,
          disputeRef: hashedDisputeId,
        },
        chips: [
          { label: `Dispute #${hashedDisputeId}` },
          { label: `Order #${hashedOrderId}` },
        ],
        actions: [
          {
            id: "viewDispute",
            label: "Resolution Center",
            url: "/dashboard/disputes",
            tone: "danger",
          },
          {
            id: "viewOrder",
            label: "View order",
            url: `/dashboard/orders/${hashedOrderId}`,
            tone: "secondary",
          },
        ],
        details: [
          {
            label: "Trigger",
            value: "A client filed a formal dispute about this order.",
          },
          {
            label: "Deadline to respond",
            value: dispute.responseDeadline
              ? `Respond in the Resolution Center by ${new Date(
                  dispute.responseDeadline,
                ).toLocaleString("en-GB", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "UTC",
                })} UTC.`
              : "Respond in the Resolution Center as soon as possible.",
          },
        ],
      },
    };

    const [providerNotification, adminNotification, userNotification] =
      await Promise.all([
        notifyProvider
          ? createNotification({
              ...baseNotification,
              serviceProviderId: dispute.ServiceProvider.id,
            })
          : Promise.resolve(null),
        createNotification({
          ...baseNotification,
          isAdmin: true,
        }),
        createNotification({
          ...baseNotification,
          userId: dispute.User.id,
        }),
      ]);

    // ✅ Commit before side effects
    await transaction.commit();

    // ✅ Socket notifications
    if (providerNotification) {
      socketNotificationServices.sendSocketNotificationToProvider(
        dispute.ServiceProvider.id,
        {
          id: hashIdUtil.hashIdEncode(providerNotification.id),
          message,
        },
      );
    }

    socketNotificationServices.sendSocketNotificationAdmin({
      id: hashIdUtil.hashIdEncode(adminNotification.id),
      message,
    });

    socketNotificationServices.sendSocketNotification(dispute.User.id, {
      id: hashIdUtil.hashIdEncode(userNotification.id),
      message,
    });

    // ✅ Queue emails (async, non-blocking)
    const emails = [
      emailQueue.add("sendEmail", {
        to: dispute.User.email,
        subject: EMAIL_SUBJECT,
        html: userEmailHtml,
      }),
    ];
    if (notifyProvider && dispute.ServiceProvider.email) {
      emails.push(
        emailQueue.add("sendEmail", {
          to: dispute.ServiceProvider.email,
          subject: EMAIL_SUBJECT,
          html: providerEmailHtml,
        }),
      );
    }
    await Promise.all(emails);

    return { success: true };
  } catch (error) {
    try {
      if (transaction && !transaction.finished) {
        await transaction.rollback();
      }
    } catch (rollbackError) {
      errorLogger("Rollback failed:", rollbackError);
    }

    errorLogger("Failed handling dispute raised:", error);
    throw error;
  }
}
