import hashIdUtil from "../../utils/hashId.util.js";

export function toResponse(dispute) {
  const order = dispute.Order || null;
  const paymentIntentId = String(order?.stripePaymentIntentId || "");
  return {
    id: hashIdUtil.hashIdEncode(dispute.id),
    userId: hashIdUtil.hashIdEncode(dispute.userId),
    serviceProviderId: dispute.serviceProviderId,
    orderId: hashIdUtil.hashIdEncode(dispute.orderId),
    orderStatus: order?.status || null,
    refundable:
      Boolean(order) &&
      order.status !== "refunded" &&
      paymentIntentId.startsWith("pi_") &&
      !/^pi_(dev|test)_/.test(paymentIntentId),
    providerResponse: dispute.providerResponse,
    status: dispute.status,
    createdAt: dispute.createdAt,
    reason: dispute.reason,
    description: dispute.description,
    resolution: dispute.resolution,
    resolutionNote: dispute.resolutionNote,
    resolvedAt: dispute.resolvedAt,
    refundId: dispute.refundId || null,
    refundStatus: dispute.refundStatus || null,
  };
}
