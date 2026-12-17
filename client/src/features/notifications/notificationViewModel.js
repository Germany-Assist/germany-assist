import {
  AlertTriangle,
  BadgeCheck,
  Bell,
  CheckCheck,
  Clock,
  CreditCard,
  FileCheck2,
  MessageSquare,
  Package,
  ShieldAlert,
  ShieldCheck,
  Star,
  UserRound,
  Wallet,
  XCircle,
} from "lucide-react";
import { isExternalHttpUrl, safeNotificationUrl } from "../../utils/safeUrl.js";

export const NOTIFICATION_PAGE_SIZE = 20;

const STATUS_VALUES = new Set(["unread", "all", "read"]);
const CATEGORY_VALUES = new Set([
  "all",
  "orders",
  "finance",
  "verification",
  "system",
  "account",
]);
const PERIOD_VALUES = new Set(["all", "today", "yesterday", "earlier"]);

const TONE = {
  ink: { color: "rgb(var(--ink-700))", background: "rgb(var(--ink-50))" },
  red: { color: "rgb(var(--c-red-700))", background: "rgb(var(--c-red-50))" },
  warn: {
    color: "rgb(var(--c-amber-700))",
    background: "rgb(var(--c-amber-50))",
  },
  green: {
    color: "rgb(var(--c-emerald-700))",
    background: "rgb(var(--c-emerald-50))",
  },
  blue: { color: "rgb(var(--c-blue-700))", background: "rgb(var(--c-blue-50))" },
  purple: {
    color: "rgb(var(--c-violet-700))",
    background: "rgb(var(--c-violet-50))",
  },
};

const CATEGORY_META = {
  orders: { icon: Package, tone: "ink" },
  finance: { icon: Wallet, tone: "green" },
  verification: { icon: ShieldCheck, tone: "purple" },
  system: { icon: Bell, tone: "blue" },
  account: { icon: UserRound, tone: "warn" },
};

const TAG_ICONS = {
  dispute: AlertTriangle,
  dispute_deadline: Clock,
  dispute_updated: AlertTriangle,
  security: ShieldAlert,
  new_order: Package,
  order_accepted: CheckCheck,
  order_cancelled: XCircle,
  order_closed: CheckCheck,
  order_completed: CheckCheck,
  order_refunded: CreditCard,
  payment: CreditCard,
  payout: Wallet,
  refund: CreditCard,
  delivered: CheckCheck,
  deadline: Clock,
  overdue: Clock,
  reminder: Clock,
  message: MessageSquare,
  review: Star,
  service_approved: BadgeCheck,
  service_rejected: AlertTriangle,
  service_created: FileCheck2,
  service_review: FileCheck2,
  service_paused: Package,
  service_resumed: Package,
  verification: ShieldCheck,
  action_required: AlertTriangle,
  quality_badge: BadgeCheck,
  analytics_alert: AlertTriangle,
  analytics_digest: FileCheck2,
};

const TAG_TONES = {
  dispute: "red",
  dispute_deadline: "red",
  dispute_updated: "red",
  security: "red",
  deadline: "warn",
  overdue: "warn",
  service_rejected: "warn",
  analytics_alert: "warn",
  payout: "green",
  refund: "green",
  payment: "green",
  delivered: "green",
  order_completed: "green",
  service_approved: "green",
  verification: "purple",
  quality_badge: "green",
  message: "blue",
  review: "blue",
  analytics_digest: "blue",
};

const VERIFICATION_STATUS_FALLBACKS = {
  approved: "Approved",
  declined: "Declined",
  more_info: "More information needed",
};

const PAYOUT_STATUS_FALLBACKS = {
  approved: "Approved",
  paid: "Paid",
  rejected: "Rejected",
};

const DISPUTE_STATUS_FALLBACKS = {
  open: "Open",
  in_review: "In review",
  resolved: "Resolved",
  closed: "Closed",
  cancelled: "Cancelled",
  reopened: "Reopened",
  disputed: "Disputed",
  under_review: "Under review",
};

const ORDER_REQUIRED_PARAMS = ["orderRef", "serviceTitle"];
const SERVICE_REQUIRED_PARAMS = ["serviceTitle"];

