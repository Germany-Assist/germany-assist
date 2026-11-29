import React, { useCallback, useEffect, useState } from "react";
import {
  UserCog,
  Bell,
  Globe2,
  CreditCard,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
  Smartphone,
  Laptop,
  KeyRound,
} from "lucide-react";
import { useProfile } from "../../../contexts/ProfileContext";
import {
  getProviderSettings,
  updateProviderSettings,
  updateProviderSecurity,
  changePassword,
} from "../../../api/providerPortalApi";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  Select,
  Field,
  Loading,
  ErrorBox,
  useSnack,
  errorText,
  C,
} from "../ui";

const SECTIONS = [
  { value: "account", label: "Account & Security", icon: UserCog },
  { value: "notifications", label: "Notifications", icon: Bell },
  { value: "billing", label: "Payment & Billing", icon: CreditCard },
  { value: "region", label: "Language & Region", icon: Globe2 },
];

const PREFERENCE_ROWS = [
  { key: "disputeAlerts", label: "Dispute alerts" },
  { key: "orderUpdates", label: "Order updates" },
  { key: "payoutNotifications", label: "Payout notifications" },
  { key: "verificationReminders", label: "Verification reminders" },
  { key: "clientMessages", label: "Client messages" },
  { key: "performanceReports", label: "Performance reports" },
];

const TIMEZONES = [
  "Europe/Berlin",
  "Europe/London",
  "Europe/Paris",
  "Asia/Dubai",
  "America/New_York",
  "UTC",
];

