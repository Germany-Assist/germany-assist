import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";

const MAX_DISPUTE_HISTORY = 25;

function toUtcDayKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function fullName(user) {
  if (!user) return null;
  const name = [user.firstName, user.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return name || null;
}

function mapDisputeRow(dispute) {
  const order = dispute.Order || null;
  const service = order?.Service || null;
  const client = order?.User || null;
  const rawServiceId = service?.id ?? order?.serviceId ?? null;
  return {
    id: hashIdUtil.hashIdEncode(dispute.id),
    orderId: hashIdUtil.hashIdEncode(dispute.orderId),
    serviceId:
      rawServiceId !== null && rawServiceId !== undefined
        ? hashIdUtil.hashIdEncode(rawServiceId)
        : null,
    serviceTitle: service?.title || null,
    clientName: fullName(client),
    reason: dispute.reason,
    description: dispute.description || null,
    status: dispute.status,
    resolution: dispute.resolution || null,
    resolutionNote: dispute.resolutionNote || null,
    createdAt: dispute.createdAt,
    resolvedAt: dispute.resolvedAt || null,
  };
}

/**
 * Admin-only review and dispute context for a single service listing.
 * Every count is derived from live Review / Dispute / Service rows rather than
 * denormalized counters, so soft-deleted rows stay excluded.
 */
export async function getServiceReviewInsights(serviceId) {
  const numericServiceId = Number(serviceId);
  if (!Number.isInteger(numericServiceId) || numericServiceId <= 0) {
    throw new AppError(404, "Service not found", true, "Service not found");
  }

  const service = await db.Service.findOne({
    where: { id: numericServiceId },
    attributes: ["id", "serviceProviderId"],
  });
  if (!service) {
    throw new AppError(404, "Service not found", true, "Service not found");
  }

  const providerId = service.serviceProviderId;

  const [
    serviceReviews,
    providerServices,
    providerReviews,
    disputeHistory,
    totalDisputes,
  ] = await Promise.all([
    db.Review.findAll({
      where: { serviceId: numericServiceId },
      attributes: ["id", "rating", "createdAt"],
      order: [
        ["createdAt", "ASC"],
        ["id", "ASC"],
      ],
    }),
    db.Service.findAll({
      where: { serviceProviderId: providerId },
      attributes: ["id", "status", "subcategoryId"],
      include: [
        {
          model: db.Subcategory,
          attributes: ["id", "categoryId"],
          include: [
            {
              model: db.Category,
              attributes: ["id", "title", "label"],
            },
          ],
        },
      ],
    }),
    db.Review.findAll({
      attributes: ["id", "serviceId"],
      include: [
        {
          model: db.Service,
          attributes: [],
          where: { serviceProviderId: providerId },
          required: true,
        },
      ],
    }),
    db.Dispute.findAll({
      where: { serviceProviderId: providerId },
      attributes: [
        "id",
        "orderId",
        "serviceProviderId",
        "reason",
        "description",
        "status",
        "resolution",
        "resolutionNote",
        "createdAt",
        "resolvedAt",
      ],
      include: [
        {
          model: db.Order,
          attributes: ["id", "serviceId"],
          required: false,
          include: [
            {
              model: db.Service,
              attributes: ["id", "title"],
              required: false,
            },
            {
              model: db.User,
              attributes: ["id", "firstName", "lastName"],
              required: false,
            },
          ],
        },
      ],
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
      limit: MAX_DISPUTE_HISTORY,
    }),
    db.Dispute.count({ where: { serviceProviderId: providerId } }),
  ]);

  const dailyCounts = new Map();
  let ratingSum = 0;
  for (const review of serviceReviews) {
    ratingSum += Number(review.rating) || 0;
    const day = toUtcDayKey(review.createdAt);
    if (!day) continue;
    dailyCounts.set(day, (dailyCounts.get(day) || 0) + 1);
  }
  const timeline = [...dailyCounts.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, count]) => ({ date, count }));
  const serviceTotalReviews = serviceReviews.length;
  const serviceAverageRating = serviceTotalReviews
    ? Number((ratingSum / serviceTotalReviews).toFixed(2))
    : null;

  const serviceCategoryId = new Map();
  const categoryMap = new Map();
  for (const providerService of providerServices) {
    const category = providerService.Subcategory?.Category;
    if (!category) continue;
    const categoryKey = Number(category.id);
    serviceCategoryId.set(Number(providerService.id), categoryKey);
    if (!categoryMap.has(categoryKey)) {
      categoryMap.set(categoryKey, {
        categoryId: hashIdUtil.hashIdEncode(category.id),
        categoryTitle: category.title,
        categoryLabel: category.label,
        reviewCount: 0,
      });
    }
  }
  for (const review of providerReviews) {
    const categoryKey = serviceCategoryId.get(Number(review.serviceId));
    if (categoryKey === undefined) continue;
    const entry = categoryMap.get(categoryKey);
    if (entry) entry.reviewCount += 1;
  }
  const categories = [...categoryMap.values()].sort(
    (left, right) =>
      right.reviewCount - left.reviewCount ||
      String(left.categoryLabel || "").localeCompare(
        String(right.categoryLabel || ""),
      ),
  );

  const totalApprovedServices = providerServices.filter(
    (providerService) => providerService.status === "approved",
  ).length;

  return {
    service: {
      id: hashIdUtil.hashIdEncode(service.id),
      totalReviews: serviceTotalReviews,
      averageRating: serviceAverageRating,
      timeline,
    },
    provider: {
      id: providerId,
      totalReviews: providerReviews.length,
      totalApprovedServices,
      totalDisputes: Number(totalDisputes) || 0,
      categories,
      disputes: disputeHistory.map(mapDisputeRow),
    },
  };
}

export default { getServiceReviewInsights };
