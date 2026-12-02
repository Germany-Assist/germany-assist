import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  CheckCheck,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  Info,
  Mail,
  MailOpen,
  Settings2,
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
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Tabs,
  EmptyState,
  Loading,
  ErrorBox,
  timeAgo,
  useSnack,
  errorText,
  C,
} from "../ui";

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

const TARGET_LABEL_KEYS = {
  order: "provider.notifications.openOrder",
  service: "provider.notifications.openService",
  dispute: "provider.notifications.openDispute",
  message: "provider.notifications.openMessage",
  finance: "provider.notifications.openFinance",
  verification: "provider.notifications.openVerification",
};

function safeLink(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const link = value.trim();
  if (link.startsWith("/") && !link.startsWith("//")) return link;
  if (/^https?:\/\//i.test(link)) return link;
  return null;
}

function notificationTarget(notification) {
  return safeLink(notification.link) || safeLink(notification.url) || null;
}

function notificationTargetType(notification, link) {
  if (notification.linkType) return notification.linkType;
  if (!link) return null;
  if (link.includes("/orders")) return "order";
  if (link.includes("/disputes")) return "dispute";
  if (link.includes("/messages")) return "message";
  if (link.includes("/finance")) return "finance";
  if (link.includes("/verification")) return "verification";
  if (link.includes("/service")) return "service";
  return null;
}

function iconFor(type) {
  switch (type) {
    case "alert":
      return { Icon: AlertTriangle, tone: C.red, bg: "rgba(220,38,38,0.08)" };
    case "warning":
      return { Icon: AlertTriangle, tone: C.warn, bg: "rgba(217,119,6,0.10)" };
    case "system":
      return { Icon: ShieldCheck, tone: C.blue, bg: "rgba(10, 10, 10,0.08)" };
    default:
      return { Icon: Info, tone: C.blue, bg: "rgba(10, 10, 10,0.08)" };
  }
}

export default function SPNotifications() {
  const t = useT();
  const navigate = useNavigate();
  const { snack, showSnack } = useSnack();
  const [notifications, setNotifications] = useState([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [tab, setTab] = useState("unread");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [preferences, setPreferences] = useState(null);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [notificationData, settings] = await Promise.all([
        getNotifications({
          isRead: tab === "unread" ? "false" : "all",
          limit: 50,
        }),
        getProviderSettings(),
      ]);
      setNotifications(notificationData.notifications || []);
      setMeta(notificationData.meta || { total: 0, pages: 1 });
      setPreferences(settings.notificationPreferences);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [tab, t]);

  useEffect(() => {
    load();
  }, [load]);

  const unread = notifications.filter((item) => !item.isRead).length;
  const enabledPrefCount = preferences
    ? PREFERENCE_ROWS.filter((row) => preferences[row.key]).length
    : 0;

  const markAll = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((rows) =>
        tab === "unread"
          ? []
          : rows.map((row) => ({ ...row, isRead: true })),
      );
      showSnack(t("provider.notifications.allRead"));
    } catch (err) {
      showSnack(errorText(err, t), "error");
    }
  };

  const setReadState = async (notification, isRead) => {
    try {
      await markNotifications([notification.id], isRead ? "read" : "unread");
      setNotifications((rows) => {
        if (tab === "unread" && isRead) {
          return rows.filter((row) => row.id !== notification.id);
        }
        return rows.map((row) =>
          row.id === notification.id ? { ...row, isRead } : row,
        );
      });
      return true;
    } catch (err) {
      showSnack(errorText(err, t), "error");
      return false;
    }
  };

  const markOne = (notification) =>
    setReadState(notification, !notification.isRead);

  const openNotification = async (notification) => {
    const link = notificationTarget(notification);
    if (!link) {
      await markOne(notification);
      return;
    }
    if (!notification.isRead) {
      // Navigation should not be blocked by a failed read update.
      await setReadState(notification, true);
    }
    if (/^https?:\/\//i.test(link)) {
      window.open(link, "_blank", "noopener,noreferrer");
      return;
    }
    navigate(link);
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

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title={t("provider.nav.notifications")}
        subtitle={t("provider.notifications.subtitle")}
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              {t("provider.common.refresh")}
            </Button>
            <Button icon={CheckCheck} onClick={markAll} disabled={unread === 0}>
              {t("provider.notifications.markAll")}
            </Button>
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <div
        className="ga-grid-2"
        style={{
          display: "grid",
          gridTemplateColumns: "1.5fr 1fr",
          gap: "12px",
        }}
      >
        <Card>
          <CardHeader
            title={t("provider.notifications.feed")}
            subtitle={t("provider.notifications.feedHint", {
              unread,
              total: meta.total || notifications.length,
            })}
          />
          <div style={{ padding: "10px 14px 0" }}>
            <Tabs
              items={[
                {
                  value: "unread",
                  label: t("provider.common.unread"),
                  count: unread,
                },
                { value: "all", label: t("provider.common.all") },
              ]}
              value={tab}
              onChange={setTab}
            />
          </div>
          {loading ? (
            <Loading label={t("provider.notifications.loading")} />
          ) : notifications.length === 0 ? (
            <EmptyState
              title={t("home.allCaughtUp")}
              text={t("provider.notifications.emptyText")}
            />
          ) : (
            <div
              style={{ maxHeight: "540px", overflowY: "auto" }}
              className="ga-scroll"
            >
              {notifications.map((notification) => {
                const { Icon, tone, bg } = iconFor(notification.type);
                const link = notificationTarget(notification);
                const linkType = notificationTargetType(notification, link);
                const targetLabelKey =
                  TARGET_LABEL_KEYS[linkType] ||
                  "provider.notifications.open";
                const markLabelKey = notification.isRead
                  ? "provider.notifications.markUnread"
                  : "provider.notifications.markRead";
                return (
                  <div
                    key={notification.id}
                    className="ga-notification-row"
                    data-unread={!notification.isRead}
                  >
                    <button
                      type="button"
                      onClick={() => openNotification(notification)}
                      style={{
                        flex: 1,
                        display: "flex",
                        gap: "10px",
                        minWidth: 0,
                        textAlign: "left",
                        padding: "11px 8px 11px 14px",
                        background: "transparent",
                        border: "none",
                        cursor: link ? "pointer" : "default",
                        fontFamily: "Inter, sans-serif",
                      }}
                    >
                      <div
                        style={{
                          width: "30px",
                          height: "30px",
                          borderRadius: "8px",
                          background: bg,
                          color: tone,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <Icon size={14} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: "12.5px",
                            color: C.text,
                            fontWeight: notification.isRead ? 400 : 600,
                            lineHeight: 1.45,
                          }}
                        >
                          {notification.message}
                        </div>
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            marginTop: "4px",
                            alignItems: "center",
                            flexWrap: "wrap",
                          }}
                        >
                          <span style={{ fontSize: "10.5px", color: C.muted }}>
                            {timeAgo(notification.createdAt, t)}
                          </span>
                          <Badge tone="gray">
                            {notification.type || "info"}
                          </Badge>
                          {!notification.isRead && (
                            <Badge tone="blue">
                              {t("provider.common.unread")}
                            </Badge>
                          )}
                        </div>
                        {link && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "3px",
                              marginTop: "6px",
                              fontSize: "11px",
                              fontWeight: 600,
                              color: C.blue,
                            }}
                          >
                            {t(targetLabelKey)}
                            <ArrowUpRight size={12} aria-hidden="true" />
                          </span>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => markOne(notification)}
                      aria-label={t(markLabelKey)}
                      title={t(markLabelKey)}
                      style={{
                        alignSelf: "center",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "30px",
                        height: "30px",
                        margin: "0 8px",
                        borderRadius: "8px",
                        border: `1px solid ${C.border}`,
                        background: "#fff",
                        color: C.muted,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      {notification.isRead ? (
                        <Mail size={13} />
                      ) : (
                        <MailOpen size={13} />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title={t("provider.pref.title")}
            subtitle={t("provider.pref.subtitle")}
            actions={
              savingPrefs ? (
                <Badge tone="blue">{t("provider.common.saving")}</Badge>
              ) : null
            }
          />
          <div
            style={{ padding: "10px 16px 16px", display: "grid", gap: "12px" }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "6px 10px",
                alignItems: "center",
                justifyContent: "space-between",
                background: C.light,
                border: `1px solid ${C.border}`,
                borderRadius: "8px",
                padding: "9px 11px",
              }}
            >
              <span style={{ fontSize: "11px", color: C.muted, lineHeight: 1.5 }}>
                {t("provider.pref.behaviour")}
              </span>
              <Badge tone="gray">
                {t("provider.pref.enabledSummary", {
                  enabled: enabledPrefCount,
                  total: PREFERENCE_ROWS.length,
                })}
              </Badge>
            </div>
            {PREFERENCE_ROWS.map((row) => {
              const enabled = Boolean(preferences?.[row.key]);
              return (
                <div
                  key={row.key}
                  style={{
                    display: "flex",
                    gap: "10px",
                    alignItems: "flex-start",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "12.5px", fontWeight: 600 }}>
                      {t(row.labelKey)}
                    </div>
                    <div
                      style={{
                        fontSize: "11px",
                        color: C.muted,
                        lineHeight: 1.45,
                      }}
                    >
                      {t(row.hintKey)}
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "7px",
                      flexShrink: 0,
                      paddingTop: "1px",
                    }}
                  >
                    <Badge tone={enabled ? "green" : "gray"}>
                      {t(enabled ? "provider.pref.on" : "provider.pref.off")}
                    </Badge>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={t("provider.pref.toggle", {
                        label: t(row.labelKey),
                      })}
                      onClick={() => togglePreference(row.key)}
                      disabled={savingPrefs}
                      style={{
                        width: "32px",
                        height: "18px",
                        borderRadius: "99px",
                        border: "none",
                        background: enabled
                          ? C.green
                          : "rgba(107,114,128,0.28)",
                        cursor: savingPrefs ? "not-allowed" : "pointer",
                        position: "relative",
                        flexShrink: 0,
                        transition: "background 0.15s",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: "2px",
                          left: enabled ? "16px" : "2px",
                          width: "14px",
                          height: "14px",
                          borderRadius: "50%",
                          background: "#fff",
                          transition: "left 0.15s",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                        }}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
            <div
              style={{
                display: "flex",
                gap: "7px",
                alignItems: "flex-start",
                background: C.light,
                border: `1px solid ${C.border}`,
                borderRadius: "8px",
                padding: "9px 11px",
                fontSize: "11px",
                color: C.muted,
              }}
            >
              <Settings2
                size={13}
                color={C.blue}
                style={{ flexShrink: 0, marginTop: "1px" }}
              />
              {t("provider.pref.footer")}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
