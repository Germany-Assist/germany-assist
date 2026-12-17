import db from "../../../../database/index.js";
import { sequelize } from "../../../../configs/database.js";
import socketNotificationServices from "../../../../sockets/services/notificationService.js";
import hashIdUtil from "../../../../utils/hashId.util.js";
import { errorLogger } from "../../../../utils/loggers.js";
import verificationStatusEmail from "../../../../services/email/templates/verificationStatusEmail.js";
import emailQueue from "../../../../jobs/queues/email.queue.js";
import { isProviderNotificationEnabled } from "../../../../utils/providerPreferences.util.js";

const NOTIFIABLE_STATUSES = new Set(["approved", "rejected", "adminRequest"]);

const STATUS_COPY = {
  approved: {
    title: "Verification approved",
    message: (type) => `Your ${type} verification has been approved.`,
    type: "info",
  },
  rejected: {
    title: "Verification declined",
    message: (type) => `Your ${type} verification was declined.`,
    type: "warning",
  },
  adminRequest: {
    title: "More information needed",
    message: (type) =>
      `We need more information for your ${type} verification before we can approve it.`,
    type: "warning",
  },
};

const TYPE_LABELS = {
  identity: "identity",
  category: "category",
  badge: "badge",
};

const VERIFICATION_URL = "/dashboard/verification";

const emailRecipients = (...candidates) => {
  const seen = new Set();
  return candidates
    .map((email) => String(email || "").trim())
    .filter((email) => {
      if (!email) return false;
      const key = email.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

// The client and provider inboxes use different recipient columns (userId vs
// serviceProviderId), so the handler writes to whichever column belongs to the
// submitter and to the provider when the request came from a provider account.
async function handleVerificationStatusUpdated({ requestId }) {
  if (!requestId) {
    throw new Error("requestId is required");
  }

  const request = await db.VerificationRequest.findByPk(requestId, {
    include: [
      { model: db.User, attributes: ["id", "firstName", "lastName", "email"] },
      {
        model: db.ServiceProvider,
        attributes: ["id", "name", "email"],
        required: false,
      },
    ],
  });

  if (!request) {
    throw new Error(`Verification request ${requestId} not found`);
  }
  if (!NOTIFIABLE_STATUSES.has(request.status)) {
    return { success: true, skipped: true };
  }

  const copy = STATUS_COPY[request.status];
  const typeLabel = TYPE_LABELS[request.type] || request.type || "identity";
  const note = String(request.adminNote || "").trim();
  const user = request.User;
  const provider = request.ServiceProvider;
  const notifyProvider = provider?.id
    ? await isProviderNotificationEnabled(
        provider.id,
        "verificationReminders",
      )
    : false;

  const recipientName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    provider?.name ||
    "there";

  const message = note
    ? `${copy.message(typeLabel)} Reviewer note: ${note}`
    : copy.message(typeLabel);

  const notificationPayload = {
    title: copy.title,
    message,
    type: copy.type,
    category: "verification",
    tag: "verification",
    url: VERIFICATION_URL,
    metadata: {
      verificationRequestId: request.id,
      verificationType: request.type,
      verificationStatus: request.status,
      templateKey: "verification.updated",
      templateParams: {
        status:
          request.status === "approved"
            ? "approved"
            : request.status === "rejected"
              ? "declined"
              : "more_info",
        ...(note ? { note } : {}),
      },
    },
  };

  let userNotification = null;
  let providerNotification = null;
  const transaction = await sequelize.transaction();

  try {
    if (user?.id && !(provider?.id && !notifyProvider)) {
      userNotification = await db.Notification.create(
        { ...notificationPayload, userId: user.id },
        { transaction },
      );
    }

    if (provider?.id && notifyProvider) {
      providerNotification = await db.Notification.create(
        { ...notificationPayload, serviceProviderId: provider.id },
        { transaction },
      );
    }

    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }

  // Fire-and-forget socket pushes.
  try {
    if (userNotification) {
      socketNotificationServices.sendSocketNotification(user.id, {
        id: hashIdUtil.hashIdEncode(userNotification.id),
        title: copy.title,
        message,
      });
    }
    if (providerNotification) {
      socketNotificationServices.sendSocketNotificationToProvider(
        provider.id,
        {
          id: hashIdUtil.hashIdEncode(providerNotification.id),
          title: copy.title,
          message,
        },
      );
    }
  } catch (error) {
    errorLogger("Failed sending verification socket notification", error);
  }

  const recipients = provider?.id
    ? notifyProvider
      ? emailRecipients(user?.email, provider?.email)
      : []
    : emailRecipients(user?.email);
  if (recipients.length) {
    const html = verificationStatusEmail({
      status: request.status,
      recipientName,
      typeLabel,
      note,
    });
    await emailQueue.add("sendEmail", {
      to: recipients,
      subject: `${copy.title} - Germany Assist`,
      html,
    });
  }

  return { success: true };
}

export default handleVerificationStatusUpdated;
