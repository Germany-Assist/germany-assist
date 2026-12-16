import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BadgeCheck,
  Bell,
  CheckCheck,
  ChevronDown,
  Clock,
  CreditCard,
  FileCheck2,
  Filter,
  Mail,
  MailOpen,
  MessageSquare,
  Package,
  RefreshCw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Star,
  Wallet,
  XCircle,
  Undo2,
} from "lucide-react";
import {
  getNotifications,
  markAllNotificationsAsRead,
  markNotifications,
} from "../../../api/notificationaApi";
import {
  getProviderSettings,
  updateProviderSettings,
} from "../../../api/providerPortalApi";
import { useT } from "../../../i18n";
import { useProfile } from "../../../contexts/ProfileContext";
import {
  isExternalHttpUrl,
  safeNotificationUrl,
} from "../../../utils/safeUrl";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Select,
  EmptyState,
  Loading,
  ErrorBox,
  timeAgo,
  useSnack,
  errorText,
  C,
  Modal,
  Pagination,
} from "../ui";
import { FilterBar, StatusTabs, Switch } from "../providerControls";

const PREFERENCE_ROWS = [
  {
    key: "disputeAlerts",
    labelKey: "provider.pref.disputeAlerts",
    hintKey: "provider.pref.disputeAlertsHint",
  },
  {
    key: "orderUpdates",
    labelKey: "provider.pref.orderUpdates",
    hintKey: "provider.pref.orderUpdatesHint",
  },
  {
    key: "payoutNotifications",
    labelKey: "provider.pref.payoutNotifications",
    hintKey: "provider.pref.payoutNotificationsHint",
  },
  {
    key: "verificationReminders",
    labelKey: "provider.pref.verificationReminders",
    hintKey: "provider.pref.verificationRemindersHint",
  },
  {
    key: "clientMessages",
    labelKey: "provider.pref.clientMessages",
    hintKey: "provider.pref.clientMessagesHint",
  },
  {
    key: "performanceReports",
    labelKey: "provider.pref.performanceReports",
    hintKey: "provider.pref.performanceReportsHint",
  },
];

const CATEGORY_ORDER = ["orders", "finance", "verification", "system"];

const TONE = {
  ink: { color: "rgb(var(--ink-700))", bg: "rgb(var(--ink-50))" },
  red: { color: C.red, bg: "rgb(var(--c-red-50))" },
  warn: { color: C.warn, bg: "rgb(var(--c-amber-50))" },
  green: { color: C.green, bg: "rgb(var(--c-emerald-50))" },
  blue: { color: "rgb(var(--c-blue-700))", bg: "rgb(var(--c-blue-50))" },
  purple: {
    color: "rgb(var(--c-violet-700))",
    bg: "rgb(var(--c-violet-50))",
  },
};

const CATEGORY_META = {
  orders: { icon: Package, tone: "ink" },
  finance: { icon: Wallet, tone: "green" },
  verification: { icon: ShieldCheck, tone: "purple" },
  system: { icon: Bell, tone: "blue" },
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
};

const TAG_TONES = {
  dispute: "red",
  dispute_deadline: "red",
  dispute_updated: "red",
  security: "red",
  deadline: "warn",
  service_rejected: "warn",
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
};

const TARGET_LABEL_KEYS = {
  order: "provider.notifications.openOrder",
  service: "provider.notifications.openService",
  dispute: "provider.notifications.openDispute",
  message: "provider.notifications.openMessage",
  finance: "provider.notifications.openFinance",
  verification: "provider.notifications.openVerification",
};

const TARGET_ACTION_IDS = {
  order: "viewOrder",
  service: "viewService",
  dispute: "viewDispute",
  message: "viewMessage",
  finance: "viewFinance",
  verification: "viewVerification",
};

