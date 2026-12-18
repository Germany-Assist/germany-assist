import { Op } from "sequelize";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import {
  ANALYTICS_NOTIFICATION_TAGS,
  inferNotificationFields,
  normalizeTemplateKey,
  normalizeTemplateParams,
  parseNotificationCategoryQuery,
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
// (`/orders`, `/verification`). The portal now lives under `/dashboard`, and
// each role has a different route tree: normalize every link to a destination
// the receiving role can actually open (ADR D7.3).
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

const CLIENT_DASHBOARD_TABS = new Set([
  "orders",
  "notifications",
  "events",
  "favorite",
  "profile",
  "disputes",
  "finance",
  "verification",
  "messages",
  "report",
]);

const ADMIN_DASHBOARD_TABS = new Set([
  "users",
  "services",
  "orders",
  "events",
  "calls",
  "finance",
  "withdrawals",
  "disputes",
  "service-providers",
  "profile",
  "notifications",
  "support-reports",
  "changelog",
  "report",
  "account-deletions",
]);

const SUPER_ADMIN_DASHBOARD_TABS = new Set([
  "analytics",
  "documentation",
  "account-deletions",
]);

const PROVIDER_DASHBOARD_TABS = new Set([
  "getting-started",
  "messages",
  "notifications",
  "orders",
  "event-library",
  "services",
  "disputes",
  "events",
  "team",
  "clients",
  "finance",
  "profile",
  "verification",
  "settings",
  "guide",
  "report",
]);

const splitPathSuffix = (link) => {
  const index = link.search(/[?#]/);
  if (index === -1) return [link, ""];
  return [link.slice(0, index), link.slice(index)];
};

const normalizeDashboardLink = (link, userType) => {
  const [path, suffix] = splitPathSuffix(link);
  if (path === "/dashboard" || path === "/dashboard/") {
    return `/dashboard${suffix}`;
  }
  const match = path.match(/^\/dashboard\/([^/]+)(\/.*)?$/);
  if (!match) return link;
  const [, tab, rest = ""] = match;

  if (isAdminRole(userType)) {
    if (tab === "settings") return `/dashboard/profile${suffix}`;
    if (tab === "orders") return `/dashboard/orders${suffix}`;
    // Nested admin sections (e.g. /dashboard/admin/trust-safety, ADR 0013)
    // are valid admin destinations; keep them as-is.
    if (tab === "admin") return link;
    if (tab === "verification") {
      return `/dashboard/service-providers/verification${suffix}`;
    }
    if (tab === "services") {
      const idMatch = rest.match(/^\/([^/]+)/);
      if (idMatch) return `/admin/service/${idMatch[1]}${suffix}`;
      return `/dashboard/services${suffix}`;
    }
    const allowedTabs =
      userType === "super_admin"
        ? new Set([...ADMIN_DASHBOARD_TABS, ...SUPER_ADMIN_DASHBOARD_TABS])
        : ADMIN_DASHBOARD_TABS;
    if (!allowedTabs.has(tab)) return `/dashboard${suffix}`;
    return link;
  }

  if (userType === "client") {
    if (tab === "settings") return `/dashboard/profile${suffix}`;
    if (tab === "services") {
      const idMatch = rest.match(/^\/([^/]+)/);
      if (idMatch) return `/service/${idMatch[1]}${suffix}`;
      return `/services${suffix}`;
    }
    if (!CLIENT_DASHBOARD_TABS.has(tab)) {
      return `/dashboard/profile${suffix}`;
    }
    return link;
  }

  if (isProviderRole(userType)) {
    if (!PROVIDER_DASHBOARD_TABS.has(tab)) {
      return `/dashboard/profile${suffix}`;
    }
    return link;
  }

  return link;
};

const normalizeLegacyLink = (link, userType) => {
  const match = link.match(/^\/([^/?#]+)([^?#]*)(.*)$/);
  if (!match) return link;
  const [, first, rest, suffix] = match;
  if (!LEGACY_DASHBOARD_TABS.has(first)) return link;

  if (userType === "client") {
    if (
      first === "settings" ||
      first === "verification" ||
      first === "guide" ||
      first === "clients"
    ) {
      return `/dashboard/profile${suffix}`;
    }
    if (first === "services") {
      const idMatch = rest.match(/^\/([^/]+)/);
      if (idMatch) return `/service/${idMatch[1]}${suffix}`;
      return `/services${suffix}`;
    }
    if (first === "orders") return `/dashboard/orders${rest}${suffix}`;
    if (first === "events") return `/dashboard/events${suffix}`;
    return `/dashboard/${first}${suffix}`;
  }

  if (isAdminRole(userType)) {
    if (first === "settings") return `/dashboard/profile${suffix}`;
    if (first === "verification") {
      return `/dashboard/service-providers/verification${suffix}`;
    }
    if (first === "services") {
      const idMatch = rest.match(/^\/([^/]+)/);
      if (idMatch) return `/admin/service/${idMatch[1]}${suffix}`;
      return `/dashboard/services${suffix}`;
    }
    if (first === "orders") return `/dashboard/orders${suffix}`;
    if (
      first === "messages" ||
      first === "clients" ||
      first === "favorite" ||
      first === "guide"
    ) {
      return `/dashboard${suffix}`;
    }
    if (
      first === "finance" ||
      first === "disputes" ||
      first === "events" ||
      first === "notifications" ||
      first === "profile"
    ) {
      return `/dashboard/${first}${suffix}`;
    }
    return `/dashboard${suffix}`;
  }

  if (isProviderRole(userType)) {
    if (first === "settings") return `/dashboard/settings${suffix}`;
    if (first === "services") {
      const idMatch = rest.match(/^\/([^/]+)(\/.*)?$/);
      if (idMatch) {
        const [, serviceId, tail = ""] = idMatch;
        if (!tail || tail === "/") {
          return `/dashboard/services/${serviceId}/edit${suffix}`;
        }
        return `/dashboard/services/${serviceId}${tail}${suffix}`;
      }
      return `/dashboard/services${suffix}`;
    }
    if (first === "orders") return `/dashboard/orders${rest}${suffix}`;
    if (first === "favorite") return `/dashboard/services${suffix}`;
    if (first === "events") return `/dashboard/events${suffix}`;
    if (
      first === "messages" ||
      first === "disputes" ||
      first === "finance" ||
      first === "notifications" ||
      first === "profile" ||
      first === "verification" ||
      first === "guide" ||
      first === "clients"
    ) {
      return `/dashboard/${first}${suffix}`;
    }
    return `/dashboard/profile${suffix}`;
  }

  return link;
};

const normalizeLink = (link, userType) => {
  if (!link || !link.startsWith("/") || link.startsWith("//")) return link;
  const [path] = splitPathSuffix(link);
  if (path === "/dashboard" || path.startsWith("/dashboard/")) {
    return normalizeDashboardLink(link, userType);
  }
  return normalizeLegacyLink(link, userType);
};

const linkTypeFor = (link) => {
  if (!link) return null;
  if (link.includes("/account-deletions")) return "account";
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
    // Legacy rows may still carry phantom channels; never surface them.
    .filter((channel) => channel !== "whatsapp" && channel !== "sms")
    .slice(0, 4);
};

const normalizeActions = (metadata, userType) => {
  if (!Array.isArray(metadata.actions)) return [];
  return metadata.actions
    .map((action) => {
      if (!action || typeof action !== "object") return null;
      const rawLink = safeLink(action.url) || safeLink(action.link);
      if (!rawLink) return null;
      const link = normalizeLink(rawLink, userType);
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

// Analytics alert/digest rows live in the shared admin inbox but only
// super_admin accounts can reach the analytics route. Plain admins never see
// them in listings, counts or mutations.
const adminVisibilityClause = (userType) => {
  if (userType !== "admin") return null;
  return {
    [Op.or]: [
      { tag: { [Op.notIn]: ANALYTICS_NOTIFICATION_TAGS } },
      { tag: { [Op.is]: null } },
    ],
  };
};

export const getAll = async (id, userType, query = {}) => {
  const rawPage = Number(query.page);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.trunc(rawPage) : 1;
  const rawLimit = query.limit;
  let limit = 20;
  if (rawLimit !== undefined && rawLimit !== null && String(rawLimit).trim() !== "") {
    const parsedLimit = Number(rawLimit);
    if (Number.isFinite(parsedLimit)) {
      limit = Math.min(Math.max(Math.trunc(parsedLimit), 1), 100);
    }
  }
  const offset = (page - 1) * limit;

  const recipientFilters = {};
  if (userType === "client") recipientFilters.userId = id;
  else if (isProviderRole(userType)) recipientFilters.serviceProviderId = id;
  else if (isAdminRole(userType)) {
    recipientFilters.isAdmin = true;
    const visibility = adminVisibilityClause(userType);
    if (visibility) recipientFilters[Op.and] = [visibility];
  } else {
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

  const { categories, isUrgent } = parseNotificationCategoryQuery(
    query.category,
    query.urgent,
  );
  // Urgent and category are independent filters and always intersect (AND).
  if (isUrgent !== null) filters.isUrgent = isUrgent;
  if (categories.length) filters.category = { [Op.in]: categories };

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
      templateKey: normalizeTemplateKey(metadata),
      params: normalizeTemplateParams(metadata),
      link: target.link,
      linkType: target.linkType,
      chips: normalizeChips(metadata),
      actions: normalizeActions(metadata, userType),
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
    const visibility = adminVisibilityClause(userType);
    if (visibility) filters[Op.and] = [visibility];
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
    const result = await notificationRepository.markUnreadAsRead(filters);
    return {
      updated: result.count,
      markedReadIds: result.ids.map((id) => hashIdUtil.hashIdEncode(id)),
      unread: 0,
    };
  }
  if (!notificationIds || notificationIds.length === 0) {
    throw new AppError(400, "notificationIds are required", true);
  }

  const decodedNotificationIds = notificationIds
    .map((id) => hashIdUtil.hashIdDecode(id))
    .filter((id) => Number.isInteger(id));

  const matchedIds = await notificationRepository.findMatchingIds(
    filters,
    decodedNotificationIds,
  );
  if (matchedIds.length === 0) {
    throw new AppError(
      404,
      "Notification not found",
      true,
      "Notification not found",
    );
  }

  // Only count rows that actually changed read state.
  const result = await notificationRepository.updateRead(
    { ...filters, id: matchedIds, isRead: !isRead },
    isRead,
  );
  const updated = Number(result?.[0]) || 0;
  const counts = await notificationRepository.getCounts(
    buildRecipientFilters(recipientId, userType),
  );

  return { updated, unread: counts.unread };
};

const notificationServices = { getAll, updateRead };
export default notificationServices;