const REQUIRED_TEMPLATE_PARAMS = {
  "order.accepted": ORDER_REQUIRED_PARAMS,
  "order.paymentConfirmed": ORDER_REQUIRED_PARAMS,
  "order.completed": ORDER_REQUIRED_PARAMS,
  "order.closed": ORDER_REQUIRED_PARAMS,
  "order.cancelled": ORDER_REQUIRED_PARAMS,
  "order.cancellationRequested": ORDER_REQUIRED_PARAMS,
  "order.rejected": ORDER_REQUIRED_PARAMS,
  "order.refunded": ORDER_REQUIRED_PARAMS,
  "order.deadline.overdue": ORDER_REQUIRED_PARAMS,
  "order.review.closing": [...ORDER_REQUIRED_PARAMS, "date"],
  "order.acceptance.reminder": [...ORDER_REQUIRED_PARAMS, "date"],
  "order.delivery.reminder": [...ORDER_REQUIRED_PARAMS, "date"],
  "dispute.raised": ["orderRef"],
  "dispute.updated": ["orderRef", "statusLabel"],
  "verification.updated": ["statusLabel"],
  "payout.updated": ["amount", "statusLabel"],
  "service.approved": SERVICE_REQUIRED_PARAMS,
  "service.rejected": SERVICE_REQUIRED_PARAMS,
  "service.created": SERVICE_REQUIRED_PARAMS,
  "service.reviewRequested": SERVICE_REQUIRED_PARAMS,
  "service.paused": SERVICE_REQUIRED_PARAMS,
  "service.resumed": SERVICE_REQUIRED_PARAMS,
  "message.new": [],
  "badge.awarded": [],
  "security.login": [],
};

const OPTIONAL_TEMPLATE_PARAMS = new Set([
  "note",
  "disputeRef",
  "dueDate",
  "amount",
  "currency",
  "badgeName",
  "providerName",
]);

const humanize = (value) =>
  String(value || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const asString = (value) =>
  value === null || value === undefined || typeof value === "object"
    ? ""
    : String(value);

const firstString = (...values) => {
  for (const value of values) {
    const text = asString(value).trim();
    if (text) return text;
  }
  return "";
};

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const tidyText = (value) =>
  String(value)
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();

const lookupTranslation = (t, key, fallback) => {
  if (typeof t !== "function") {
    return fallback !== undefined ? fallback : null;
  }
  const value =
    fallback !== undefined ? t(key, fallback) : t(key);
  if (typeof value !== "string" || !value || value === key) {
    return fallback !== undefined ? fallback : null;
  }
  return value;
};

const findTranslation = (t, key) => {
  if (typeof t !== "function") return null;
  const value = t(key);
  if (typeof value !== "string" || !value || value === key) return null;
  return value;
};

const normalizeRoleKey = (role) => String(role || "").trim().toLowerCase();

const isAdminRoleKey = (role) => {
  const normalized = normalizeRoleKey(role);
  return normalized === "admin" || normalized === "super_admin";
};

const isProviderRoleKey = (role) => {
  const normalized = normalizeRoleKey(role);
  return normalized.startsWith("service_provider");
};

export function roleAudience(role) {
  const normalized = normalizeRoleKey(role);
  if (isAdminRoleKey(normalized)) return "admin";
  if (isProviderRoleKey(normalized)) return "provider";
  return "client";
}

const formatRef = (value) => {
  if (value === null || value === undefined) return "";
  const text = String(value).trim();
  if (!text) return "";
  return text.startsWith("#") ? text : `#${text}`;
};

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const parseDateOnly = (value) => {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) return null;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  if (
    date.getFullYear() !== Number(match[1]) ||
    date.getMonth() !== Number(match[2]) - 1 ||
    date.getDate() !== Number(match[3])
  ) {
    return null;
  }
  return date;
};

const activeLocale = () => {
  if (typeof document === "undefined") return "en-GB";
  const language = document?.documentElement?.lang;
  return language === "ar" ? "ar-DE" : language === "de" ? "de-DE" : "en-GB";
};

