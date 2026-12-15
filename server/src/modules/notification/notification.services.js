import { Op } from "sequelize";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import {
  NOTIFICATION_CATEGORIES,
  inferNotificationFields,
} from "../../utils/notification.util.js";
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

const ACTION_TONES = new Set(["primary", "secondary", "danger", "warn"]);

const normalizeChips = (metadata) => {
  const raw = Array.isArray(metadata.chips) ? metadata.chips : [];
  const chips = raw
    .map((chip) => {
      if (typeof chip === "string" && chip.trim()) return { label: chip.trim() };
      if (chip && typeof chip === "object" && chip.label) {
        return {
          label: String(chip.label),
          tone: typeof chip.tone === "string" ? chip.tone : null,
        };
      }
      return null;
    })
    .filter(Boolean)
    .slice(0, 6);

  if (!chips.length && metadata.serviceTitle) {
    chips.push({ label: String(metadata.serviceTitle) });
  }
  return chips;
};

const normalizeChannels = (metadata) => {
  if (!Array.isArray(metadata.channels)) return [];
  return metadata.channels
    .filter((channel) => typeof channel === "string" && channel.trim())
    .map((channel) => channel.trim().toLowerCase())
    .slice(0, 4);
};

const normalizeActions = (metadata) => {
  if (!Array.isArray(metadata.actions)) return [];
  return metadata.actions
    .map((action) => {
      if (!action || typeof action !== "object") return null;
      const link = safeLink(action.url) || safeLink(action.link);
      if (!link) return null;
      return {
        id: typeof action.id === "string" ? action.id : null,
        label: action.label ? String(action.label) : null,
        link,
        tone: ACTION_TONES.has(action.tone) ? action.tone : "secondary",
        external: /^https?:\/\//i.test(link),
      };
    })
    .filter(Boolean)
    .slice(0, 3);
};

const normalizeDetails = (metadata) => {
  const raw = metadata.details;
  if (Array.isArray(raw)) {
    return raw
      .map((detail) => {
        if (!detail || typeof detail !== "object") return null;
        if (!detail.label && !detail.value) return null;
        return {
          id: typeof detail.id === "string" ? detail.id : null,
          label: detail.label ? String(detail.label) : null,
          value: detail.value === undefined || detail.value === null
            ? null
            : String(detail.value),
        };
      })
      .filter(Boolean)
      .slice(0, 8);
  }
  if (raw && typeof raw === "object") {
    return Object.entries(raw)
      .filter(([, value]) => value !== undefined && value !== null)
      .slice(0, 8)
      .map(([label, value]) => ({
        id: label,
        label,
        value: String(value),
      }));
  }
  return [];
};

const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const parseCategories = (value) => {
  if (typeof value !== "string" || !value.trim()) return null;
  const categories = value
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item === "urgent" || NOTIFICATION_CATEGORIES.includes(item));
  return categories.length ? [...new Set(categories)] : null;
};

export const getAll = async (id, userType, query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Number(query.limit) || 10, 100);
  const offset = (page - 1) * limit;

  const recipientFilters = {};
  if (userType === "client") recipientFilters.userId = id;
  else if (isProviderRole(userType)) recipientFilters.serviceProviderId = id;
  else if (isAdminRole(userType)) recipientFilters.isAdmin = true;
  else {
    throw new AppError(
      403,
      "Notifications are not available for this role",
      true,
      "Forbidden",
    );
  }

  const filters = { ...recipientFilters };

  if (query.isRead !== "all") {
    if (query.isRead === "read" || query.isRead === "true") {
      filters.isRead = true;
    } else {
      filters.isRead = false;
    }
  }

  const categories = parseCategories(query.category);
  if (categories) {
    const wantsUrgent = categories.includes("urgent");
    const normal = categories.filter((item) => item !== "urgent");
    if (wantsUrgent && normal.length) {
      filters[Op.or] = [{ isUrgent: true }, { category: { [Op.in]: normal } }];
    } else if (wantsUrgent) {
      filters.isUrgent = true;
    } else {
      filters.category = { [Op.in]: normal };
    }
  }

  const from = parseDate(query.from);
  const to = parseDate(query.to);
  if (from || to) {
    filters.createdAt = {};
    if (from) filters.createdAt[Op.gte] = from;
    if (to) filters.createdAt[Op.lt] = to;
  }

  const [[rows, count], counts] = await Promise.all([
    notificationRepository.getAll(limit, offset, filters),
    notificationRepository.getCounts(recipientFilters),
  ]);

  const meta = {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    unread: counts.unread,
    categories: counts.categories,
  };

  const sanitizedNotifications = rows.map((notification) => {
    const target = buildNotificationTarget(notification, userType);
    const metadata =
      notification.metadata && typeof notification.metadata === "object"
        ? notification.metadata
        : {};
    const inferred = inferNotificationFields(notification);
    return {
      id: hashIdUtil.hashIdEncode(notification.id),
      title: notification.title || null,
      message: notification.message,
      isRead: notification.isRead,
      type: notification.type,
      category: inferred.category,
      tag: inferred.tag,
      isUrgent: Boolean(inferred.isUrgent),
      url: notification.url,
      metadata,
      link: target.link,
      linkType: target.linkType,
      chips: normalizeChips(metadata),
      actions: normalizeActions(metadata),
      details: normalizeDetails(metadata),
      channels: normalizeChannels(metadata),
      createdAt: notification.createdAt,
    };
  });
  return { notifications: sanitizedNotifications, meta };
};

const buildRecipientFilters = (recipientId, userType) => {
  const filters = {};

  if (userType === "client") {
    filters.userId = recipientId;
  } else if (isProviderRole(userType)) {
    filters.serviceProviderId = recipientId;
  } else if (isAdminRole(userType)) {
    // Admin notifications live in a shared inbox; never touch user/provider rows.
    filters.isAdmin = true;
  } else {
    throw new AppError(
      403,
      "Notifications are not available for this role",
      true,
      "Forbidden",
    );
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
