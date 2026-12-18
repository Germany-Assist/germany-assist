import {
  generateDownloadUrl,
  stableDisplayImageUrl,
} from "../../configs/s3Configs.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { summarizeSessions } from "../../utils/session.util.js";

/* ----------------------------- helpers ----------------------------- */

const encodeId = (id) => hashIdUtil.hashIdEncode(id);

const reviewAuthorName = (user) => {
  const name = [user?.firstName, user?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return name || "Deleted user";
};

const orderAssets = (assets = [], mediaOrder = []) => {
  if (!Array.isArray(assets)) return [];
  const order = Array.isArray(mediaOrder) ? mediaOrder : [];
  const rank = new Map(order.map((name, index) => [String(name), index]));
  return [...assets].sort((a, b) => {
    const aRank = rank.has(String(a.name)) ? rank.get(String(a.name)) : Infinity;
    const bRank = rank.has(String(b.name)) ? rank.get(String(b.name)) : Infinity;
    if (aRank === bRank) return Number(a.id || 0) - Number(b.id || 0);
    return aRank - bRank;
  });
};

const isImageAsset = (asset) =>
  !asset?.thumb &&
  !String(asset?.key || "")
    .toLowerCase()
    .includes("video") &&
  (asset?.mediaType === "image" ||
    (!asset?.mediaType &&
      /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(asset?.url || "")));

const highlightedImage = (assets = []) =>
  assets.find((asset) => isImageAsset(asset)) || assets[0] || null;

const resolveImageUrl = async (url) => {
  if (!url) return undefined;
  // Display pictures under the public image prefixes get the stable /media
  // URL; presigned S3 URLs expire after ~10 minutes and broke every cached
  // catalogue image. External seeded URLs pass through unchanged.
  const stable = stableDisplayImageUrl(url);
  if (stable) return stable;
  // Assets seeded with external URLs (or public files) are already usable.
  if (/^(https?:\/\/|\/)/i.test(url)) return url;
  return await generateDownloadUrl(url);
};

const timelinesFormatter = (timelines) => {
  if (!timelines || timelines.length < 1) return undefined;
  let minPrice = Infinity;
  let maxPrice = -Infinity;
  const formatted = timelines.map(
    ({
      id,
      serviceId,
      label,
      price,
      startDate,
      endDate,
      limit,
      deadlineDate,
      maxParticipants,
      sessions,
    }) => {
      const numericPrice = parseFloat(price);
      if (numericPrice < minPrice) minPrice = numericPrice;
      if (numericPrice > maxPrice) maxPrice = numericPrice;
      return {
        id: encodeId(id),
        serviceId: encodeId(serviceId),
        label,
        price: numericPrice,
        startDate,
        endDate,
        deadlineDate,
        maxParticipants,
        limit,
        sessions,
      };
    },
  );
  return {
    timelines: formatted,
    minPrice,
    maxPrice,
  };
};

const variantsFormatter = (variants) => {
  if (!variants || variants.length < 1) return undefined;
  let minPrice = Infinity;
  let maxPrice = -Infinity;
  const formatted = variants.map(({ id, label, price, deliveryTime }) => {
    const numericPrice = parseFloat(price);
    if (numericPrice < minPrice) minPrice = numericPrice;
    if (numericPrice > maxPrice) maxPrice = numericPrice;
    return {
      id: encodeId(id),
      label,
      price: numericPrice,
      deliveryTime,
    };
  });
  return {
    variants: formatted,
    minPrice,
    maxPrice,
  };
};
/* ------------------------ services list ------------------------ */

const attributeValue = (record, key) =>
  record && typeof record.get === "function"
    ? record.get(key)
    : record?.[key];

export const sanitizeServices = async (services = []) => {
  return await Promise.all(
    services.map(async (service) => {
      const orderedAssets = orderAssets(service.assets, service.mediaOrder);
      const highlighted = highlightedImage(orderedAssets);
      const schedule = summarizeSessions(service.sessions);
      const provider = service.ServiceProvider || {};
      const providerId = attributeValue(provider, "id");
      return {
        id: encodeId(service.id),
        title: service.title,
        description: service.description,
        type: service.type,
        views: service.views,
        rating: service.rating,
        totalReviews: service.totalReviews,
        isPaused: service.isPaused,
        rejectionReason: service.rejectionReason,
        deliveryMode: service.deliveryMode || "online",
        category: hashIdUtil.hashIdEncode(service.Subcategory.Category.id),
        categoryTitle: service.Subcategory.Category.title,
        categoryLabel: service.Subcategory.Category.label,
        subCategory: hashIdUtil.hashIdEncode(service.Subcategory.id),
        createdAt: service.createdAt,
        serviceProvider: attributeValue(provider, "name") ?? null,
        serviceProviderId:
          providerId !== undefined && providerId !== null
            ? encodeId(providerId)
            : null,
        serviceProviderVerified:
          attributeValue(provider, "isVerified") === true,
        serviceProviderType: attributeValue(provider, "type") || null,
        image: await resolveImageUrl(highlighted?.url),
        mediaOrder: Array.isArray(service.mediaOrder) ? service.mediaOrder : [],
        meetingLink: service.meetingLink || null,
        sessionCount: schedule.sessionCount,
        totalHours: schedule.totalHours,
        timelines: timelinesFormatter(service.timelines),
        variants: variantsFormatter(service.variants),
        status: service.status,
        purchaseCount: Number(service.purchaseCount || 0),
        activeStudents: Number(
          attributeValue(service, "activeStudents") || 0,
        ),
        priceLocked: Boolean(
          service.priceLocked || Number(service.purchaseCount || 0) > 0,
        ),
      };
    }),
  );
};

/* ---------------------- service profile ---------------------- */

export const sanitizeServiceProfile = async (service) => {
  if (!service) return null;
  const orderedAssets = orderAssets(service.assets, service.mediaOrder);
  const assets = await Promise.all(
    orderedAssets.map(
      async ({ mediaType, key, confirmed, name, thumb, url }, index) => ({
        mediaType,
        key,
        confirmed,
        name,
        thumb,
        isHighlighted: index === 0,
        url: await resolveImageUrl(url),
      }),
    ),
  );

  const timelines =
    service.type === "timeline"
      ? (service.timelines?.map(
          ({
            id,
            serviceId,
            label,
            price,
            startDate,
            endDate,
            isArchived,
            deadlineDate,
            maxParticipants,
            sessions,
          }) => ({
            id: encodeId(id),
            serviceId: encodeId(serviceId),
            label,
            price: parseFloat(price),
            startDate,
            endDate,
            isArchived,
            deadlineDate,
            maxParticipants,
            sessions: Array.isArray(sessions) ? sessions : [],
            ...(service.enrollmentCounts && {
              participantCount: Number(service.enrollmentCounts?.[id] || 0),
            }),
          }),
        ) ?? [])
      : undefined;

  const schedule = summarizeSessions(service.sessions);

  const variants =
    service.type === "oneTime"
      ? (service.variants?.map(
          ({ id, serviceId, label, price, deliveryTime }) => ({
            id: encodeId(id),
            serviceId: encodeId(serviceId),
            label,
            deliveryTime,
            price: parseFloat(price),
            ...(service.enrollmentCounts && {
              participantCount: Number(service.enrollmentCounts?.[id] || 0),
            }),
          }),
        ) ?? [])
      : undefined;

  return {
    /* -------- core -------- */
    id: encodeId(service.id),
    title: service.title,
    description: service.description,
    type: service.type,
    status: service.status,
    views: service.views,
    rating: service.rating,
    totalReviews: service.totalReviews,
    isPaused: service.isPaused,
    rejectionReason: service.rejectionReason,
    deliveryMode: service.deliveryMode || "online",
    requirements: service.requirements,
    mediaOrder: Array.isArray(service.mediaOrder) ? service.mediaOrder : [],
    sessions: schedule.sessions || [],
    meetingLink: service.meetingLink || null,
    sessionCount: schedule.sessionCount,
    totalHours: schedule.totalHours,
    purchaseCount: Number(service.purchaseCount || 0),
    activeStudents: Number(attributeValue(service, "activeStudents") || 0),
    ...(attributeValue(service, "completedCount") !== undefined && {
      completedCount: Number(attributeValue(service, "completedCount") || 0),
    }),
    ...(attributeValue(service, "revenue") !== undefined && {
      revenue: Number(attributeValue(service, "revenue") || 0),
    }),
    priceLocked: Boolean(
      service.priceLocked || Number(service.purchaseCount || 0) > 0,
    ),
    /* -------- relations -------- */
    category: {
      id: encodeId(service.Subcategory.Category.id),
      title: service.Subcategory.Category.title,
      label: service.Subcategory.Category.label,
    },
    subCategory: {
      id: encodeId(service.Subcategory.id),
      title: service.Subcategory.title,
      label: service.Subcategory.label,
    },
    serviceProvider: {
      id: service.ServiceProvider.id,
      name: service.ServiceProvider.name,
      isVerified: service.ServiceProvider.isVerified,
      type: service.ServiceProvider.type || null,
      ...(service.ServiceProvider.email
        ? { email: service.ServiceProvider.email }
        : {}),
      ...(service.ServiceProvider.phoneNumber
        ? { phoneNumber: service.ServiceProvider.phoneNumber }
        : {}),
      badges: Array.isArray(service.ServiceProvider.badges)
        ? service.ServiceProvider.badges
        : [],
    },

    /* -------- options -------- */
    ...(timelines && { timelines }),
    ...(variants && { variants }),

    /* -------- reviews -------- */
    reviews:
      service.Reviews?.map((r) => {
        const author = r.user || null;
        return {
          body: r.body,
          rating: r.rating,
          user: {
            id: author?.id ? encodeId(author.id) : null,
            name: reviewAuthorName(author),
          },
        };
      }) ?? [],

    /* -------- assets -------- */
    assets,
  };
};

/* ---------------------------- export ---------------------------- */

export default {
  sanitizeServices,
  sanitizeServiceProfile,
};