const formatDateValue = (value) => {
  if (value === null || value === undefined || value === "") return "";
  const raw = String(value).trim();
  if (!raw) return "";
  const date = DATE_ONLY_PATTERN.test(raw)
    ? parseDateOnly(raw)
    : new Date(value);
  if (!date || Number.isNaN(date.getTime())) return String(value);
  try {
    return new Intl.DateTimeFormat(activeLocale(), {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return String(value);
  }
};

const formatMoney = (value, currency = "EUR") => {
  const number = Number(value);
  if (!Number.isFinite(number)) return asString(value);
  const code = /^[A-Z]{3}$/i.test(String(currency || ""))
    ? String(currency).toUpperCase()
    : "EUR";
  try {
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: code,
    }).format(number);
  } catch {
    return `€${number.toFixed(2)}`;
  }
};

const categoryFromLink = (linkType) => {
  if (linkType === "finance") return "finance";
  if (linkType === "verification") return "verification";
  if (linkType === "order" || linkType === "service") return "orders";
  return "system";
};

const normalizedNotificationTag = (notification, category) => {
  const source = notification || {};
  const raw = String(source.tag || "").trim();
  const text = `${source.title || ""} ${source.message || ""}`.toLowerCase();
  if (!raw) {
    if (/complet/.test(text) && /order/.test(text)) return "order_completed";
    if (/cancel/.test(text) && /order/.test(text)) return "order_cancelled";
    if (/dispute/.test(text)) return "dispute";
    if (/payout|withdraw/.test(text)) return "payout";
    if (/refund/.test(text)) return "refund";
    if (/overdue/.test(text)) return "overdue";
    return category;
  }
  if (
    raw === "service_created" &&
    (source.linkType === "order" || /order/.test(text))
  ) {
    if (/complet/.test(text)) return "order_completed";
    if (/cancel/.test(text)) return "order_cancelled";
    if (/accept/.test(text)) return "order_accepted";
  }
  return raw;
};

export function visualFor(notification) {
  const source = notification || {};
  const fallbackCategory = categoryFromLink(source.linkType);
  const category = CATEGORY_META[source.category]
    ? source.category
    : CATEGORY_META[fallbackCategory]
      ? fallbackCategory
      : "system";
  const meta = CATEGORY_META[category];
  const tag = normalizedNotificationTag(source, category);
  let toneKey = TAG_TONES[tag] || meta.tone;
  if (source.type === "alert") toneKey = "red";
  else if (source.type === "warning") toneKey = "warn";
  const tone = TONE[toneKey] || TONE.ink;
  return {
    category,
    tag,
    Icon: TAG_ICONS[tag] || meta.icon,
    toneKey,
    tone: { color: tone.color, background: tone.background },
  };
}

export function notificationTagLabel(t, notification) {
  const tag = visualFor(notification).tag;
  const fallback = humanize(tag);
  return lookupTranslation(t, `common.notif.tag.${tag}`, fallback) || fallback;
}

export function notificationCategoryLabel(t, category) {
  const fallback = humanize(category);
  return (
    lookupTranslation(
      t,
      `common.notif.category.${category}`,
      fallback,
    ) || fallback
  );
}