const humanize = (value) =>
  String(value || "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const categoryLabel = (t, category) =>
  t(`common.notif.category.${category}`, humanize(category));

const tagLabel = (t, tag) => t(`common.notif.tag.${tag}`, humanize(tag));

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const formatNotificationText = (text, notification) => {
  if (!text) return "";
  const rawOrderId = notification?.metadata?.orderId;
  if (!rawOrderId) return String(text);
  const id = String(rawOrderId);
  const pattern = new RegExp(`(^|[^#\\w])(${escapeRegex(id)})(?![\\w])`, "g");
  return String(text)
    .replace(pattern, `$1#${id}`)
    .replace(
      /your money will be available to checkout shortly\.?/gi,
      "Your earnings are available in your provider balance after the review window.",
    )
    .replace(/\bfrom escrow\b/gi, "from protected payments")
    .replace(/\bin escrow\b/gi, "protected")
    .replace(/\bescrow\b/gi, "payment protection")
    .replace(/GA Wallet/gi, "earnings and payouts");
};

const normalizedNotificationTag = (notification, category) => {
  const raw = String(notification.tag || "").trim();
  const text = `${notification.title || ""} ${notification.message || ""}`.toLowerCase();
  if (!raw) {
    if (/complet/.test(text) && /order/.test(text)) return "order_completed";
    if (/cancel/.test(text) && /order/.test(text)) return "order_cancelled";
    if (/dispute/.test(text)) return "dispute";
    if (/payout|withdraw/.test(text)) return "payout";
    if (/refund/.test(text)) return "refund";
    return category;
  }
  if (raw === "service_created" && (notification.linkType === "order" || /order/.test(text))) {
    if (/complet/.test(text)) return "order_completed";
    if (/cancel/.test(text)) return "order_cancelled";
    if (/accept/.test(text)) return "order_accepted";
  }
  return raw;
};

const channelLabel = (t, channel) =>
  t(`common.notif.channel.${channel}`, humanize(channel));

const notificationTarget = (notification) =>
  safeNotificationUrl(notification.link) ||
  safeNotificationUrl(notification.url) ||
  null;

const categoryFromLink = (linkType) => {
  if (linkType === "finance") return "finance";
  if (linkType === "verification") return "verification";
  if (linkType === "order" || linkType === "service") return "orders";
  return "system";
};

function visualFor(notification) {
  const fallbackCategory = categoryFromLink(notification.linkType);
  const category = CATEGORY_META[notification.category]
    ? notification.category
    : CATEGORY_META[fallbackCategory]
      ? fallbackCategory
      : "system";
  const meta = CATEGORY_META[category];
  const tag = normalizedNotificationTag(notification, category);
  let toneKey = TAG_TONES[tag] || meta.tone;
  if (notification.type === "alert") toneKey = "red";
  else if (notification.type === "warning") toneKey = "warn";
  return {
    category,
    tag,
    Icon: TAG_ICONS[tag] || meta.icon,
    tone: TONE[toneKey] || TONE.ink,
  };
}

const startOfLocalDay = (value = new Date()) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

const periodRange = (period) => {
  const today = startOfLocalDay();
  if (period === "today") return { from: today.toISOString() };
  if (period === "yesterday") {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    return { from: yesterday.toISOString(), to: today.toISOString() };
  }
  if (period === "earlier") {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    return { to: yesterday.toISOString() };
  }
  return {};
};

const bucketFor = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "earlier";
  const diff = Math.round(
    (startOfLocalDay().getTime() - startOfLocalDay(date).getTime()) /
      (24 * 60 * 60 * 1000),
  );
  if (diff <= 0) return "today";
  if (diff === 1) return "yesterday";
  return "earlier";
};

const resolveActions = (t, notification, link) => {
  if (Array.isArray(notification.actions) && notification.actions.length) {
    return notification.actions.map((action) => ({
      ...action,
      label: action.id
        ? t(`common.notif.action.${action.id}`, action.label || humanize(action.id))
        : action.label || t("provider.notifications.open"),
    }));
  }
  if (!link) return [];
  const linkType = notification.linkType;
  return [
    {
      id: TARGET_ACTION_IDS[linkType] || "open",
      label: t(TARGET_LABEL_KEYS[linkType] || "provider.notifications.open"),
      link,
      tone: "primary",
      external: /^https?:\/\//i.test(link),
    },
  ];
};

