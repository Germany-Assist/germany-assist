import { Op } from "sequelize";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import {
  FRONTEND_URL,
  ORDER_DEADLINE_REMINDER_HOURS,
} from "../../configs/serverConfig.js";
import hashIdUtil from "../../utils/hashId.util.js";
import socketNotificationServices from "../../sockets/services/notificationService.js";
import emailQueue from "../../jobs/queues/email.queue.js";
import { orderStatusEmail } from "../../services/email/templates/orderStatusEmail.js";
import { isProviderNotificationEnabled } from "../../utils/providerPreferences.util.js";
import { errorLogger, infoLogger } from "../../utils/loggers.js";

const HOUR_MS = 60 * 60 * 1000;

function absoluteFrontendUrl(path) {
  const base = String(FRONTEND_URL || "").trim().replace(/\/$/, "");
  if (!base) return path;
  const origin = /^https?:\/\//i.test(base) ? base : `https://${base}`;
  return `${origin}${path}`;
}

function formatDeadline(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value || "");
  return `${new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(date)} UTC`;
}

function toIsoDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const DEADLINE_INCLUDE = [
  { model: db.Service, attributes: ["id", "title"], required: false },
  {
    model: db.ServiceProvider,
    attributes: ["id", "name", "email"],
    required: false,
  },
];

/**
 * Create the provider notification (in the notifications centre + socket)
 * and queue the matching email for one approaching order deadline. Returns
 * { skipped: true } when the provider has turned order alerts off.
 */
export async function sendOrderDeadlineReminder(
  order,
  { kind = "completion", now = new Date() } = {},
) {
  if (!order) return { skipped: true };
  if (kind === "review") return sendReviewWindowReminder(order, { now });
  if (kind === "overdue") return sendOverdueReminder(order, { now });
  const isAcceptance = kind === "acceptance";
  const deadline = isAcceptance ? order.acceptanceDeadline : order.dueAt;
  if (!deadline) return { skipped: true };

  const providerId = order.serviceProviderId || order.ServiceProvider?.id;
  if (!providerId) return { skipped: true };
  const notifyProvider = await isProviderNotificationEnabled(
    providerId,
    "orderUpdates",
  );
  if (!notifyProvider) return { skipped: true };

  let provider = order.ServiceProvider;
  if (!provider) {
    provider = await db.ServiceProvider.findByPk(providerId, {
      attributes: ["id", "name", "email"],
    });
  }
  let service = order.Service;
  if (!service) {
    service = await db.Service.findByPk(order.serviceId, {
      attributes: ["id", "title"],
    });
  }

  const hashedOrderId = hashIdUtil.hashIdEncode(order.id);
  const hashedServiceId = hashIdUtil.hashIdEncode(
    order.serviceId || service?.id,
  );
  const serviceTitle = service?.title || "Service";
  const deadlineLabel = formatDeadline(deadline);
  const deadlineIso = new Date(deadline).toISOString();
  const orderUrl = `/dashboard/orders/${hashedOrderId}`;
  const title = isAcceptance
    ? "Order acceptance deadline approaching"
    : "Order deadline approaching";
  const message = isAcceptance
    ? `Order #${hashedOrderId} for "${serviceTitle}" must be accepted by ${deadlineLabel}. Accept or decline it before the deadline.`
    : `Order #${hashedOrderId} for "${serviceTitle}" is due by ${deadlineLabel}. Deliver it before the deadline to keep the order on track.`;

  const notification = await db.Notification.create({
    message,
    url: orderUrl,
    type: "warning",
    category: "orders",
    tag: "deadline",
    isUrgent: true,
    title,
    serviceProviderId: providerId,
    metadata: {
      serviceProviderId: providerId,
      serviceId: service?.id || order.serviceId,
      orderId: order.id,
      dueAt: order.dueAt || null,
      acceptanceDeadline: order.acceptanceDeadline || null,
      deadline: deadlineIso,
      deadlineKind: kind,
      templateKey: isAcceptance
        ? "order.acceptance.reminder"
        : "order.delivery.reminder",
      templateParams: {
        orderRef: hashedOrderId,
        serviceTitle,
        date: deadlineIso,
      },
      chips: [
        { label: `Order #${hashedOrderId}` },
        { label: serviceTitle },
      ],
      actions: [
        {
          id: "viewOrder",
          label: "Open order",
          url: orderUrl,
          tone: "primary",
        },
      ],
      details: [
        { label: "Service", value: serviceTitle },
        {
          label: isAcceptance ? "Accept before" : "Complete before",
          value: deadlineLabel,
        },
        { label: "Order", value: `#${hashedOrderId}` },
      ],
    },
  });

  try {
    socketNotificationServices.sendSocketNotificationToProvider(providerId, {
      id: hashIdUtil.hashIdEncode(notification.id),
      message,
    });
  } catch {
    // The notification row is already stored; a missing realtime socket must
    // not block the email or the reminder idempotency flag.
  }

  let emailed = false;
  if (provider?.email) {
    const html = orderStatusEmail({
      title,
      recipientName: provider.name || provider.email,
      mainMessage: message,
      orderId: hashedOrderId,
      serviceTitle,
      deadline: deadlineLabel,
      actionUrl: absoluteFrontendUrl(orderUrl),
      actionLabel: "Open order",
    });
    await emailQueue.add("sendEmail", {
      to: provider.email,
      subject: isAcceptance
        ? "Order acceptance deadline approaching - Germany Assist"
        : "Order deadline approaching - Germany Assist",
      html,
    });
    emailed = true;
  }

  infoLogger(
    `Approaching ${kind} deadline reminder sent for order ${order.id} (${hashedOrderId})`,
  );
  return { notification, emailed };
}

