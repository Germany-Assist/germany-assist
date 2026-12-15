import { Op } from "sequelize";
import db from "../../database/index.js";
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
      chips: [
        { label: `Order #${hashedOrderId}` },
        { label: serviceTitle },
      ],
      channels: ["platform", "email"],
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
    failures: 0,
  };

  const [completionOrders, acceptanceOrders] = await Promise.all([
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

  return summary;
}

const orderDeadlineService = {
  runOrderDeadlineReminders,
  sendOrderDeadlineReminder,
};

export default orderDeadlineService;
