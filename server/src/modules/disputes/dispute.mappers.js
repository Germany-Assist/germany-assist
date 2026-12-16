import hashIdUtil from "../../utils/hashId.util.js";
import { serializeAttachments } from "../../utils/attachment.util.js";
import { orderAmountCents } from "../../utils/money.util.js";
import { DISPUTE_RESPONSE_DAYS } from "../../configs/serverConfig.js";
import refundService from "../../services/refund.service.js";
import { getProviderCancellationStats } from "./dispute.repository.js";

function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * 24 * 60 * 60 * 1000);
}

async function serializeHistory(history) {
  const list = Array.isArray(history) ? history : [];
  return Promise.all(
    list.map(async (event) => ({
      ...event,
      attachments: await serializeAttachments(event?.attachments),
    })),
  );
}

export async function toResponse(dispute, { role = null } = {}) {
  const order = dispute.Order || null;
  const provider = order?.ServiceProvider || null;
  const isAdmin = ["admin", "super_admin"].includes(String(role || ""));
  const [clientAttachments, providerResponseAttachments, clientResponseAttachments, history, refundState, cancellationStats] =
    await Promise.all([
      serializeAttachments(dispute.clientAttachments),
      serializeAttachments(dispute.providerResponseAttachments),
      serializeAttachments(dispute.clientResponseAttachments),
      serializeHistory(dispute.history),
      order ? refundService.getOrderRefundState(order) : Promise.resolve(null),
      provider
        ? getProviderCancellationStats(provider.id)
        : Promise.resolve({ cancelledByProvider: 0, totalOrders: 0 }),
    ]);

  const responseDeadline =
    dispute.responseDeadline ||
    (dispute.createdAt
      ? addDays(dispute.createdAt, DISPUTE_RESPONSE_DAYS)
      : null);
  const remainingTotalCents = refundState?.remainingTotalCents ?? 0;
  const refundable =
    Boolean(order) &&
    order.status !== "refunded" &&
    remainingTotalCents > 0;

  return {
    id: hashIdUtil.hashIdEncode(dispute.id),
    userId: hashIdUtil.hashIdEncode(dispute.userId),
    serviceProviderId: dispute.serviceProviderId,
    orderId: hashIdUtil.hashIdEncode(dispute.orderId),
    orderStatus: order?.status || null,
    orderType: order?.relatedType || null,
    orderAmount: order
      ? Number((orderAmountCents(order) / 100).toFixed(2))
      : null,
    currency: String(order?.currency || "eur").toLowerCase(),
    orderCreatedAt: order?.createdAt || null,
    orderDeliveredAt: order?.deliveredAt || null,
    orderReviewEndsAt: order?.reviewEndsAt || null,
    orderCancelledAt: order?.cancelledAt || null,
    orderCancelledBy: order?.cancelledBy || null,
    orderRefundMethod: order?.refundMethod || null,
    orderRefundedAt: order?.refundedAt || null,
    serviceTitle: order?.Service?.title || null,
    client: order?.User
      ? {
          id: hashIdUtil.hashIdEncode(order.User.id),
          name: [order.User.firstName, order.User.lastName]
            .filter(Boolean)
            .join(" "),
          email: order.User.email || null,
        }
      : null,
    provider: provider
      ? {
          id: provider.id,
          name: provider.name || null,
          email: isAdmin ? provider.email || null : null,
          isVerified: Boolean(provider.isVerified),
        }
      : null,
    providerCancelledOrders: cancellationStats.cancelledByProvider,
    providerTotalOrders: cancellationStats.totalOrders,
    payment: refundState
      ? {
          cardEuros: refundState.cardEuros,
          creditEuros: refundState.creditEuros,
          totalEuros: refundState.totalEuros,
          refundedCardEuros: refundState.cardRefundedCents / 100,
          refundedCreditEuros: refundState.creditRefundedCents / 100,
          remainingEuros: refundState.remainingTotalEuros,
        }
      : null,
    refundable,
    alreadyRefunded:
      Boolean(order) &&
      remainingTotalCents <= 0 &&
      Boolean(
        refundState &&
          (refundState.cardRefundedCents > 0 ||
            refundState.creditRefundedCents > 0),
      ),
    providerResponse: dispute.providerResponse,
    providerResponseAttachments,
    clientAttachments,
    clientResponse: dispute.clientResponse || null,
    clientResponseAttachments,
    history,
    status: dispute.status,
    createdAt: dispute.createdAt,
    reason: dispute.reason,
    description: dispute.description,
    resolution: dispute.resolution,
    resolutionNote: dispute.resolutionNote,
    resolutionAmount:
      dispute.resolutionAmount === null ||
      dispute.resolutionAmount === undefined
        ? null
        : Number(dispute.resolutionAmount),
    resolvedAt: dispute.resolvedAt,
    responseDeadline,
    reopenCount: Number(dispute.reopenCount || 0),
    updatedAt: dispute.updatedAt,
    refundId: dispute.refundId || null,
    refundStatus: dispute.refundStatus || null,
  };
}
