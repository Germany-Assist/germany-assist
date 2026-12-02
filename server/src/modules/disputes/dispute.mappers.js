import hashIdUtil from "../../utils/hashId.util.js";

export function toResponse(dispute) {
  return {
    id: hashIdUtil.hashIdEncode(dispute.id),
    userId: hashIdUtil.hashIdEncode(dispute.userId),
    serviceProviderId: dispute.serviceProviderId,
    orderId: hashIdUtil.hashIdEncode(dispute.orderId),
    orderStatus: dispute.Order?.status || null,
    providerResponse: dispute.providerResponse,
    status: dispute.status,
    createdAt: dispute.createdAt,
    reason: dispute.reason,
    description: dispute.description,
    resolution: dispute.resolution,
    resolutionNote: dispute.resolutionNote,
    resolvedAt: dispute.resolvedAt,
  };
}