function NotificationCard({
  notification,
  t,
  expanded,
  marking,
  onOpen,
  onToggleRead,
  onToggleDetails,
  onAction,
}) {
  const visual = visualFor(notification);
  const link = notificationTarget(notification);
  const actions = resolveActions(t, notification, link);
  const chips = Array.isArray(notification.chips) ? notification.chips : [];
  const details = Array.isArray(notification.details)
    ? notification.details
    : [];
  const channels = Array.isArray(notification.channels)
    ? notification.channels
    : [];
  const hasDistinctTitle = Boolean(
    notification.title && notification.title !== notification.message,
  );
  const heading = formatNotificationText(
    notification.title || notification.message || "",
    notification,
  );
  const description = hasDistinctTitle
    ? formatNotificationText(notification.message, notification)
    : null;
  const markLabelKey = notification.isRead
    ? "provider.notifications.markUnread"
    : "provider.notifications.markRead";
  const Icon = visual.Icon;

  return (
    <article
      className={`ga-notif-card ${notification.isRead ? "" : "is-unread"}`}
      style={{
        borderLeftColor: notification.isRead ? "transparent" : visual.tone.color,
      }}
    >
      <div className="ga-notif-card__inner">
        <span
          className="ga-notif-card__icon"
          style={{ background: visual.tone.bg, color: visual.tone.color }}
          aria-hidden="true"
        >
          <Icon size={16} />
        </span>

        <div className="ga-notif-card__body">
          <div className="ga-notif-card__top">
            <span
              className="ga-notif-tag"
              style={{ background: visual.tone.bg, color: visual.tone.color }}
            >
              {tagLabel(t, visual.tag)}
            </span>
            {!notification.isRead && (
              <span
                className="ga-notif-dot"
                style={{ background: visual.tone.color }}
                aria-hidden="true"
              />
            )}
            <time
              className="ga-notif-time"
              dateTime={notification.createdAt || undefined}
            >
              {timeAgo(notification.createdAt, t)}
            </time>
          </div>

          <button
            type="button"
            className="ga-notif-main"
            onClick={() => onOpen(notification)}
            aria-expanded={details.length ? expanded : undefined}
          >
            <span className="ga-notif-title">{heading}</span>
            {description && (
              <span className="ga-notif-desc">{description}</span>
            )}
          </button>

          {(chips.length > 0 || channels.length > 0) && (
            <div className="ga-notif-meta">
              {chips.map((chip, index) => (
                <span
                  key={`${chip.label}-${index}`}
                  className="ga-notif-chip"
                  style={
                    chip.tone && TONE[chip.tone]
                      ? {
                          color: TONE[chip.tone].color,
                          background: TONE[chip.tone].bg,
                        }
                      : undefined
                  }
                >
                  {chip.label}
                </span>
              ))}
              {channels.length > 0 && (
                <span
                  className="ga-notif-chip"
                  style={{ color: visual.tone.color, background: visual.tone.bg }}
                >
                  {channels.map((channel) => channelLabel(t, channel)).join(" · ")}
                </span>
              )}
            </div>
          )}

          {(actions.length > 0 || details.length > 0) && (
            <div className="ga-notif-actions">
              {actions.map((action, index) => (
                <button
                  key={`${action.id || action.label}-${index}`}
                  type="button"
                  className={`ga-notif-btn ${
                    action.tone && action.tone !== "secondary"
                      ? `ga-notif-btn--${action.tone}`
                      : ""
                  }`}
                  onClick={(event) => onAction(event, notification, action)}
                >
                  {action.label}
                </button>
              ))}
              {details.length > 0 && (
                <button
                  type="button"
                  className="ga-notif-btn"
                  onClick={(event) => {
                    event.stopPropagation();
                    onToggleDetails(notification.id);
                  }}
                  aria-expanded={expanded}
                >
                  {t(
                    expanded
                      ? "provider.notifications.hideDetails"
                      : "provider.notifications.details",
                  )}
                  <ChevronDown
                    size={12}
                    style={{
                      transform: expanded ? "rotate(180deg)" : "none",
                      transition: "transform 0.15s",
                    }}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="ga-notif-read"
          onClick={() => onToggleRead(notification)}
          aria-label={t(markLabelKey)}
          title={t(markLabelKey)}
          disabled={marking}
        >
          {notification.isRead ? <Mail size={13} /> : <MailOpen size={13} />}
        </button>
      </div>

      {expanded && details.length > 0 && (
        <div className="ga-notif-details">
          {details.map((detail, index) => (
            <div
              key={`${detail.id || detail.label || "detail"}-${index}`}
              className="ga-notif-detail-row"
            >
              {detail.label && <strong>{detail.label}:</strong>}
              {detail.value && <span>{detail.value}</span>}
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export default function SPNotifications() {
  const t = useT();
  const navigate = useNavigate();
  const { setProfile } = useProfile();
  const { snack, showSnack } = useSnack();
  const [notifications, setNotifications] = useState([]);
  const [meta, setMeta] = useState({
    total: 0,
    pages: 1,
    page: 1,
    limit: 20,
  });
  const [page, setPage] = useState(1);
  const [readFilter, setReadFilter] = useState("unread");
  const [categories, setCategories] = useState([]);
  const [period, setPeriod] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingId, setMarkingId] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [undoMarkAll, setUndoMarkAll] = useState(null);
  const undoTimerRef = useRef(null);

  const categoryParam = categories.join(",");
  const loadRequestRef = useRef(0);
  const pageSize = 20;

  useEffect(
    () => () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    },
    [],
  );

  const load = useCallback(
    async (targetPage = 1) => {
      const requestId = ++loadRequestRef.current;
      setLoading(true);
      setError("");
      try {
        const range = periodRange(period);
        const data = await getNotifications({
          isRead:
            readFilter === "all"
              ? "all"
              : readFilter === "read"
                ? "true"
                : "false",
          category: categoryParam || undefined,
          from: range.from,
          to: range.to,
          page: targetPage,
          limit: pageSize,
        });
        if (requestId !== loadRequestRef.current) return;
        setNotifications(data.notifications || []);
        setMeta(data.meta || { total: 0, pages: 1, page: targetPage });
        try {
          const settings = await getProviderSettings();
          if (requestId !== loadRequestRef.current) return;
          setPreferences(settings.notificationPreferences);
        } catch {
          // Preferences are secondary; the feed still works without them.
        }
      } catch (err) {
        if (requestId !== loadRequestRef.current) return;
        setError(errorText(err, t));
      } finally {
        if (requestId === loadRequestRef.current) setLoading(false);
      }
    },
    [readFilter, categoryParam, period, t],
  );

  useEffect(() => {
    load(page);
  }, [load, page]);

  const counts = useMemo(() => {
    if (meta?.categories) return meta.categories;
    const next = {
      all: notifications.length,
      urgent: 0,
      orders: 0,
      finance: 0,
      verification: 0,
      system: 0,
    };
    notifications.forEach((item) => {
      const visual = visualFor(item);
      next[visual.category] += 1;
      if (item.isUrgent) next.urgent += 1;
    });
    return next;
  }, [meta, notifications]);

  const unread = useMemo(() => {
    if (typeof meta?.unread === "number") return meta.unread;
    return notifications.filter((item) => !item.isRead).length;
  }, [meta, notifications]);

  const groups = useMemo(() => {
    const buckets = { today: [], yesterday: [], earlier: [] };
    notifications.forEach((item) => {
      buckets[bucketFor(item.createdAt)].push(item);
    });
    return ["today", "yesterday", "earlier"]
      .map((key) => ({ key, items: buckets[key] }))
      .filter((group) => group.items.length > 0);
  }, [notifications]);

  const activeFilters = useMemo(() => {
    const items = [];
    if (readFilter === "read") {
      items.push({
        key: "read",
        label: t("provider.notifications.readOnly"),
        clear: () => {
          setReadFilter("all");
          setPage(1);
        },
      });
    }
    categories.forEach((category) => {
      items.push({
        key: `category-${category}`,
        label:
          category === "urgent"
            ? t("common.notif.urgent")
            : categoryLabel(t, category),
        clear: () => {
          setCategories((current) =>
            current.filter((item) => item !== category),
          );
          setPage(1);
        },
      });
    });
    if (period !== "all") {
      items.push({
        key: "period",
        label: t(`provider.notifications.${period}`),
        clear: () => {
          setPeriod("all");
          setPage(1);
        },
      });
    }
    return items;
  }, [readFilter, categories, period, t]);

  const adjustProfileUnread = (delta) => {
    setProfile((current) =>
      current
        ? {
            ...current,
            unReadNotifications: Math.max(
              0,
              (Number(current.unReadNotifications) || 0) + delta,
            ),
          }
        : current,
    );
  };

  const markAll = async () => {
    const previousUnreadIds = notifications
      .filter((item) => !item.isRead)
      .map((item) => item.id);
    try {
      await markAllNotificationsAsRead();
      adjustProfileUnread(-(Number(unread) || 0));
      await load(page);
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      setUndoMarkAll(previousUnreadIds);
      undoTimerRef.current = window.setTimeout(
        () => setUndoMarkAll(null),
        10000,
      );
      showSnack(t("provider.notifications.allRead"));
    } catch (err) {
      showSnack(errorText(err, t), "error");
    }
  };

  const undoMarkAllRead = async () => {
    if (!undoMarkAll?.length) return;
    try {
      await markNotifications(undoMarkAll, "unread");
      adjustProfileUnread(undoMarkAll.length);
      setUndoMarkAll(null);
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      await load(page);
      showSnack(
        t("provider.notifications.allReadUndone", "Unread notifications restored."),
      );
    } catch (err) {
      showSnack(errorText(err, t), "error");
    }
  };

  const setReadState = async (notification, isRead) => {
    setMarkingId(notification.id);
    try {
      await markNotifications([notification.id], isRead ? "read" : "unread");
      const removing =
        readFilter === "unread" && isRead && notifications.length === 1;
      setNotifications((rows) => {
        if (readFilter === "unread" && isRead) {
          return rows.filter((row) => row.id !== notification.id);
        }
        return rows.map((row) =>
          row.id === notification.id ? { ...row, isRead } : row,
        );
      });
      if (removing && page > 1) setPage(page - 1);
      setMeta((current) => {
        if (typeof current?.unread !== "number") return current;
        return {
          ...current,
          unread: Math.max(0, current.unread + (isRead ? -1 : 1)),
        };
      });
      adjustProfileUnread(isRead ? -1 : 1);
      return true;
    } catch (err) {
      showSnack(errorText(err, t), "error");
      return false;
    } finally {
      setMarkingId(null);
    }
  };

  const toggleRead = (notification) => {
    setReadState(notification, !notification.isRead);
  };

  const toggleDetails = (id) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openNotification = async (notification) => {
    const link = notificationTarget(notification);
    if (link) {
      if (!notification.isRead) await setReadState(notification, true);
      if (isExternalHttpUrl(link)) {
        window.open(link, "_blank", "noopener,noreferrer");
      } else {
        navigate(link);
      }
      return;
    }
    if (Array.isArray(notification.details) && notification.details.length) {
      toggleDetails(notification.id);
      return;
    }
    if (!notification.isRead) await setReadState(notification, true);
  };

  const runAction = async (event, notification, action) => {
    event.preventDefault();
    event.stopPropagation();
    if (!notification.isRead) await setReadState(notification, true);
    const link = safeNotificationUrl(action.link);
    if (!link) return;
    if (action.external || isExternalHttpUrl(link)) {
      window.open(link, "_blank", "noopener,noreferrer");
    } else {
      navigate(link);
    }
  };

  const togglePreference = async (key) => {
    if (!preferences) return;
    const next = { ...preferences, [key]: !preferences[key] };
    setPreferences(next);
    setSavingPrefs(true);
    try {
      const settings = await updateProviderSettings({
        notificationPreferences: next,
      });
      setPreferences(settings.notificationPreferences);
    } catch (err) {
      showSnack(errorText(err, t), "error");
      setPreferences(preferences);
    } finally {
      setSavingPrefs(false);
    }
  };

  const resetAllFilters = () => {
    setReadFilter("all");
    setCategories([]);
    setPeriod("all");
    setPage(1);
  };

  const periodOptions = [
    { value: "all", label: t("provider.notifications.allTime") },
    { value: "today", label: t("provider.notifications.today") },
    { value: "yesterday", label: t("provider.notifications.yesterday") },
    { value: "earlier", label: t("provider.notifications.earlier") },
  ];

  const categoryOptions = [
    { value: "", label: t("provider.common.all"), count: counts.all },
    {
      value: "urgent",
      label: t("common.notif.urgent"),
      count: counts.urgent,
    },
    ...CATEGORY_ORDER.map((category) => ({
      value: category,
      label: categoryLabel(t, category),
      count: counts[category],
    })),
  ];

  return (
    <div className="ga-page-enter" style={{ textAlign: "left" }}>
      {snack}
      <PageHeader
        title={t("provider.nav.notifications")}
        subtitle={t("provider.notifications.subtitle")}
        actions={
          <>
            <Badge tone={unread > 0 ? "red" : "gray"}>
              {t("provider.notifications.unreadCount", { count: unread })}
            </Badge>
            <Button
              variant="secondary"
              icon={Settings2}
              onClick={() => setPrefsOpen(true)}
            >
              {t("provider.notifications.preferences")}
            </Button>
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={loading}
              onClick={() => load(page)}
              aria-label={t("provider.common.refresh")}
            >
              {t("provider.common.refresh")}
            </Button>
            <Button
              icon={CheckCheck}
              onClick={markAll}
              disabled={unread === 0}
            >
              {t("provider.notifications.markAll")}
            </Button>
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      {undoMarkAll && (
        <div
          role="status"
          aria-live="polite"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
            flexWrap: "wrap",
            border: `1px solid ${C.border}`,
            background: C.white,
            borderRadius: "10px",
            padding: "9px 12px",
            marginBottom: "12px",
            fontSize: "13px",
            color: C.text,
          }}
        >
          <span>
            {t(
              "provider.notifications.markAllDone",
              "Notifications marked as read.",
            )}
          </span>
          <Button
            variant="secondary"
            icon={Undo2}
            onClick={undoMarkAllRead}
            aria-label={t("provider.notifications.markAllUndo", "Undo")}
          >
            {t("provider.notifications.markAllUndo", "Undo")}
          </Button>
        </div>
      )}

      <FilterBar
        label={t("provider.notifications.filter")}
        style={{
          background: C.white,
          border: `1px solid ${C.border}`,
          borderRadius: "12px",
          marginBottom: "14px",
        }}
        actions={
          <span style={{ fontSize: "12px", color: C.muted }}>
            {t("provider.notifications.filteredCount", {
              count: meta.total ?? notifications.length,
            })}
          </span>
        }
      >
        <StatusTabs
          ariaLabel={t("provider.notifications.feed")}
          items={[
            {
              value: "unread",
              label: t("provider.common.unread"),
              count: unread,
            },
            { value: "all", label: t("provider.common.all") },
            {
              value: "read",
              label: t("provider.notifications.readOnly"),
            },
          ]}
          value={readFilter}
          onChange={(next) => {
            setReadFilter(next);
            setPage(1);
          }}
        />
        <Select
          aria-label={t("provider.notifications.categoryLabel")}
          value={categories.length === 1 ? categories[0] : ""}
          onChange={(event) => {
            const value = event.target.value;
            setCategories(value ? [value] : []);
            setPage(1);
          }}
          style={{ flex: "0 1 170px", minWidth: "140px" }}
        >
          {categoryOptions.map((option) => (
            <option key={option.value || "all"} value={option.value}>
              {option.label}
              {option.count !== undefined ? ` (${option.count})` : ""}
            </option>
          ))}
        </Select>
        <Select
          aria-label={t("provider.notifications.periodLabel")}
          value={period}
          onChange={(event) => {
            setPeriod(event.target.value);
            setPage(1);
          }}
          style={{ flex: "0 1 140px", minWidth: "120px" }}
        >
          {periodOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </FilterBar>

      {activeFilters.length > 0 && (
        <div className="ga-notif-active">
          <span className="ga-notif-active__label">
            {t("provider.notifications.activeFilters")}:
          </span>
          {activeFilters.map((item) => (
            <span key={item.key} className="ga-notif-active__pill">
              {item.label}
              <button
                type="button"
                onClick={item.clear}
                aria-label={t("provider.notifications.clearFilters")}
              >
                ×
              </button>
            </span>
          ))}
          <button
            type="button"
            className="ga-notif-active__clear"
            onClick={resetAllFilters}
          >
            {t("provider.notifications.clearFilters")}
          </button>
        </div>
      )}

      {loading ? (
        <Card>
          <Loading label={t("provider.notifications.loading")} />
        </Card>
      ) : notifications.length === 0 ? (
        <Card>
          <EmptyState
            title={
              activeFilters.length > 0
                ? t("provider.notifications.emptyFiltered")
                : t("provider.notifications.emptyTitle")
            }
            text={
              activeFilters.length > 0
                ? t("provider.notifications.emptyFilteredText")
                : t("provider.notifications.emptyText")
            }
            action={
              activeFilters.length > 0 ? (
                <Button variant="secondary" onClick={resetAllFilters}>
                  {t("provider.notifications.clearFilters")}
                </Button>
              ) : null
            }
          />
        </Card>
      ) : (
        groups.map((group) => (
          <section key={group.key}>
            <div className="ga-notif-section">
              {t(`provider.notifications.${group.key}`)}
            </div>
            <div style={{ display: "grid", gap: "6px" }}>
              {group.items.map((notification) => (
                <NotificationCard
                  key={notification.id}
                  notification={notification}
                  t={t}
                  expanded={expandedIds.has(notification.id)}
                  marking={markingId === notification.id}
                  onOpen={openNotification}
                  onToggleRead={toggleRead}
                  onToggleDetails={toggleDetails}
                  onAction={runAction}
                />
              ))}
            </div>
          </section>
        ))
      )}
      <Pagination
        page={meta.page || page}
        pages={
          meta.pages ||
          meta.totalPages ||
          Math.max(Math.ceil((meta.total || 0) / pageSize), 1)
        }
        loading={loading}
        onPrevious={() => setPage(Math.max((meta.page || page) - 1, 1))}
        onNext={() => setPage((meta.page || page) + 1)}
        style={{
          marginTop: "12px",
          border: `1px solid ${C.border}`,
          borderRadius: "9px",
          background: C.white,
        }}
      />

      <Modal
        open={prefsOpen}
        title={t("provider.pref.title")}
        subtitle={t("provider.notifications.preferencesHint")}
        onClose={() => setPrefsOpen(false)}
        width={520}
      >
        <div style={{ display: "grid", gap: "10px" }}>
          {PREFERENCE_ROWS.map((row) => {
            const enabled = Boolean(preferences?.[row.key]);
            return (
              <div
                key={row.key}
                style={{
                  display: "flex",
                  gap: "12px",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  paddingBottom: "10px",
                  borderBottom: `1px solid ${C.border}`,
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "13px", fontWeight: 600 }}>
                    {t(row.labelKey)}
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: C.muted,
                      lineHeight: 1.45,
                    }}
                  >
                    {t(row.hintKey)}
                  </div>
                </div>
                <Switch
                  checked={enabled}
                  label={t("provider.pref.toggle", {
                    label: t(row.labelKey),
                  })}
                  onChange={() => togglePreference(row.key)}
                  disabled={savingPrefs || !preferences}
                />
              </div>
            );
          })}
          <div style={{ fontSize: "12px", color: C.muted, lineHeight: 1.5 }}>
            {t("provider.pref.footer")}
          </div>
        </div>
      </Modal>
    </div>
  );
}