export function sanitizeLegacyNotificationText(text, notification) {
  if (text === null || text === undefined) return "";
  let output = String(text);
  if (!output.trim()) return "";

  output = output
    .replace(
      /your money will be available to checkout shortly\.?/gi,
      "Your earnings are available in your provider balance after the review window.",
    )
    .replace(
      /available to checkout shortly\.?/gi,
      "available in your provider balance after the review window",
    )
    .replace(
      /available to checkout\b/gi,
      "available in your provider balance",
    )
    .replace(
      /funds should arrive within\s*3\s*[–—-]\s*5\s+business\s+days\.?/gi,
      "Payouts are reviewed and transferred manually.",
    )
    .replace(
      /within\s*3\s*[–—-]\s*5\s+business\s+days/gi,
      "after manual review",
    )
    .replace(
      /3\s*[–—-]\s*5\s+business\s+days/gi,
      "manual review",
    )
    .replace(/\bGA\s+Wallet\b/gi, "earnings and payouts")
    .replace(
      /\bscheduled\s+(payouts?)\b/gi,
      (match, payout) =>
        `${/^[A-Z]/.test(match) ? "Manual" : "manual"} ${payout.toLowerCase()}`,
    )
    .replace(/\bdocument\s+expiry\b/gi, "Verification updates")
    .replace(/\bescrow(\s+is)?\s+released\b/gi, (match, isWord) =>
      isWord ? "payment is released" : "payment released",
    )
    .replace(/\brelease\s+(?:the\s+)?escrow\b/gi, "release the payment")
    .replace(/\bfrom escrow\b/gi, "from protected payments")
    .replace(/\bin escrow\b/gi, "in payment protection")
    .replace(/\bescrowed\s+funds\b/gi, "protected payment")
    .replace(/\bescrowed\b/gi, "protected")
    .replace(/\bescrow funds\b/gi, "protected payment")
    .replace(/\bescrows\b/gi, "payment protections")
    .replace(/\bescrow\b/gi, "payment protection")
    .replace(/escrow/gi, "payment protection")
    .replace(/\bTreuhand\b/gi, "Zahlungsschutz")
    .replace(/\bWhatsApp\b/gi, "")
    .replace(/الضمان/g, "حماية الدفع");

  const rawOrderId = notification?.metadata?.orderId;
  if (rawOrderId !== null && rawOrderId !== undefined) {
    const id = String(rawOrderId).trim().replace(/^#/, "");
    if (id) {
      const pattern = new RegExp(
        `(^|[^#\\w])(${escapeRegex(id)})(?![\\w])`,
        "g",
      );
      output = output.replace(pattern, `$1#${id}`);
    }
  }

  return tidyText(output);
}

function buildTemplateParams(notification, templateKey, t) {
  const metadata = notification?.metadata || {};
  const rawSource = notification?.params || metadata.templateParams;
  const raw =
    rawSource && typeof rawSource === "object" && !Array.isArray(rawSource)
      ? rawSource
      : {};
  const out = {};
  Object.keys(raw).forEach((key) => {
    out[key] = asString(raw[key]);
  });

  const orderSource = firstString(
    raw.orderRef,
    raw.orderId,
    metadata.orderId,
  );
  out.orderRef = orderSource ? formatRef(orderSource) : "";

  const disputeSource = firstString(
    raw.disputeRef,
    raw.disputeId,
    metadata.disputeId,
  );
  out.disputeRef = disputeSource ? formatRef(disputeSource) : "";

  out.serviceTitle = firstString(
    raw.serviceTitle,
    raw.service,
    metadata.serviceTitle,
  );
  out.providerName = firstString(
    raw.providerName,
    raw.provider,
    metadata.providerName,
  );
  out.badgeName = firstString(raw.badgeName, raw.badge, metadata.badgeName);

  if (
    raw.amount !== undefined &&
    raw.amount !== null &&
    asString(raw.amount).trim() !== ""
  ) {
    const currency = raw.currency || metadata.currency || "EUR";
    out.amount = formatMoney(raw.amount, currency);
    out.currency = asString(currency).toUpperCase();
  } else if (out.amount === undefined || out.amount === "") {
    out.amount = "";
    if (out.currency === undefined || out.currency === "") {
      out.currency = asString(metadata.currency || "EUR").toUpperCase();
    }
  }

  if (raw.date !== undefined && raw.date !== null && String(raw.date).trim()) {
    out.date = formatDateValue(raw.date);
  } else if (out.date === undefined) {
    out.date = "";
  }

  if (
    raw.dueDate !== undefined &&
    raw.dueDate !== null &&
    String(raw.dueDate).trim()
  ) {
    out.dueDate = formatDateValue(raw.dueDate);
  } else if (out.dueDate === undefined) {
    out.dueDate = "";
  }

  const resolveStatusLabel = (prefix, status, fallbacks) => {
    const normalized = asString(status).trim().toLowerCase();
    if (!normalized) return "";
    const fallback = fallbacks[normalized] || humanize(normalized);
    const label = lookupTranslation(
      t,
      `common.notif.${prefix}.${normalized}`,
      fallback,
    );
    return asString(label).trim() || fallback;
  };

  if (templateKey === "dispute.updated") {
    const status = asString(raw.status ?? metadata.status).trim();
    out.statusLabel = status
      ? resolveStatusLabel("disputeStatus", status, DISPUTE_STATUS_FALLBACKS)
      : asString(raw.statusLabel ?? metadata.statusLabel).trim();
  } else if (templateKey === "verification.updated") {
    const status = asString(raw.status ?? metadata.status).trim();
    out.statusLabel = status
      ? resolveStatusLabel(
          "verificationStatus",
          status,
          VERIFICATION_STATUS_FALLBACKS,
        )
      : asString(raw.statusLabel ?? metadata.statusLabel).trim();
  } else if (templateKey === "payout.updated") {
    const status = asString(raw.status ?? metadata.status).trim();
    out.statusLabel = status
      ? resolveStatusLabel("payoutStatus", status, PAYOUT_STATUS_FALLBACKS)
      : asString(raw.statusLabel ?? metadata.statusLabel).trim();
  } else {
    out.statusLabel = asString(out.statusLabel).trim();
  }

  const rawNote = raw.note;
  if (templateKey === "service.rejected") {
    if (rawNote !== undefined && rawNote !== null && String(rawNote).trim()) {
      const noteValue = String(rawNote);
      const noteKey = "common.notif.event.note";
      let noteText = "";
      if (typeof t === "function") {
        const rendered = t(noteKey, { note: noteValue });
        if (
          typeof rendered === "string" &&
          rendered &&
          rendered !== noteKey
        ) {
          noteText = rendered;
        }
      }
      if (!noteText) {
        const noteTemplate = findTranslation(t, noteKey);
        noteText = noteTemplate
          ? applyTemplateParams(noteTemplate, { note: noteValue })
          : noteValue;
      }
      out.note = noteText;
    } else {
      out.note = "";
    }
  } else if (rawNote !== undefined && rawNote !== null) {
    out.note = String(rawNote);
  } else if (out.note === undefined) {
    out.note = "";
  }

  return out;
}

function applyTemplateParams(template, params) {
  return String(template).replace(
    /\{([a-zA-Z0-9_]+)\}/g,
    (match, name) =>
      params[name] === undefined || params[name] === null
        ? match
        : String(params[name]),
  );
}

const cleanupTemplateOutput = (value) =>
  tidyText(
    String(value)
      .replace(/\{[^{}]*\}/g, "")
      .replace(/[{}]/g, ""),
  );

const templatePlaceholders = (template) => {
  const names = [];
  const pattern = /\{([a-zA-Z0-9_]+)\}/g;
  let match = pattern.exec(String(template));
  while (match) {
    names.push(match[1]);
    match = pattern.exec(String(template));
  }
  return names;
};

const renderTemplate = (t, key, template, params, templateKey) => {
  const required = REQUIRED_TEMPLATE_PARAMS[templateKey];
  if (Array.isArray(required)) {
    const missingRequired = required.some(
      (name) => !String(params[name] ?? "").trim(),
    );
    if (missingRequired) return null;
  }

  const unresolvedTemplateParam = templatePlaceholders(template).some(
    (name) =>
      !OPTIONAL_TEMPLATE_PARAMS.has(name) &&
      !String(params[name] ?? "").trim(),
  );
  if (unresolvedTemplateParam) return null;

  let rendered;
  if (typeof t === "function") {
    rendered = t(key, params);
  }
  if (
    typeof rendered !== "string" ||
    !rendered ||
    rendered === key
  ) {
    rendered = applyTemplateParams(template, params);
  } else if (/\{[a-zA-Z0-9_]+\}/.test(rendered)) {
    rendered = applyTemplateParams(rendered, params);
  }
  const cleaned = cleanupTemplateOutput(rendered);
  return cleaned || null;
};

function legacyContent(notification) {
  const source = notification || {};
  const rawTitle = source.title || source.message || "";
  const title = sanitizeLegacyNotificationText(rawTitle, source);
  let description = "";
  if (
    source.title &&
    source.message &&
    source.title !== source.message
  ) {
    description = sanitizeLegacyNotificationText(source.message, source);
    if (description === title) description = "";
  }
  return { title, description };
}

export function notificationContent(notification, t) {
  const source = notification || {};
  const metadata = source.metadata || {};
  const templateKey = source.templateKey || metadata.templateKey;
  if (templateKey) {
    const key = String(templateKey);
    const titleKey = `common.notif.event.${key}.title`;
    const bodyKey = `common.notif.event.${key}.body`;
    const titleTemplate = findTranslation(t, titleKey);
    if (titleTemplate) {
      const params = buildTemplateParams(source, key, t);
      const title = renderTemplate(t, titleKey, titleTemplate, params, key);
      if (title) {
        const bodyTemplate = findTranslation(t, bodyKey);
        if (bodyTemplate) {
          const description = renderTemplate(
            t,
            bodyKey,
            bodyTemplate,
            params,
            key,
          );
          if (description) return { title, description };
        } else {
          return { title, description: legacyContent(source).description };
        }
      }
    }
  }
  return legacyContent(source);
}

export function resolveNotificationLink(notification, role) {
  const source = notification || {};
  const direct =
    safeNotificationUrl(source.link) || safeNotificationUrl(source.url);
  if (direct) return direct;

  const metadata = source.metadata || {};
  const audience = roleAudience(role);

  if (
    metadata.orderId !== undefined &&
    metadata.orderId !== null &&
    String(metadata.orderId).trim()
  ) {
    if (audience === "admin") return "/dashboard/orders";
    const id = encodeURIComponent(String(metadata.orderId).trim());
    return `/dashboard/orders/${id}`;
  }

  if (
    metadata.serviceId !== undefined &&
    metadata.serviceId !== null &&
    String(metadata.serviceId).trim()
  ) {
    const id = encodeURIComponent(String(metadata.serviceId).trim());
    if (audience === "provider") return `/dashboard/services/${id}/edit`;
    if (audience === "admin") return `/admin/service/${id}`;
    return `/service/${id}`;
  }

  if (
    metadata.disputeId !== undefined &&
    metadata.disputeId !== null &&
    String(metadata.disputeId).trim()
  ) {
    return "/dashboard/disputes";
  }

  return null;
}

export function resolveNotificationActions(t, notification) {
  const rawActions = Array.isArray(notification?.actions)
    ? notification.actions
    : [];
  const actions = [];
  for (const action of rawActions) {
    if (!action || typeof action !== "object") continue;
    const link = safeNotificationUrl(action.link || action.url);
    if (!link) continue;
    const id = action.id !== undefined && action.id !== null
      ? String(action.id)
      : "";
    const fallback = action.label
      ? String(action.label)
      : id
        ? humanize(id)
        : "";
    let label = fallback;
    if (id) {
      label =
        lookupTranslation(
          t,
          `common.notif.action.${id}`,
          fallback || humanize(id),
        ) || fallback || humanize(id);
    }
    if (!label) continue;
    actions.push({
      id: action.id,
      label,
      link,
      tone: action.tone || "secondary",
      external: Boolean(action.external) || isExternalHttpUrl(link),
    });
    if (actions.length === 3) break;
  }
  return actions;
}

const startOfLocalDay = (value = new Date()) => {
  const date = value instanceof Date ? new Date(value) : new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

export function periodRange(period) {
  const today = startOfLocalDay();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (period === "today") return { from: today.toISOString() };
  if (period === "yesterday") {
    return { from: yesterday.toISOString(), to: today.toISOString() };
  }
  if (period === "earlier") {
    return { to: yesterday.toISOString() };
  }
  return {};
}

const bucketFor = (value) => {
  if (!value) return "earlier";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "earlier";
  const diff = Math.round(
    (startOfLocalDay().getTime() - startOfLocalDay(date).getTime()) /
      (24 * 60 * 60 * 1000),
  );
  if (diff <= 0) return "today";
  if (diff === 1) return "yesterday";
  return "earlier";
};

export function groupNotificationsByPeriod(notifications) {
  const buckets = { today: [], yesterday: [], earlier: [] };
  if (Array.isArray(notifications)) {
    notifications.forEach((item) => {
      if (!item) return;
      buckets[bucketFor(item.createdAt)].push(item);
    });
  }
  return ["today", "yesterday", "earlier"]
    .map((key) => ({ key, items: buckets[key] }))
    .filter((group) => group.items.length > 0);
}

const getSearchParam = (searchParams, key) => {
  if (!searchParams) return undefined;
  if (typeof searchParams.get === "function") {
    return searchParams.get(key);
  }
  if (
    typeof searchParams === "object" &&
    Object.prototype.hasOwnProperty.call(searchParams, key)
  ) {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  }
  return undefined;
};

export function readFiltersFromSearchParams(searchParams) {
  const rawStatus = String(
    getSearchParam(searchParams, "status") ?? "",
  )
    .trim()
    .toLowerCase();
  const rawCategory = String(
    getSearchParam(searchParams, "category") ?? "",
  )
    .trim()
    .toLowerCase();
  const rawPeriod = String(getSearchParam(searchParams, "period") ?? "")
    .trim()
    .toLowerCase();
  const rawUrgent = getSearchParam(searchParams, "urgent");
  const urgent =
    rawUrgent === true ||
    String(rawUrgent ?? "").trim().toLowerCase() === "true" ||
    String(rawUrgent ?? "").trim() === "1";
  const rawPage = getSearchParam(searchParams, "page");
  const pageNumber =
    typeof rawPage === "number" ? rawPage : Number(String(rawPage ?? "").trim());
  const page =
    Number.isInteger(pageNumber) && pageNumber >= 1 ? pageNumber : 1;

  return {
    status: STATUS_VALUES.has(rawStatus) ? rawStatus : "unread",
    category: CATEGORY_VALUES.has(rawCategory) ? rawCategory : "all",
    period: PERIOD_VALUES.has(rawPeriod) ? rawPeriod : "all",
    urgent,
    page,
  };
}

export function filtersToSearchParams(filters) {
  const source = filters || {};
  const params = new URLSearchParams();

  const status = String(source.status || "unread").trim().toLowerCase();
  if (status === "all" || status === "read") params.set("status", status);

  const category = String(source.category || "all").trim().toLowerCase();
  if (category !== "all" && CATEGORY_VALUES.has(category)) {
    params.set("category", category);
  }

  const period = String(source.period || "all").trim().toLowerCase();
  if (period !== "all" && PERIOD_VALUES.has(period)) {
    params.set("period", period);
  }

  const urgent =
    source.urgent === true ||
    source.urgent === "true" ||
    source.urgent === "1";
  if (urgent) params.set("urgent", "true");

  const pageNumber =
    typeof source.page === "number" ? source.page : Number(source.page);
  if (Number.isInteger(pageNumber) && pageNumber > 1) {
    params.set("page", String(pageNumber));
  }

  return params;
}

export function buildNotificationQuery(filters, overrides = {}) {
  const source = filters || {};
  const status = String(source.status || "unread").trim().toLowerCase();
  const pageNumber =
    typeof source.page === "number" ? source.page : Number(source.page);
  const query = {
    isRead: status === "read" ? "true" : status === "all" ? "all" : "false",
    page:
      Number.isInteger(pageNumber) && pageNumber >= 1 ? pageNumber : 1,
    limit: NOTIFICATION_PAGE_SIZE,
  };

  const category = String(source.category || "all").trim().toLowerCase();
  if (category !== "all" && CATEGORY_VALUES.has(category)) {
    query.category = category;
  }

  const urgent =
    source.urgent === true ||
    source.urgent === "true" ||
    source.urgent === "1";
  if (urgent) query.urgent = "true";

  const rawPeriod = String(source.period || "all").trim().toLowerCase();
  const period = PERIOD_VALUES.has(rawPeriod) ? rawPeriod : "all";
  Object.assign(query, periodRange(period));

  return { ...query, ...(overrides || {}) };
}
