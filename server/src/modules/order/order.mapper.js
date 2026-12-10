import hashIdUtil from "../../utils/hashId.util.js";
import { orderAmountCents } from "../../utils/money.util.js";
import { summarizeSessions } from "../../utils/session.util.js";

export function sanitizeOrders(orders) {
  return orders.map((order) => {
    if (order.Payout) {
      return {
        type: "payout",
        orderId: hashIdUtil.hashIdEncode(order.id),
        payoutId: hashIdUtil.hashIdEncode(order.Payout.id),
        serviceId: hashIdUtil.hashIdEncode(order.serviceId),
        serviceType: order.relatedType,
        relatedId: hashIdUtil.hashIdEncode(order.relatedId),
        buyerId: hashIdUtil.hashIdEncode(order.userId),
        amount: parseFloat(order.Payout.amount / 100),
        amountToPay: order.Payout.amountToPay
          ? parseFloat(order.Payout.amountToPay / 100)
          : null,
        status: order.Payout.status,
        currency: String(order.Payout.currency || "eur").toLowerCase(),
        createdAt: order.Payout.createdAt,
        updatedAt: order.Payout.updatedAt,
        client: order.User
          ? {
              id: hashIdUtil.hashIdEncode(order.User.id),
              name: [order.User.firstName, order.User.lastName]
                .filter(Boolean)
                .join(" "),
              email: order.User.email,
            }
          : null,
        dispute: null,
      };
    } else {
      return {
        type: "order",
        orderId: hashIdUtil.hashIdEncode(order.id),
        serviceId: hashIdUtil.hashIdEncode(order.serviceId),
        serviceType: order.relatedType,
        relatedId: hashIdUtil.hashIdEncode(order.relatedId),
        buyerId: hashIdUtil.hashIdEncode(order.userId),
        amount: Math.round(orderAmountCents(order)) / 100,
        serviceTitle: order.Service.title,
        status: order.status,
        currency: String(order.currency || "eur").toLowerCase(),
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        acceptanceDeadline: order.acceptanceDeadline || null,
        acceptedAt: order.acceptedAt || null,
        dueAt: order.dueAt || null,
        deliveredAt: order.deliveredAt || null,
        reviewEndsAt: order.reviewEndsAt || null,
        cancellationRequestedAt: order.cancellationRequestedAt || null,
        cancellationRequestedBy: order.cancellationRequestedBy || null,
        client: order.User
          ? {
              id: hashIdUtil.hashIdEncode(order.User.id),
              name: [order.User.firstName, order.User.lastName]
                .filter(Boolean)
                .join(" "),
              email: order.User.email,
            }
          : null,
        dispute: order.Dispute
          ? {
              id: hashIdUtil.hashIdEncode(order.Dispute.id),
              openedBy: order.Dispute.openedBy,
              reason: order.Dispute.reason,
              status: order.Dispute.status,
              resolution: order.Dispute.resolution || null,
              createdAt: order.Dispute.createdAt,
              updatedAt: order.Dispute.updatedAt,
            }
          : null,
      };
    }
  });
}

function serializeRelated(order, related) {
  if (!related) return null;
  const plain = related.toJSON ? related.toJSON() : related;
  if (order.relatedType === "timeline") {
    return {
      type: "timeline",
      id: hashIdUtil.hashIdEncode(plain.id),
      label: plain.label,
      price: Number(plain.price),
      startDate: plain.startDate,
      endDate: plain.endDate,
      deadlineDate: plain.deadlineDate,
      maxParticipants: plain.maxParticipants,
    };
  }
  return {
    type: "oneTime",
    id: hashIdUtil.hashIdEncode(plain.id),
    label: plain.label,
    price: Number(plain.price),
    deliveryTime: plain.deliveryTime,
    isOffer: plain.isOffer,
  };
}

export function sanitizeOrderDetail(order, { perspective = "client", related = null } = {}) {
  const plain = order.toJSON ? order.toJSON() : order;
  const service = plain.Service || null;
  const provider = plain.ServiceProvider || null;
  const user = plain.User || null;
  const dispute = plain.Dispute || null;
  const schedule = summarizeSessions(service?.sessions);

  const detail = {
    type: "order",
    id: hashIdUtil.hashIdEncode(plain.id),
    orderId: hashIdUtil.hashIdEncode(plain.id),
    serviceId: hashIdUtil.hashIdEncode(plain.serviceId),
    serviceTitle: service?.title || null,
    serviceType: plain.relatedType,
    relatedType: plain.relatedType,
    relatedId: hashIdUtil.hashIdEncode(plain.relatedId),
    related: serializeRelated(plain, related),
    timeline: plain.relatedType === "timeline" ? serializeRelated(plain, related) : null,
    variant: plain.relatedType === "oneTime" ? serializeRelated(plain, related) : null,
    sessions: schedule.sessions,
    sessionCount: schedule.sessionCount,
    totalHours: schedule.totalHours,
    meetingLink: service?.meetingLink || null,
    amount: Number((orderAmountCents(plain) / 100).toFixed(2)),
    currency: String(plain.currency || "eur").toLowerCase(),
    status: plain.status,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
    acceptanceDeadline: plain.acceptanceDeadline || null,
    acceptedAt: plain.acceptedAt || null,
    declinedAt: plain.declinedAt || null,
    declineReason: plain.declineReason || null,
    dueAt: plain.dueAt || null,
    deliveredAt: plain.deliveredAt || null,
    reviewEndsAt: plain.reviewEndsAt || null,
    cancellationRequestedAt: plain.cancellationRequestedAt || null,
    cancellationRequestedBy: plain.cancellationRequestedBy || null,
    cancellationReason: plain.cancellationReason || null,
    provider: provider
      ? {
          id: provider.id,
          name: provider.name,
          image: provider.image || null,
        }
      : null,
    dispute: dispute
      ? {
          id: hashIdUtil.hashIdEncode(dispute.id),
          openedBy: dispute.userId,
          reason: dispute.reason,
          description: dispute.description || null,
          status: dispute.status,
          resolution: dispute.resolution || null,
          createdAt: dispute.createdAt,
          updatedAt: dispute.updatedAt,
        }
      : null,
  };

  if (perspective === "provider" && user) {
    detail.client = {
      id: hashIdUtil.hashIdEncode(user.id),
      name: [user.firstName, user.lastName].filter(Boolean).join(" "),
      email: user.email,
    };
  } else {
    detail.client = null;
  }

  return detail;
}

const ordersMapper = { sanitizeOrders, sanitizeOrderDetail };
export default ordersMapper;
