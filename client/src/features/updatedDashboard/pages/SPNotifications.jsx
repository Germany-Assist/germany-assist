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
import { getProviderSettings, updateProviderSettings } from "../../../api/providerPortalApi";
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
  { key: "disputeAlerts", label: "Dispute alerts", hint: "Get notified immediately when a dispute is raised." },
  { key: "orderUpdates", label: "Order updates", hint: "New orders, approvals and status changes." },
  { key: "payoutNotifications", label: "Payout notifications", hint: "When payouts are processed or scheduled." },
  { key: "verificationReminders", label: "Verification reminders", hint: "Document expiry and re-upload requests." },
  { key: "clientMessages", label: "Client messages", hint: "New messages from your clients." },
  { key: "performanceReports", label: "Performance reports", hint: "Weekly summary of your service performance." },
];

function iconFor(type) {
  switch (type) {
    case "alert":
      return { Icon: AlertTriangle, tone: C.red, bg: "rgba(220,38,38,0.08)" };
    case "warning":
      return { Icon: AlertTriangle, tone: C.warn, bg: "rgba(217,119,6,0.10)" };
    case "system":
      return { Icon: ShieldCheck, tone: C.blue, bg: "rgba(2,76,238,0.08)" };
    default:
      return { Icon: Info, tone: C.blue, bg: "rgba(2,76,238,0.08)" };
  }
}

export default function SPNotifications() {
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
        getNotifications({ isRead: tab === "unread" ? "false" : "all", limit: 50 }),
        getProviderSettings(),
      ]);
      setNotifications(notificationData.notifications || []);
      setMeta(notificationData.meta || { total: 0, pages: 1 });
      setPreferences(settings.notificationPreferences);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const unread = notifications.filter((item) => !item.isRead).length;

  const markAll = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((rows) => rows.map((row) => ({ ...row, isRead: true })));
      showSnack("All notifications marked as read.");
    } catch (err) {
      showSnack(errorText(err), "error");
    }
  };

  const markOne = async (notification) => {
    try {
      await markNotifications([notification.id], notification.isRead ? "unread" : "read");
      setNotifications((rows) =>
        rows.map((row) =>
          row.id === notification.id ? { ...row, isRead: !row.isRead } : row,
        ),
      );
    } catch (err) {
      showSnack(errorText(err), "error");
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
      showSnack(errorText(err), "error");
      setPreferences(preferences);
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title="Notifications"
        subtitle="Stay on top of every order update, client message and payment event."
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              Refresh
            </Button>
            <Button icon={CheckCheck} onClick={markAll} disabled={unread === 0}>
              Mark all read
            </Button>
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <div
        className="ga-grid-2"
        style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "12px" }}
      >
        <Card>
          <CardHeader
            title="Notification feed"
            subtitle={`${unread} unread · ${meta.total || notifications.length} total`}
          />
          <div style={{ padding: "10px 14px 0" }}>
            <Tabs
              items={[
                { value: "all", label: "All" },
                { value: "unread", label: "Unread", count: unread },
              ]}
              value={tab}
              onChange={setTab}
            />
          </div>
          {loading ? (
            <Loading label="Loading notifications…" />
          ) : notifications.length === 0 ? (
            <EmptyState
              title="You're all caught up"
              text="Order updates, disputes and payment events will appear here."
            />
          ) : (
            <div style={{ maxHeight: "540px", overflowY: "auto" }} className="ga-scroll">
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
                      background: notification.isRead ? "#fff" : "rgba(2,76,238,0.025)",
                      border: "none",
                      borderBottom: `1px solid rgba(2,76,238,0.06)`,
                      cursor: "pointer",
                      fontFamily: "'Outfit', sans-serif",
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
                      <div style={{ display: "flex", gap: "8px", marginTop: "4px", alignItems: "center" }}>
                        <span style={{ fontSize: "10.5px", color: C.muted }}>
                          {timeAgo(notification.createdAt)}
                        </span>
                        <Badge tone="gray">{notification.type || "info"}</Badge>
                        {!notification.isRead && <Badge tone="blue">Unread</Badge>}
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
            title="Notification preferences"
            subtitle="Choose what reaches your inbox."
            actions={savingPrefs ? <Badge tone="blue">Saving…</Badge> : null}
          />
          <div style={{ padding: "10px 16px 16px", display: "grid", gap: "12px" }}>
            {PREFERENCE_ROWS.map((row) => (
              <div key={row.key} style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                <button
                  type="button"
                  aria-label={`Toggle ${row.label}`}
                  onClick={() => togglePreference(row.key)}
                  style={{
                    width: "32px",
                    height: "18px",
                    borderRadius: "99px",
                    border: "none",
                    background: preferences?.[row.key] ? C.blue : "rgba(107,114,128,0.28)",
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
                  <div style={{ fontSize: "12.5px", fontWeight: 600 }}>{row.label}</div>
                  <div style={{ fontSize: "11px", color: C.muted, lineHeight: 1.45 }}>{row.hint}</div>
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
              <Settings2 size={13} color={C.blue} style={{ flexShrink: 0, marginTop: "1px" }} />
              Preferences are saved automatically and apply to both in-app and email alerts.
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
