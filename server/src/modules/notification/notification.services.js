import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import notificationRepository from "./notification.repository.js";

const isProviderRole = (userType) =>
  userType === "service_provider_root" || userType === "service_provider_rep";

const isAdminRole = (userType) =>
  userType === "admin" || userType === "super_admin";

const safeLink = (value) => {
  if (typeof value !== "string") return null;
  const link = value.trim();
  if (!link) return null;
  if (link.startsWith("/") && !link.startsWith("//")) return link;
  if (/^https?:\/\//i.test(link)) return link;
  return null;
};

// Notifications store a mix of raw ids and already-hashed ids depending on the
// handler that created them. Normalising here lets old and new rows behave the
// same when the provider or client clicks them.
const publicId = (value) => {
  if (value === undefined || value === null || value === "") return null;
  const stringValue = String(value);
  if (/^\d+$/.test(stringValue)) {
    return hashIdUtil.hashIdEncode(Number(stringValue));
  }
  return stringValue;
};

// Seeded and legacy notifications often link to the old flat app paths
// (`/orders`, `/verification`). The portal now lives under `/dashboard`.
const LEGACY_DASHBOARD_TABS = new Set([
  "orders",
  "messages",
  "notifications",
  "disputes",
  "finance",
  "profile",
  "settings",
  "verification",
  "services",
  "events",
  "clients",
  "favorite",
  "guide",
]);

const normalizeLink = (link, userType) => {
  if (!link || !link.startsWith("/")) return link;
  if (link.startsWith("/dashboard/") || link === "/dashboard") return link;
  const match = link.match(/^\/([^/?#]+)([^?#]*)(.*)$/);
  if (!match) return link;
  const [, first, rest, suffix] = match;
  if (!LEGACY_DASHBOARD_TABS.has(first)) return link;

  if (first === "verification" && userType === "client") {
    return `/dashboard/profile${suffix}`;
  }
  if (first === "verification" && isAdminRole(userType)) {
    return `/dashboard/service-providers/verification${suffix}`;
  }
  return `/dashboard/${first}${rest}${suffix}`;
};

const linkTypeFor = (link) => {
  if (!link) return null;
  if (link.includes("/orders")) return "order";
  if (link.includes("/disputes")) return "dispute";
  if (link.includes("/messages")) return "message";
  if (link.includes("/finance")) return "finance";
  if (link.includes("/verification")) return "verification";
  if (link.includes("/service")) return "service";
  return null;
};

const buildNotificationTarget = (notification, userType) => {
  const direct = normalizeLink(safeLink(notification.url), userType);
  if (direct) return { link: direct, linkType: linkTypeFor(direct) };

  const metadata = notification.metadata || {};

  const orderId = publicId(metadata.orderId);
  if (orderId) {
    if (isAdminRole(userType)) return { link: "/dashboard/orders", linkType: "order" };
    return { link: `/dashboard/orders/${orderId}`, linkType: "order" };
  }

  const serviceId = publicId(metadata.serviceId);
  if (serviceId) {
    if (isProviderRole(userType)) {
      return { link: `/dashboard/services/${serviceId}/edit`, linkType: "service" };
    }
    if (isAdminRole(userType)) {
      return { link: `/admin/service/${serviceId}`, linkType: "service" };
    }
    return { link: `/service/${serviceId}`, linkType: "service" };
  }

  if (metadata.disputeId) {
    return { link: "/dashboard/disputes", linkType: "dispute" };
  }

  return { link: null, linkType: null };
};

export const getAll = async (id, userType, query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Number(query.limit) || 10, 100);
  const offset = (page - 1) * limit;
  const filters = {};
  if (
    (userType === "admin" || userType === "super_admin") &&
    query.isAdmin !== undefined
  )
    filters.isAdmin = query.isAdmin === "true";

  if (userType === "client") filters.userId = id;
  if (
    userType === "service_provider_root" ||
    userType === "service_provider_rep"
  )
    filters.serviceProviderId = id;

  if (query.isRead !== "all") {
    filters.isRead = query.isRead === "true";
    if (query.isRead === "false" || query.isRead === undefined)
      filters.isRead = false;
  }
  const [rows, count] = await notificationRepository.getAll(
    limit,
    offset,
    filters,
  );
  const meta = {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
  };
  const sanitizedNotifications = rows.map((notification) => {
    const target = buildNotificationTarget(notification, userType);
    return {
      id: hashIdUtil.hashIdEncode(notification.id),
      message: notification.message,
      isRead: notification.isRead,
      type: notification.type,
      url: notification.url,
      metadata: notification.metadata,
      link: target.link,
      linkType: target.linkType,
      createdAt: notification.createdAt,
    };
  });
  return { notifications: sanitizedNotifications, meta };
};

const buildRecipientFilters = (recipientId, userType) => {
  const filters = {};

  if (userType === "client") {
    filters.userId = recipientId;
  }

  if (
    userType === "service_provider_root" ||
    userType === "service_provider_rep"
  ) {
    filters.serviceProviderId = recipientId;
  }

  return filters;
};

export const updateRead = async ({
  recipientId,
  userType,
  notificationIds,
  all = false,
  markAs = "read",
}) => {
  const filters = buildRecipientFilters(recipientId, userType);
  const isRead = markAs === "read" ? true : false;
  if (all) {
    return await notificationRepository.updateRead(filters, isRead);
  }
  if (!notificationIds || notificationIds.length === 0) {
    throw new AppError(400, "notificationIds are required", true);
  }

  const decodedNotificationIds = notificationIds.map((id) =>
    hashIdUtil.hashIdDecode(id),
  );

  filters.id = decodedNotificationIds;
  console.log(isRead);
  const result = await notificationRepository.updateRead(filters, isRead);

  if (!result[0]) {
    throw new AppError(
      404,
      "Notification not found",
      true,
      "Notification not found",
    );
  }

  return result;
};

const notificationServices = { getAll, updateRead };
export default notificationServices;
