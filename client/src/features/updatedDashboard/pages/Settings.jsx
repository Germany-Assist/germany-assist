import React, { useCallback, useEffect, useState } from "react";
import {
  UserCog,
  Bell,
  Globe2,
  CreditCard,
  Lock,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
  Smartphone,
  ShieldCheck,
  Copy,
  Check,
  KeyRound,
} from "lucide-react";
import { useProfile } from "../../../contexts/ProfileContext";
import { useLanguage } from "../../../i18n";
import {
  getProviderSettings,
  updateProviderSettings,
  setupProvider2fa,
  enableProvider2fa,
  disableProvider2fa,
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
  isUnavailableError,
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
  const { language, setLanguage } = useLanguage();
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

  const saveRegion = async (nextLanguage = language, nextTimezone = settings?.timezone) => {
    setSaving(true);
    try {
      const data = await updateProviderSettings({
        language: nextLanguage,
        timezone: nextTimezone || "Europe/Berlin",
      });
      setSettings(data);
      showSnack("Region preferences saved.");
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const changeLanguage = async (code) => {
    setLanguage(code);
    await saveRegion(code, settings?.timezone);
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

              <TwoFactorCard
                settings={settings}
                onUpdated={(nextSettings) => {
                  if (nextSettings) setSettings(nextSettings);
                  else load();
                }}
                showSnack={showSnack}
              />

              <Card>
                <CardHeader
                  title="Active sessions"
                  subtitle="Session management is not exposed by the provider API yet."
                />
                <div style={{ padding: "13px 16px", display: "flex", gap: "9px", alignItems: "flex-start", fontSize: "12px", color: C.muted, lineHeight: 1.55 }}>
                  <ShieldCheck size={15} color={C.blue} style={{ flexShrink: 0, marginTop: "1px" }} />
                  <span>
                    Session management coming soon. We will not display invented devices or
                    locations here. To sign out everywhere, change your password.
                  </span>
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
                            ...(settings?.notificationPreferences || {}),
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
                <Field label="Interface language" hint="Changes the interface language immediately.">
                  <Select
                    value={language}
                    onChange={(event) => changeLanguage(event.target.value)}
                    disabled={saving}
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
                  <Button
                    icon={Save}
                    loading={saving}
                    onClick={() => saveRegion(language, settings?.timezone)}
                  >
                    Save timezone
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

function TwoFactorCard({ settings, onUpdated, showSnack }) {
  const enabled = Boolean(settings?.twoFactorEnabled);
  const method = settings?.twoFactorMethod || "none";
  const [phase, setPhase] = useState("idle");
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notAvailable, setNotAvailable] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [copied, setCopied] = useState("");

  const reset = () => {
    setPhase("idle");
    setSetup(null);
    setCode("");
    setError("");
  };

  const copy = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      showSnack?.("Could not copy to the clipboard.", "error");
    }
  };

  const startSetup = async () => {
    setBusy(true);
    setError("");
    setNotAvailable(false);
    try {
      const data = await setupProvider2fa();
      if (!data?.secret || !data?.otpauthUrl) {
        setNotAvailable(true);
        return;
      }
      setSetup(data);
      setPhase("setup");
    } catch (err) {
      if (isUnavailableError(err)) setNotAvailable(true);
      else setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const confirmEnable = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await enableProvider2fa(code.trim());
      const codes = data?.recoveryCodes || data?.recovery_codes || data?.codes || [];
      setRecoveryCodes(Array.isArray(codes) ? codes : String(codes).split(",").filter(Boolean));
      setPhase("done");
      setCode("");
      onUpdated?.({ ...settings, twoFactorEnabled: true, twoFactorMethod: "authenticator" });
    } catch (err) {
      if (isUnavailableError(err)) setNotAvailable(true);
      else setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const confirmDisable = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await disableProvider2fa(code.trim());
      setCode("");
      setPhase("idle");
      showSnack?.("Two-factor authentication disabled.");
      onUpdated?.({ ...settings, twoFactorEnabled: false, twoFactorMethod: "none" });
    } catch (err) {
      if (isUnavailableError(err)) setNotAvailable(true);
      else setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title="Two-factor authentication"
        subtitle="Authenticator app (TOTP). Enable it to protect your earnings and client data."
        actions={
          <Badge tone={enabled ? "green" : notAvailable ? "gray" : "warn"}>
            {enabled ? "Enabled" : notAvailable ? "Not available" : "Not enabled"}
          </Badge>
        }
      />
      <div style={{ padding: "14px 16px", display: "grid", gap: "11px", maxWidth: "560px" }}>
        <ErrorBox>{error}</ErrorBox>

        {notAvailable ? (
          <div
            style={{
              display: "flex",
              gap: "9px",
              alignItems: "flex-start",
              background: "rgba(107,114,128,0.07)",
              border: `1px solid ${C.border}`,
              borderRadius: "8px",
              padding: "10px 12px",
              fontSize: "12px",
              color: C.muted,
              lineHeight: 1.55,
            }}
          >
            <KeyRound size={15} style={{ flexShrink: 0, marginTop: "1px" }} />
            <span>
              Authenticator setup is not available on this server yet. The provider
              security API does not expose TOTP enrolment, so no toggle is shown. Your
              account is not claiming to be protected by 2FA.
            </span>
          </div>
        ) : enabled ? (
          <>
            <div
              style={{
                display: "flex",
                gap: "9px",
                alignItems: "center",
                background: "rgba(5,150,105,0.07)",
                border: "1px solid rgba(5,150,105,0.18)",
                borderRadius: "8px",
                padding: "10px 12px",
                fontSize: "12px",
                color: C.green,
              }}
            >
              <ShieldCheck size={15} />
              <span>
                Two-factor authentication is enabled
                {method && method !== "none" ? ` (${method}).` : "."}
              </span>
            </div>
            {phase === "disable" ? (
              <div style={{ display: "grid", gap: "9px" }}>
                <Field label="6-digit code" required hint="Enter the current code from your authenticator app.">
                  <Input
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                    data-autofocus
                  />
                </Field>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <Button variant="danger" loading={busy} onClick={confirmDisable}>
                    Disable 2FA
                  </Button>
                  <Button variant="secondary" onClick={reset}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="secondary" onClick={() => setPhase("disable")}>
                Disable two-factor authentication
              </Button>
            )}
          </>
        ) : phase === "idle" ? (
          <>
            <div style={{ fontSize: "12px", color: C.muted, lineHeight: 1.6 }}>
              Use any TOTP authenticator app (Google Authenticator, Authy, 1Password).
              We will show you a setup secret and an otpauth link — no external QR
              service is used.
            </div>
            <Button icon={Smartphone} loading={busy} onClick={startSetup}>
              Set up authenticator app
            </Button>
          </>
        ) : null}

        {phase === "setup" && setup && (
          <div style={{ display: "grid", gap: "10px" }}>
            <div
              style={{
                background: C.light,
                border: `1px solid ${C.border}`,
                borderRadius: "8px",
                padding: "10px 12px",
                display: "grid",
                gap: "7px",
              }}
            >
              <div style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: C.muted }}>
                Setup secret
              </div>
              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                <code
                  style={{
                    fontFamily: "monospace",
                    fontSize: "12.5px",
                    wordBreak: "break-all",
                    background: "#fff",
                    border: `1px solid ${C.border}`,
                    borderRadius: "6px",
                    padding: "6px 8px",
                    flex: 1,
                    minWidth: "180px",
                  }}
                >
                  {setup.secret}
                </code>
                <Button
                  variant="secondary"
                  icon={copied === "secret" ? Check : Copy}
                  onClick={() => copy(setup.secret, "secret")}
                >
                  {copied === "secret" ? "Copied" : "Copy"}
                </Button>
              </div>
              <div style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: C.muted, marginTop: "2px" }}>
                otpauth URL
              </div>
              <code style={{ fontFamily: "monospace", fontSize: "10.5px", wordBreak: "break-all", color: C.muted }}>
                {setup.otpauthUrl}
              </code>
            </div>
            <Field label="6-digit code" required hint="Enter the code shown in your authenticator app after adding the secret.">
              <Input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                data-autofocus
              />
            </Field>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <Button loading={busy} onClick={confirmEnable}>
                Verify and enable
              </Button>
              <Button variant="secondary" onClick={reset}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {phase === "done" && (
          <div style={{ display: "grid", gap: "10px" }}>
            <div
              style={{
                background: "rgba(5,150,105,0.07)",
                border: "1px solid rgba(5,150,105,0.18)",
                borderRadius: "8px",
                padding: "10px 12px",
                fontSize: "12px",
                color: C.green,
              }}
            >
              Two-factor authentication is now enabled.
            </div>
            <div style={{ display: "grid", gap: "7px" }}>
              <div style={{ fontSize: "12px", fontWeight: 600 }}>
                Recovery codes
              </div>
              <div style={{ fontSize: "11.5px", color: C.muted, lineHeight: 1.55 }}>
                Store these somewhere safe. Each code can be used once if you lose
                access to your authenticator app.
              </div>
              {recoveryCodes.length === 0 ? (
                <div style={{ fontSize: "11.5px", color: C.warn }}>
                  The server did not return recovery codes. Keep access to your
                  authenticator app safe.
                </div>
              ) : (
                <>
                  <pre
                    style={{
                      margin: 0,
                      fontFamily: "monospace",
                      fontSize: "12px",
                      background: C.light,
                      border: `1px solid ${C.border}`,
                      borderRadius: "8px",
                      padding: "10px 12px",
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-all",
                    }}
                  >
                    {recoveryCodes.join("\n")}
                  </pre>
                  <div>
                    <Button
                      variant="secondary"
                      icon={copied === "recovery" ? Check : Copy}
                      onClick={() => copy(recoveryCodes.join("\n"), "recovery")}
                    >
                      {copied === "recovery" ? "Copied" : "Copy recovery codes"}
                    </Button>
                  </div>
                </>
              )}
            </div>
            <div>
              <Button onClick={reset}>Done</Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
