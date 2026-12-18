import hashIdUtil from "../../utils/hashId.util.js";
import { orderAmountCents } from "../../utils/money.util.js";
import { summarizeSessions } from "../../utils/session.util.js";
import { stableDisplayImageUrl } from "../../configs/s3Configs.js";

function serializeClient(user) {
  if (!user) return null;
  return {
    id: hashIdUtil.hashIdEncode(user.id),
    name: [user.firstName, user.lastName].filter(Boolean).join(" "),
    email: user.email,
  };
}

function serializePayout(payout) {
  if (!payout) return null;
  const plain = payout.toJSON ? payout.toJSON() : payout;
  return {
    id: hashIdUtil.hashIdEncode(plain.id),
    status: plain.status,
    amount: Number((Number(plain.amount) || 0) / 100),
    amountToPay:
      plain.amountToPay === null || plain.amountToPay === undefined
        ? null
        : Number((Number(plain.amountToPay) || 0) / 100),
    currency: String(plain.currency || "eur").toLowerCase(),
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
}

/**
 * One feed row shape for every order, whether or not escrow has already
 * produced a payout. Payout rows used to be re-typed as `payout`, which hid the
 * service title and replaced the order status with the payout status, so a
 * completed purchase looked like an untitled pending payout in the dashboard.
 * The payout is now additional data on the order, not a replacement for it.
 */
export function sanitizeOrders(orders) {
  return orders.map((order) => {
    const payout = serializePayout(order.Payout);
    return {
      type: "order",
      orderId: hashIdUtil.hashIdEncode(order.id),
      serviceId: hashIdUtil.hashIdEncode(order.serviceId),
      serviceType: order.relatedType,
      relatedId: hashIdUtil.hashIdEncode(order.relatedId),
      buyerId: hashIdUtil.hashIdEncode(order.userId),
      amount: Math.round(orderAmountCents(order)) / 100,
      // A service can be soft-deleted after it was purchased. The order must
      // stay visible with its own status instead of failing the whole feed.
      serviceTitle: order.Service?.title || null,
      relatedLabel:
        (typeof order.get === "function"
          ? order.get("relatedLabel")
          : order.relatedLabel) || null,
      provider: order.ServiceProvider
        ? {
            id:
              order.ServiceProvider.id === null ||
              order.ServiceProvider.id === undefined
                ? null
                : hashIdUtil.hashIdEncode(order.ServiceProvider.id),
            name: order.ServiceProvider.name || null,
            image: stableDisplayImageUrl(order.ServiceProvider.image),
            isVerified: Boolean(order.ServiceProvider.isVerified),
          }
        : null,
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
      cancellationReason: order.cancellationReason || null,
      declineReason: order.declineReason || null,
      cancelledAt: order.cancelledAt || null,
      cancelledBy: order.cancelledBy || null,
      refundMethod: order.refundMethod || null,
      refundedAt: order.refundedAt || null,
      client: serializeClient(order.User),
      // Backward-compatible flat payout fields plus the nested record.
      payoutId: payout?.id || null,
      payoutStatus: payout?.status || null,
      amountToPay: payout?.amountToPay ?? null,
      payout,
      dispute: order.Dispute
        ? {
            id: hashIdUtil.hashIdEncode(order.Dispute.id),
            openedBy: order.Dispute.openedBy,
            reason: order.Dispute.reason,
            status: order.Dispute.status,
            resolution: order.Dispute.resolution || null,
            resolvedAt: order.Dispute.resolvedAt || null,
            createdAt: order.Dispute.createdAt,
            updatedAt: order.Dispute.updatedAt,
          }
        : null,
    };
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
      sessions: Array.isArray(plain.sessions) ? plain.sessions : [],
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
  const schedule = summarizeSessions(
    plain.relatedType === "timeline"
      ? related?.sessions || []
      : service?.sessions,
  );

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
    cancelledAt: plain.cancelledAt || null,
    cancelledBy: plain.cancelledBy || null,
    refundMethod: plain.refundMethod || null,
    refundedAt: plain.refundedAt || null,
    provider: provider
      ? {
          id: provider.id,
          name: provider.name,
          image: stableDisplayImageUrl(provider.image),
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
          resolutionNote: dispute.resolutionNote || null,
          resolutionAmount:
            dispute.resolutionAmount === null ||
            dispute.resolutionAmount === undefined
              ? null
              : Number(dispute.resolutionAmount),
          responseDeadline: dispute.responseDeadline || null,
          reopenCount: Number(dispute.reopenCount || 0),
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