/**
 * Remind the client before the review window closes.
 */
export async function sendReviewWindowReminder(
  order,
  { now = new Date() } = {},
) {
  if (!order || !order.reviewEndsAt || !order.userId) {
    return { skipped: true };
  }
  const [user, service] = await Promise.all([
    db.User.findByPk(order.userId, { attributes: ["id", "email", "firstName"] }),
    order.Service
      ? Promise.resolve(order.Service)
      : db.Service.findByPk(order.serviceId, { attributes: ["id", "title"] }),
  ]);
  if (!user) return { skipped: true };
  const hashedOrderId = hashIdUtil.hashIdEncode(order.id);
  const serviceTitle = service?.title || "Service";
  const deadlineLabel = formatDeadline(order.reviewEndsAt);
  const reviewDateIso = toIsoDate(order.reviewEndsAt);
  const orderUrl = `/dashboard/orders/${hashedOrderId}`;
  const title = "Review window closing soon";
  const message = `Your review window for order #${hashedOrderId} for "${serviceTitle}" ends ${deadlineLabel}. Confirm delivery or open a dispute before then; if no dispute is raised, the payment is released after the review window.`;
  const notification = await db.Notification.create({
    message,
    url: orderUrl,
    type: "warning",
    category: "orders",
    tag: "review",
    isUrgent: true,
    title,
    userId: user.id,
    metadata: {
      serviceId: service?.id || order.serviceId,
      orderId: order.id,
      reviewEndsAt: order.reviewEndsAt,
      deadline: reviewDateIso,
      deadlineKind: "review",
      templateKey: "order.review.closing",
      templateParams: {
        orderRef: hashedOrderId,
        serviceTitle,
        date: reviewDateIso,
      },
      chips: [
        { label: `Order #${hashedOrderId}` },
        { label: serviceTitle },
      ],
      actions: [
        {
          id: "viewOrder",
          label: "Review order",
          url: orderUrl,
          tone: "primary",
        },
      ],
      details: [
        { label: "Service", value: serviceTitle },
        { label: "Review window ends", value: deadlineLabel },
      ],
    },
  });
  try {
    socketNotificationServices.sendSocketNotification(user.id, {
      id: hashIdUtil.hashIdEncode(notification.id),
      message,
    });
  } catch {
    // Notification row exists; do not block the email/flag update.
  }
  let emailed = false;
  if (user.email) {
    await emailQueue.add("sendEmail", {
      to: user.email,
      subject: "Your order review window closes soon - Germany Assist",
      html: orderStatusEmail({
        title,
        recipientName: user.firstName || user.email,
        mainMessage: message,
        orderId: hashedOrderId,
        serviceTitle,
        deadline: deadlineLabel,
        actionUrl: absoluteFrontendUrl(orderUrl),
        actionLabel: "Review order",
      }),
    });
    emailed = true;
  }
  infoLogger(
    `Review window reminder sent for order ${order.id} (${hashedOrderId})`,
  );
  return { notification, emailed };
}