export default function Settings() {
  const { profile } = useProfile();
  const { snack, showSnack } = useSnack();
  const [section, setSection] = useState("account");
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ password: "", newPassword: "", confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [payout, setPayout] = useState({ bank: "", iban: "", holder: "" });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getProviderSettings();
      setSettings(data);
      setPayout({
        bank: data.payoutMethod?.bank || "",
        iban: data.payoutMethod?.iban || "",
        holder: data.payoutMethod?.holder || "",
      });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const savePrefs = async (nextPrefs) => {
    setSaving(true);
    try {
      const data = await updateProviderSettings({ notificationPreferences: nextPrefs });
      setSettings(data);
      showSnack("Notification preferences saved.");
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const saveRegion = async () => {
    setSaving(true);
    try {
      const data = await updateProviderSettings({
        language: settings.language,
        timezone: settings.timezone,
      });
      setSettings(data);
      showSnack("Region preferences saved.");
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const savePayout = async () => {
    setSaving(true);
    try {
      const data = await updateProviderSettings({ payoutMethod: payout });
      setSettings(data);
      showSnack("Payout details saved.");
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const updatePassword = async () => {
    if (!passwordForm.password || !passwordForm.newPassword) {
      showSnack("Fill in your current and new password.", "error");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirm) {
      showSnack("New passwords do not match.", "error");
      return;
    }
    setSaving(true);
    try {
      await changePassword({
        password: passwordForm.password,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ password: "", newPassword: "", confirm: "" });
      showSnack("Password updated.");
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const toggle2FA = async (nextEnabled, method = "authenticator") => {
    setSaving(true);
    try {
      const data = await updateProviderSecurity({
        twoFactorEnabled: nextEnabled,
        twoFactorMethod: nextEnabled ? method : "none",
      });
      setSettings(data);
      showSnack(nextEnabled ? "Two-factor authentication enabled." : "Two-factor authentication disabled.");
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading settings…" />;

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title="Settings"
        subtitle="Configure your account preferences, notifications, payout details and security."
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <div
        className="ga-grid-2"
        style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: "12px", alignItems: "start" }}
      >
        <Card style={{ padding: "8px" }}>
          {SECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setSection(item.value)}
                className="ga-btn ga-btn-ghost"
                style={{
                  width: "100%",
                  justifyContent: "flex-start",
                  padding: "9px 10px",
                  marginBottom: "2px",
                  background: section === item.value ? "rgba(2,76,238,0.07)" : "transparent",
                  color: section === item.value ? C.blue : C.muted,
                }}
              >
                <Icon size={14} />
                {item.label}
              </button>
            );
          })}
        </Card>

        <div style={{ display: "grid", gap: "12px" }}>
          {section === "account" && (
            <>
              <Card>
                <CardHeader title="Email address" subtitle="Used for login, notifications and invoices" />
                <div style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <div style={{ flex: 1, minWidth: "200px", fontSize: "13px", fontWeight: 500 }}>
                    {profile?.email}
                  </div>
                  <Badge tone={profile?.isVerified ? "green" : "warn"}>
                    {profile?.isVerified ? "Verified" : "Not verified"}
                  </Badge>
                </div>
              </Card>

              <Card>
                <CardHeader title="Change password" subtitle="Use at least 8 characters with uppercase, numbers and symbols." />
                <div style={{ padding: "14px 16px", display: "grid", gap: "10px", maxWidth: "460px" }}>
                  {[
                    { key: "password", label: "Current password" },
                    { key: "newPassword", label: "New password" },
                    { key: "confirm", label: "Confirm new password" },
                  ].map((row) => (
                    <Field key={row.key} label={row.label} required>
                      <div style={{ position: "relative" }}>
                        <Input
                          type={showPassword ? "text" : "password"}
                          value={passwordForm[row.key]}
                          onChange={(event) =>
                            setPasswordForm({ ...passwordForm, [row.key]: event.target.value })
                          }
                          style={{ paddingRight: "34px" }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label="Toggle password visibility"
                          style={{
                            position: "absolute",
                            right: "8px",
                            top: "50%",
                            transform: "translateY(-50%)",
                            border: "none",
                            background: "transparent",
                            color: C.muted,
                            cursor: "pointer",
                            display: "flex",
                          }}
                        >
                          {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </Field>
                  ))}
                  <div>
                    <Button icon={Lock} loading={saving} onClick={updatePassword}>
                      Update password
                    </Button>
                  </div>
                </div>
              </Card>

              <Card>
                <CardHeader
                  title="Two-factor authentication"
                  subtitle="An extra layer of security for your earnings and data."
                  actions={<Badge tone={settings?.twoFactorEnabled ? "green" : "warn"}>{settings?.twoFactorEnabled ? "Enabled" : "Not enabled"}</Badge>}
                />
                <div style={{ padding: "14px 16px", display: "grid", gap: "10px" }}>
                  <SecurityRow
                    icon={Smartphone}
                    title="Authenticator app (recommended)"
                    text="Use Google Authenticator or Authy."
                    enabled={settings?.twoFactorEnabled && settings?.twoFactorMethod === "authenticator"}
                    onToggle={() => toggle2FA(!(settings?.twoFactorEnabled && settings?.twoFactorMethod === "authenticator"), "authenticator")}
                    disabled={saving}
                  />
                  <SecurityRow
                    icon={KeyRound}
                    title="SMS verification"
                    text="Receive a code via text message."
                    enabled={settings?.twoFactorEnabled && settings?.twoFactorMethod === "sms"}
                    onToggle={() => toggle2FA(!(settings?.twoFactorEnabled && settings?.twoFactorMethod === "sms"), "sms")}
                    disabled={saving}
                  />
                </div>
              </Card>

              <Card>
                <CardHeader title="Active sessions" subtitle="Devices currently logged in to your account" />
                <div style={{ padding: "13px 16px", display: "grid", gap: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "9px", fontSize: "12px" }}>
                    <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: "rgba(5,150,105,0.10)", color: C.green, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Laptop size={14} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>This browser</div>
                      <div style={{ fontSize: "10.5px", color: C.muted }}>Active now</div>
                    </div>
                    <Badge tone="green">Current</Badge>
                  </div>
                </div>
              </Card>
            </>
          )}

          {section === "notifications" && (
            <Card>
              <CardHeader title="Notification preferences" subtitle="Choose what reaches your inbox" />
              <div style={{ padding: "14px 16px", display: "grid", gap: "12px" }}>
                {PREFERENCE_ROWS.map((row) => {
                  const enabled = Boolean(settings?.notificationPreferences?.[row.key]);
                  return (
                    <div key={row.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                      <span style={{ fontSize: "12.5px" }}>{row.label}</span>
                      <button
                        type="button"
                        aria-label={`Toggle ${row.label}`}
                        disabled={saving}
                        onClick={() =>
                          savePrefs({
                            ...settings.notificationPreferences,
                            [row.key]: !enabled,
                          })
                        }
                        style={{
                          width: "34px",
                          height: "19px",
                          borderRadius: "99px",
                          border: "none",
                          background: enabled ? C.blue : "rgba(107,114,128,0.28)",
                          cursor: "pointer",
                          position: "relative",
                          flexShrink: 0,
                          transition: "background 0.15s",
                        }}
                      >
                        <span
                          style={{
                            position: "absolute",
                            top: "2px",
                            left: enabled ? "17px" : "2px",
                            width: "15px",
                            height: "15px",
                            borderRadius: "50%",
                            background: "#fff",
                            transition: "left 0.15s",
                          }}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {section === "billing" && (
            <Card>
              <CardHeader title="Payout details" subtitle="Where your withdrawals are sent" />
              <div style={{ padding: "14px 16px", display: "grid", gap: "11px", maxWidth: "520px" }}>
                <Field label="Account holder">
                  <Input value={payout.holder} onChange={(event) => setPayout({ ...payout, holder: event.target.value })} placeholder="Full legal name" />
                </Field>
                <Field label="Bank name">
                  <Input value={payout.bank} onChange={(event) => setPayout({ ...payout, bank: event.target.value })} placeholder="e.g. Deutsche Bank" />
                </Field>
                <Field label="IBAN" hint="Stored securely and only used for payouts.">
                  <Input value={payout.iban} onChange={(event) => setPayout({ ...payout, iban: event.target.value })} placeholder="DE89 3704 0044 0532 0130 00" />
                </Field>
                <div>
                  <Button icon={Save} loading={saving} onClick={savePayout}>
                    Save payout details
                  </Button>
                </div>
                <div style={{ fontSize: "11px", color: C.muted }}>
                  Minimum withdrawal is €50. Processing takes 1–3 business days and withdrawals are free of charge.
                </div>
              </div>
            </Card>
          )}

          {section === "region" && (
            <Card>
              <CardHeader title="Language & region" subtitle="Used for dates, deadlines and scheduling" />
              <div style={{ padding: "14px 16px", display: "grid", gap: "11px", maxWidth: "460px" }}>
                <Field label="Interface language">
                  <Select
                    value={settings?.language || "en"}
                    onChange={(event) => setSettings({ ...settings, language: event.target.value })}
                  >
                    <option value="en">English</option>
                    <option value="de">Deutsch</option>
                    <option value="ar">العربية</option>
                  </Select>
                </Field>
                <Field label="Timezone">
                  <Select
                    value={settings?.timezone || "Europe/Berlin"}
                    onChange={(event) => setSettings({ ...settings, timezone: event.target.value })}
                  >
                    {TIMEZONES.map((timezone) => (
                      <option key={timezone} value={timezone}>
                        {timezone}
                      </option>
                    ))}
                  </Select>
                </Field>
                <div>
                  <Button icon={Save} loading={saving} onClick={saveRegion}>
                    Save preferences
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function SecurityRow({ icon: Icon, title, text, enabled, onToggle, disabled }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px" }}>
      <div style={{ width: "30px", height: "30px", borderRadius: "8px", background: C.soft, color: C.blue, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon size={14} />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600 }}>{title}</div>
        <div style={{ fontSize: "10.5px", color: C.muted }}>{text}</div>
      </div>
      <Button
        variant={enabled ? "secondary" : "primary"}
        onClick={onToggle}
        disabled={disabled}
        style={{ padding: "5px 10px", fontSize: "11px" }}
      >
        {enabled ? "Disable" : "Enable"}
      </Button>
    </div>
  );
}
