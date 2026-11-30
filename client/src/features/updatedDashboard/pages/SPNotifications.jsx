import React, { useCallback, useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  RefreshCw,
  AlertTriangle,
  Wallet,
  ShieldCheck,
  MessageSquare,
  Info,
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
  const { snack, showSnack } = useSnack();
  const [notifications, setNotifications] = useState([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [tab, setTab] = useState("all");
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

  const markAll = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((rows) => rows.map((row) => ({ ...row, isRead: true })));
      showSnack(t("provider.notifications.allRead"));
    } catch (err) {
      showSnack(errorText(err, t), "error");
    }
  };

  const markOne = async (notification) => {
    try {
      await markNotifications(
        [notification.id],
        notification.isRead ? "unread" : "read",
      );
      setNotifications((rows) =>
        rows.map((row) =>
          row.id === notification.id ? { ...row, isRead: !row.isRead } : row,
        ),
      );
    } catch (err) {
      showSnack(errorText(err, t), "error");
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
                { value: "all", label: t("provider.common.all") },
                {
                  value: "unread",
                  label: t("provider.common.unread"),
                  count: unread,
                },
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
                return (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={() => markOne(notification)}
                    className="ga-row"
                    style={{
                      display: "flex",
                      gap: "10px",
                      width: "100%",
                      textAlign: "left",
                      padding: "11px 14px",
                      background: notification.isRead
                        ? "#fff"
                        : "rgba(10, 10, 10,0.025)",
                      border: "none",
                      borderBottom: `1px solid rgba(10, 10, 10,0.06)`,
                      cursor: "pointer",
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
                        }}
                      >
                        <span style={{ fontSize: "10.5px", color: C.muted }}>
                          {timeAgo(notification.createdAt, t)}
                        </span>
                        <Badge tone="gray">{notification.type || "info"}</Badge>
                        {!notification.isRead && (
                          <Badge tone="blue">
                            {t("provider.common.unread")}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </button>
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
            {PREFERENCE_ROWS.map((row) => (
              <div
                key={row.key}
                style={{
                  display: "flex",
                  gap: "10px",
                  alignItems: "flex-start",
                }}
              >
                <button
                  type="button"
                  aria-label={t("provider.pref.toggle", {
                    label: t(row.labelKey),
                  })}
                  onClick={() => togglePreference(row.key)}
                  style={{
                    width: "32px",
                    height: "18px",
                    borderRadius: "99px",
                    border: "none",
                    background: preferences?.[row.key]
                      ? C.blue
                      : "rgba(107,114,128,0.28)",
                    cursor: "pointer",
                    position: "relative",
                    flexShrink: 0,
                    marginTop: "2px",
                    transition: "background 0.15s",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: "2px",
                      left: preferences?.[row.key] ? "16px" : "2px",
                      width: "14px",
                      height: "14px",
                      borderRadius: "50%",
                      background: "#fff",
                      transition: "left 0.15s",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                    }}
                  />
                </button>
                <div>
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
              </div>
            ))}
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