/**
 * Escalate an active one-time order past its delivery deadline to both sides.
 */
export async function sendOverdueReminder(
  order,
  { now = new Date() } = {},
) {
  if (!order || !order.dueAt) return { skipped: true };
  const [user, service, provider] = await Promise.all([
    order.User ||
      db.User.findByPk(order.userId, {
        attributes: ["id", "email", "firstName"],
      }),
    order.Service ||
      db.Service.findByPk(order.serviceId, { attributes: ["id", "title"] }),
    order.ServiceProvider ||
      db.ServiceProvider.findByPk(order.serviceProviderId, {
        attributes: ["id", "name", "email"],
      }),
  ]);
  if (!user || !provider) return { skipped: true };
  const notifyProvider = await isProviderNotificationEnabled(
    provider.id,
    "orderUpdates",
  );
  const hashedOrderId = hashIdUtil.hashIdEncode(order.id);
  const serviceTitle = service?.title || "Service";
  const dueLabel = formatDeadline(order.dueAt);
  const orderUrl = `/dashboard/orders/${hashedOrderId}`;

  const clientMessage = `Order #${hashedOrderId} for "${serviceTitle}" was due ${dueLabel} and has not been delivered yet. You can message the provider, request cancellation, or open a dispute from the order page.`;
  const providerMessage = `Order #${hashedOrderId} for "${serviceTitle}" was due ${dueLabel} and is now overdue. Deliver as soon as possible, or cancel with a reason so the client is refunded.`;

  const transaction = await sequelize.transaction();
  let userNotification;
  let providerNotification = null;
  try {
    userNotification = await db.Notification.create(
      {
        message: clientMessage,
        url: orderUrl,
        type: "warning",
        category: "orders",
        tag: "overdue",
        isUrgent: true,
        title: "Order delivery overdue",
        userId: user.id,
        metadata: {
          serviceProviderId: provider.id,
          serviceId: service?.id || order.serviceId,
          orderId: order.id,
          dueAt: order.dueAt,
          templateKey: "order.deadline.overdue",
          templateParams: {
            orderRef: hashedOrderId,
            serviceTitle,
          },
          actions: [
            {
              id: "viewOrder",
              label: "View order",
              url: orderUrl,
              tone: "danger",
            },
          ],
        },
      },
      { transaction },
    );
    if (notifyProvider) {
      providerNotification = await db.Notification.create(
        {
          message: providerMessage,
          url: orderUrl,
          type: "warning",
          category: "orders",
          tag: "overdue",
          isUrgent: true,
          title: "Order delivery overdue",
          serviceProviderId: provider.id,
          metadata: {
            serviceProviderId: provider.id,
            serviceId: service?.id || order.serviceId,
            orderId: order.id,
            dueAt: order.dueAt,
            templateKey: "order.deadline.overdue",
            templateParams: {
              orderRef: hashedOrderId,
              serviceTitle,
            },
            actions: [
              {
                id: "viewOrder",
                label: "Open order",
                url: orderUrl,
                tone: "danger",
              },
            ],
          },
        },
        { transaction },
      );
    }
    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    throw error;
  }

  try {
    socketNotificationServices.sendSocketNotification(user.id, {
      id: hashIdUtil.hashIdEncode(userNotification.id),
      message: clientMessage,
    });
    if (providerNotification) {
      socketNotificationServices.sendSocketNotificationToProvider(provider.id, {
        id: hashIdUtil.hashIdEncode(providerNotification.id),
        message: providerMessage,
      });
    }
  } catch {
    // Ignore missing realtime socket; email and centre rows still exist.
  }

  const emails = [];
  if (user.email) {
    emails.push(
      emailQueue.add("sendEmail", {
        to: user.email,
        subject: "Order delivery is overdue - Germany Assist",
        html: orderStatusEmail({
          title: "Order delivery overdue",
          recipientName: user.firstName || user.email,
          mainMessage: clientMessage,
          orderId: hashedOrderId,
          serviceTitle,
          deadline: dueLabel,
          actionUrl: absoluteFrontendUrl(orderUrl),
          actionLabel: "View order",
        }),
      }),
    );
  }
  if (notifyProvider && provider.email) {
    emails.push(
      emailQueue.add("sendEmail", {
        to: provider.email,
        subject: "Order delivery is overdue - Germany Assist",
        html: orderStatusEmail({
          title: "Order delivery overdue",
          recipientName: provider.name || provider.email,
          mainMessage: providerMessage,
          orderId: hashedOrderId,
          serviceTitle,
          deadline: dueLabel,
          actionUrl: absoluteFrontendUrl(orderUrl),
          actionLabel: "Open order",
        }),
      }),
    );
  }
  await Promise.all(emails);
  infoLogger(`Overdue delivery reminder sent for order ${order.id}`);
  return { notification: userNotification, providerNotification };
}

