import hashIdUtil from "../../utils/hashId.util.js";
import { serializeAttachments } from "../../utils/attachment.util.js";

export async function toResponse(dispute) {
  const order = dispute.Order || null;
  const paymentIntentId = String(order?.stripePaymentIntentId || "");
  return {
    id: hashIdUtil.hashIdEncode(dispute.id),
    userId: hashIdUtil.hashIdEncode(dispute.userId),
    serviceProviderId: dispute.serviceProviderId,
    orderId: hashIdUtil.hashIdEncode(dispute.orderId),
    orderStatus: order?.status || null,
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
    refundable:
      Boolean(order) &&
      order.status !== "refunded" &&
      paymentIntentId.startsWith("pi_") &&
      !/^pi_(dev|test)_/.test(paymentIntentId),
    providerResponse: dispute.providerResponse,
    providerResponseAttachments: await serializeAttachments(
      dispute.providerResponseAttachments,
    ),
    status: dispute.status,
    createdAt: dispute.createdAt,
    reason: dispute.reason,
    description: dispute.description,
    resolution: dispute.resolution,
    resolutionNote: dispute.resolutionNote,
    resolvedAt: dispute.resolvedAt,
    updatedAt: dispute.updatedAt,
    refundId: dispute.refundId || null,
    refundStatus: dispute.refundStatus || null,
  };
}