/**
 * Cron entry point: finds active orders close to their delivery deadline and
 * pending orders close to their acceptance deadline, sends one notification +
 * email per deadline, and stamps the order so repeated runs never duplicate.
 */
export async function runOrderDeadlineReminders({
  now = new Date(),
  windowHours = ORDER_DEADLINE_REMINDER_HOURS,
  deliver = sendOrderDeadlineReminder,
} = {}) {
  const hours = Number.isFinite(Number(windowHours))
    ? Math.max(Number(windowHours), 0)
    : 24;
  const windowEnd = new Date(now.getTime() + hours * HOUR_MS);
  const summary = {
    remindersCompletion: 0,
    remindersAcceptance: 0,
    remindersReview: 0,
    remindersOverdue: 0,
    failures: 0,
  };

  const [completionOrders, acceptanceOrders, reviewOrders, overdueOrders] =
    await Promise.all([
      db.Order.findAll({
        where: {
          status: "active",
          deadlineReminderSentAt: null,
          dueAt: { [Op.gt]: now, [Op.lte]: windowEnd },
        },
        include: DEADLINE_INCLUDE,
      }),
      db.Order.findAll({
        where: {
          status: "pending_acceptance",
          acceptanceReminderSentAt: null,
          acceptanceDeadline: { [Op.gt]: now, [Op.lte]: windowEnd },
        },
        include: DEADLINE_INCLUDE,
      }),
      db.Order.findAll({
        where: {
          status: "pending_completion",
          reviewReminderSentAt: null,
          reviewEndsAt: { [Op.gt]: now, [Op.lte]: windowEnd },
        },
        include: DEADLINE_INCLUDE,
      }),
      db.Order.findAll({
        where: {
          status: "active",
          relatedType: "oneTime",
          overdueReminderSentAt: null,
          dueAt: { [Op.lt]: now },
        },
        include: DEADLINE_INCLUDE,
      }),
    ]);

  const processOrder = async (order, kind, flagField, counterKey) => {
    try {
      const result = await deliver(order, { kind, now });
      if (result === false || result?.skipped) return;
      await order.update({ [flagField]: now });
      summary[counterKey] += 1;
    } catch (error) {
      summary.failures += 1;
      errorLogger(
        `Failed to send ${kind} deadline reminder for order ${order.id}:`,
        error,
      );
    }
  };

  for (const order of completionOrders) {
    await processOrder(
      order,
      "completion",
      "deadlineReminderSentAt",
      "remindersCompletion",
    );
  }
  for (const order of acceptanceOrders) {
    await processOrder(
      order,
      "acceptance",
      "acceptanceReminderSentAt",
      "remindersAcceptance",
    );
  }
  for (const order of reviewOrders) {
    await processOrder(
      order,
      "review",
      "reviewReminderSentAt",
      "remindersReview",
    );
  }
  for (const order of overdueOrders) {
    await processOrder(
      order,
      "overdue",
      "overdueReminderSentAt",
      "remindersOverdue",
    );
  }

  return summary;
}

const orderDeadlineService = {
  runOrderDeadlineReminders,
  sendOrderDeadlineReminder,
  sendReviewWindowReminder,
  sendOverdueReminder,
};

export default orderDeadlineService;
