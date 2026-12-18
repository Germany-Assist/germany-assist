import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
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
import { useLanguage, useT } from "../../../i18n";
import { reconcileProviderLanguage } from "../providerLanguage";
import {
  getProviderSettings,
  updateProviderSettings,
  setupProvider2fa,
  enableProvider2fa,
  disableProvider2fa,
  changePassword,
} from "../../../api/providerPortalApi";
import {
  requestPasswordSetupCode,
  setupPassword,
} from "../../../api/authService";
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
  EmptyState,
  useSnack,
  errorText,
  isUnavailableError,
  C,
} from "../ui";
import NotificationPreferences, {
  PREFERENCE_ROWS,
  mergeNotificationPreferences,
} from "../../notifications/NotificationPreferences";

const SECTIONS = [
  { value: "account", labelKey: "provider.settings.account", icon: UserCog },
  {
    value: "notifications",
    labelKey: "provider.nav.notifications",
    icon: Bell,
  },
  { value: "billing", labelKey: "provider.settings.billing", icon: CreditCard },
  { value: "region", labelKey: "provider.settings.region", icon: Globe2 },
];
const SECTION_VALUES = new Set(SECTIONS.map((item) => item.value));

const TIMEZONES = [
  "Europe/Berlin",
  "Europe/London",
  "Europe/Paris",
  "Asia/Dubai",
  "America/New_York",
  "UTC",
];

export default function Settings() {
  const t = useT();
  const { profile, setProfile } = useProfile();
  const { language, setLanguage } = useLanguage();
  const { snack, showSnack } = useSnack();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const requestedSection =
    searchParams.get("section") || searchParams.get("tab");
  const section = SECTION_VALUES.has(requestedSection)
    ? requestedSection
    : "account";

  // Reporting is not a setting. Old bookmarks and guide links that still point
  // at ?section=report land on the canonical report page.
  useEffect(() => {
    if (requestedSection === "report") {
      navigate("/dashboard/report", { replace: true });
    }
  }, [requestedSection, navigate]);
  const setSection = (nextSection) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("tab");
    if (nextSection === "account") nextParams.delete("section");
    else nextParams.set("section", nextSection);
    setSearchParams(nextParams, { replace: true });
  };
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    password: "",
    newPassword: "",
    confirm: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [setupForm, setSetupForm] = useState({
    code: "",
    newPassword: "",
    confirm: "",
    totpCode: "",
  });
  const [setupErrors, setSetupErrors] = useState({});
  const [setupSaving, setSetupSaving] = useState(false);
  const [setupCodeState, setSetupCodeState] = useState({
    sending: false,
    sent: false,
    requiresTotp: false,
  });
  const [setupNotice, setSetupNotice] = useState(null);
  const [payout, setPayout] = useState({ bank: "", iban: "", holder: "" });
  const [savingKeys, setSavingKeys] = useState(() => new Set());
  const [prefFeedbackByKey, setPrefFeedbackByKey] = useState({});
  const settingsRef = useRef(null);
  const savingKeysRef = useRef(new Set());
  const prefSaveSeqRef = useRef(0);
  const prefTimersRef = useRef({});
  const mountedRef = useRef(true);
  const loadRequestRef = useRef(0);
  const hydratedLanguageRef = useRef(null);
  const explicitLanguageRef = useRef(false);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      Object.values(prefTimersRef.current).forEach((timer) =>
        window.clearTimeout(timer),
      );
      prefTimersRef.current = {};
    };
  }, []);

  const load = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    setLoading(true);
    setError("");
    try {
      const data = await getProviderSettings();
      if (requestId !== loadRequestRef.current) return;
      setSettings(data);
      setPayout({
        bank: data.payoutMethod?.bank || "",
        iban: data.payoutMethod?.iban || "",
        holder: data.payoutMethod?.holder || "",
      });
    } catch (err) {
      if (requestId !== loadRequestRef.current) return;
      setError(errorText(err, t));
    } finally {
      if (requestId === loadRequestRef.current) setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!settings) return;
    const saved = String(settings.language || "").toLowerCase();
    if (hydratedLanguageRef.current === saved) return;
    hydratedLanguageRef.current = saved;
    if (explicitLanguageRef.current) return;
    reconcileProviderLanguage(saved, language, setLanguage);
  }, [settings, language, setLanguage]);

  const clearPrefTimer = (key) => {
    const timer = prefTimersRef.current[key];
    if (timer) {
      window.clearTimeout(timer);
      delete prefTimersRef.current[key];
    }
  };

  const setPrefSaving = (key, isSaving) => {
    const next = new Set(savingKeysRef.current);
    if (isSaving) next.add(key);
    else next.delete(key);
    savingKeysRef.current = next;
    if (mountedRef.current) setSavingKeys(next);
  };

  const setPrefFeedbackForKey = (key, value) => {
    if (!mountedRef.current) return;
    setPrefFeedbackByKey((current) => {
      const next = { ...current };
      if (value === null) delete next[key];
      else next[key] = value;
      return next;
    });
  };

  const savePrefs = async (key, nextValue) => {
    const currentSettings = settingsRef.current || settings;
    const previousPrefs = mergeNotificationPreferences(
      currentSettings?.notificationPreferences,
    );
    const previousValue = Boolean(previousPrefs[key]);
    const nextPrefs = { ...previousPrefs, [key]: Boolean(nextValue) };
    const saveSeq = ++prefSaveSeqRef.current;

    clearPrefTimer(key);
    setPrefFeedbackForKey(key, null);

    if (currentSettings) {
      const optimistic = {
        ...currentSettings,
        notificationPreferences: nextPrefs,
      };
      settingsRef.current = optimistic;
      setSettings(optimistic);
    }
    setPrefSaving(key, true);

    try {
      const data = await updateProviderSettings({
        notificationPreferences: nextPrefs,
      });
      if (!mountedRef.current) return;
      if (saveSeq === prefSaveSeqRef.current) {
        const savedPrefs = mergeNotificationPreferences(
          data?.notificationPreferences || nextPrefs,
        );
        const latest = settingsRef.current || currentSettings || {};
        const nextSettings = {
          ...latest,
          ...(data && typeof data === "object" ? data : {}),
          notificationPreferences: savedPrefs,
        };
        settingsRef.current = nextSettings;
        setSettings(nextSettings);
      }
      setPrefFeedbackForKey(key, { tone: "saved" });
      clearPrefTimer(key);
      const timer = window.setTimeout(() => {
        delete prefTimersRef.current[key];
        setPrefFeedbackForKey(key, null);
      }, 2500);
      prefTimersRef.current[key] = timer;
    } catch (err) {
      if (!mountedRef.current) return;
      const latest = settingsRef.current || currentSettings;
      if (latest) {
        const currentPrefs = mergeNotificationPreferences(
          latest.notificationPreferences,
        );
        const reverted = {
          ...latest,
          notificationPreferences: {
            ...currentPrefs,
            [key]: previousValue,
          },
        };
        settingsRef.current = reverted;
        setSettings(reverted);
      }
      const message = errorText(err, t);
      setPrefFeedbackForKey(key, { tone: "error", message });
      showSnack(message, "error");
    } finally {
      setPrefSaving(key, false);
    }
  };

  const saveRegion = async (
    nextLanguage = language,
    nextTimezone = settings?.timezone,
  ) => {
    setSaving(true);
    try {
      const data = await updateProviderSettings({
        language: nextLanguage,
        timezone: nextTimezone || "Europe/Berlin",
      });
      setSettings(data);
      showSnack(t("provider.settings.regionSaved"));
      return true;
    } catch (err) {
      showSnack(errorText(err, t), "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const changeLanguage = async (code) => {
    explicitLanguageRef.current = true;
    const previous = language;
    setLanguage(code);
    const saved = await saveRegion(code, settings?.timezone);
    if (!saved) {
      setLanguage(previous);
      return;
    }
    hydratedLanguageRef.current = code;
  };

  const savePayout = async () => {
    setSaving(true);
    try {
      const data = await updateProviderSettings({ payoutMethod: payout });
      setSettings(data);
      showSnack(t("provider.settings.payoutSaved"));
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setSaving(false);
    }
  };

  const focusPasswordField = (field) => {
    window.setTimeout(() => {
      document.querySelector(`[name="${field}"]`)?.focus?.();
    }, 0);
  };

  // Server-side validation failures (HTTP 422) arrive as
  // response.data.message.errors = [{ path, msg, … }]. Map known paths onto
  // the current form's fields using the existing localized validation copy;
  // anything unmapped keeps the toast/notice fallback. Path-based only —
  // never match the English message text.
  const serverValidationErrors = (err, allowedPaths) => {
    if (err?.response?.status !== 422) return null;
    const items = err?.response?.data?.message?.errors;
    if (!Array.isArray(items)) return null;
    const copyByPath = {
      password: t(
        "provider.settings.passwordCurrentRequired",
        "Enter your current password.",
      ),
      newPassword: t(
        "provider.settings.passwordRequirements",
        "Use at least 8 characters with uppercase and lowercase letters, a number and a special character.",
      ),
      confirm: t("provider.settings.passwordMismatch"),
      code: t("auth.passwordSetup.codeRequired"),
      totpCode: t("auth.passwordSetup.totpRequired"),
    };
    const mapped = {};
    for (const item of items) {
      const path = item?.path;
      if (!allowedPaths.includes(path) || !copyByPath[path]) continue;
      if (!mapped[path]) mapped[path] = copyByPath[path];
    }
    return Object.keys(mapped).length > 0 ? mapped : null;
  };

  const validatePasswordForm = () => {
    const errors = {};
    if (!passwordForm.password) {
      errors.password = t(
        "provider.settings.passwordCurrentRequired",
        "Enter your current password.",
      );
    }
    if (!passwordForm.newPassword) {
      errors.newPassword = t(
        "provider.settings.passwordNewRequired",
        "Enter a new password.",
      );
    } else if (
      passwordForm.newPassword.length < 8 ||
      !/[A-Z]/.test(passwordForm.newPassword) ||
      !/[a-z]/.test(passwordForm.newPassword) ||
      !/[0-9]/.test(passwordForm.newPassword) ||
      !/[^a-zA-Z0-9]/.test(passwordForm.newPassword)
    ) {
      errors.newPassword = t(
        "provider.settings.passwordRequirements",
        "Use at least 8 characters with uppercase and lowercase letters, a number and a special character.",
      );
    }
    if (passwordForm.newPassword !== passwordForm.confirm) {
      errors.confirm = t("provider.settings.passwordMismatch");
    }
    return errors;
  };

  const updatePassword = async () => {
    const errors = validatePasswordForm();
    setPasswordErrors(errors);
    if (Object.keys(errors).length > 0) {
      focusPasswordField(
        ["password", "newPassword", "confirm"].find((key) => errors[key]),
      );
      return;
    }
    setSaving(true);
    setSetupNotice(null);
    try {
      await changePassword({
        password: passwordForm.password,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ password: "", newPassword: "", confirm: "" });
      setPasswordErrors({});
      showSnack(t("provider.settings.passwordUpdated"));
    } catch (err) {
      // Map stable error codes instead of matching English server text. A
      // wrong current password belongs beneath the current field — never
      // the confirm field and never a session-level notice.
      const code = err?.response?.data?.code;
      if (code === "INVALID_CURRENT_PASSWORD") {
        setPasswordErrors({
          password: t("provider.settings.currentPasswordWrong"),
        });
        focusPasswordField("password");
      } else if (code === "PASSWORD_SETUP_REQUIRED") {
        setProfile?.((current) =>
          current ? { ...current, hasPassword: false } : current,
        );
      } else {
        const validationErrors = serverValidationErrors(err, [
          "password",
          "newPassword",
          "confirm",
        ]);
        if (validationErrors) {
          setPasswordErrors(validationErrors);
          focusPasswordField(
            ["password", "newPassword", "confirm"].find(
              (key) => validationErrors[key],
            ),
          );
        } else {
          showSnack(errorText(err, t), "error");
        }
      }
    } finally {
      setSaving(false);
    }
  };

  // Only an explicit hasPassword === false switches this card to the
  // first-time setup form; undefined/true keeps the change form.
  const passwordSetupMode = profile?.hasPassword === false;

  const sendSetupCode = async () => {
    if (setupCodeState.sending || !profile?.email) return;
    setSetupCodeState((current) => ({ ...current, sending: true }));
    setSetupNotice(null);
    try {
      const result = await requestPasswordSetupCode({ locale: language });
      setSetupCodeState({
        sending: false,
        sent: true,
        requiresTotp: Boolean(result?.requiresTotp),
      });
      setSetupNotice({
        tone: "success",
        message: t("auth.passwordSetup.codeSent", { email: profile.email }),
      });
    } catch (err) {
      setSetupCodeState((current) => ({ ...current, sending: false }));
      setSetupNotice({ tone: "error", message: errorText(err, t) });
    }
  };

  const validateSetupForm = () => {
    const errors = {};
    if (!setupForm.code.trim()) {
      errors.code = t("auth.passwordSetup.codeRequired");
    }
    if (!setupForm.newPassword) {
      errors.newPassword = t(
        "provider.settings.passwordNewRequired",
        "Enter a new password.",
      );
    } else if (
      setupForm.newPassword.length < 8 ||
      !/[A-Z]/.test(setupForm.newPassword) ||
      !/[a-z]/.test(setupForm.newPassword) ||
      !/[0-9]/.test(setupForm.newPassword) ||
      !/[^a-zA-Z0-9]/.test(setupForm.newPassword)
    ) {
      errors.newPassword = t(
        "provider.settings.passwordRequirements",
        "Use at least 8 characters with uppercase and lowercase letters, a number and a special character.",
      );
    }
    if (setupForm.newPassword !== setupForm.confirm) {
      errors.confirm = t("provider.settings.passwordMismatch");
    }
    if (setupCodeState.requiresTotp && !setupForm.totpCode.trim()) {
      errors.totpCode = t("auth.passwordSetup.totpRequired");
    }
    return errors;
  };

  const submitPasswordSetup = async () => {
    const errors = validateSetupForm();
    setSetupErrors(errors);
    if (Object.keys(errors).length > 0) {
      focusPasswordField(
        ["code", "newPassword", "confirm", "totpCode"].find(
          (key) => errors[key],
        ),
      );
      return;
    }
    setSetupSaving(true);
    setSetupNotice(null);
    try {
      await setupPassword({
        code: setupForm.code.trim(),
        newPassword: setupForm.newPassword,
        ...(setupCodeState.requiresTotp
          ? { totpCode: setupForm.totpCode.trim() }
          : {}),
      });
      setSetupForm({ code: "", newPassword: "", confirm: "", totpCode: "" });
      setSetupErrors({});
      setSetupCodeState({ sending: false, sent: false, requiresTotp: false });
      setProfile?.((current) =>
        current ? { ...current, hasPassword: true } : current,
      );
      setSetupNotice({
        tone: "success",
        message: t("auth.passwordSetup.success"),
      });
    } catch (err) {
      const code = err?.response?.data?.code;
      if (code === "INVALID_PASSWORD_SETUP_CODE") {
        setSetupErrors({ code: t("auth.passwordSetup.codeInvalid") });
        focusPasswordField("code");
      } else if (code === "EXPIRED_PASSWORD_SETUP_CODE") {
        setSetupErrors({ code: t("auth.passwordSetup.codeExpired") });
        focusPasswordField("code");
      } else if (code === "TOTP_CODE_REQUIRED") {
        setSetupCodeState((current) => ({ ...current, requiresTotp: true }));
        setSetupErrors({ totpCode: t("auth.passwordSetup.totpRequired") });
        focusPasswordField("totpCode");
      } else if (code === "INVALID_TOTP_CODE") {
        setSetupErrors({ totpCode: t("auth.passwordSetup.totpInvalid") });
        focusPasswordField("totpCode");
      } else if (code === "PASSWORD_ALREADY_SET") {
        setProfile?.((current) =>
          current ? { ...current, hasPassword: true } : current,
        );
        showSnack(t("auth.passwordSetup.alreadySet"), "error");
      } else {
        const validationErrors = serverValidationErrors(err, [
          "code",
          "newPassword",
          "confirm",
          "totpCode",
        ]);
        if (validationErrors) {
          setSetupErrors(validationErrors);
          focusPasswordField(
            ["code", "newPassword", "confirm", "totpCode"].find(
              (key) => validationErrors[key],
            ),
          );
        } else {
          setSetupNotice({ tone: "error", message: errorText(err, t) });
        }
      }
    } finally {
      setSetupSaving(false);
    }
  };

  const clearSetupError = (key) => {
    setSetupErrors((current) => {
      if (!current[key]) return current;
      const updated = { ...current };
      delete updated[key];
      return updated;
    });
  };

  const renderSetupPasswordRow = ({ name, label, autoComplete }) => (
    <Field
      key={name}
      label={label}
      error={setupErrors[name]}
      required
    >
      <div style={{ position: "relative" }}>
        <Input
          name={name}
          type={showPassword ? "text" : "password"}
          autoComplete={autoComplete}
          value={setupForm[name]}
          onChange={(event) => {
            setSetupForm({ ...setupForm, [name]: event.target.value });
            clearSetupError(name);
          }}
          style={{ paddingRight: "44px" }}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={t("provider.settings.togglePassword")}
          style={{
            position: "absolute",
            insetInlineEnd: "2px",
            top: "50%",
            transform: "translateY(-50%)",
            width: "44px",
            height: "44px",
            border: "none",
            background: "transparent",
            color: C.muted,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </Field>
  );

  const mergedPreferences = mergeNotificationPreferences(
    settings?.notificationPreferences,
  );
  const enabledPrefCount = PREFERENCE_ROWS.filter((row) =>
    Boolean(mergedPreferences[row.key]),
  ).length;

  if (loading) return <Loading label={t("provider.settings.loading")} />;

  if (!settings && error) {
    return (
      <div className="ga-page-enter">
        {snack}
        <PageHeader
          title={t("provider.nav.settings")}
          subtitle={t("provider.settings.subtitle")}
        />
        <Card>
          <EmptyState
            title={t("provider.settings.loadErrorTitle")}
            text={error}
            action={
              <Button variant="secondary" icon={RefreshCw} onClick={load}>
                {t("common.retry")}
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="ga-page-enter">
      {snack}
      <PageHeader
        title={t("provider.nav.settings")}
        subtitle={t("provider.settings.subtitle")}
      />

      <ErrorBox>{error}</ErrorBox>

      <div
        className="ga-grid-2"
        style={{
          display: "grid",
          gridTemplateColumns: "220px 1fr",
          gap: "12px",
          alignItems: "start",
        }}
      >
        <Card style={{ padding: "8px" }}>
          {SECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setSection(item.value)}
                aria-pressed={section === item.value}
                className="ga-btn ga-btn-ghost"
                style={{
                  width: "100%",
                  justifyContent: "flex-start",
                  padding: "9px 10px",
                  marginBottom: "2px",
                  background:
                    section === item.value
                      ? "rgb(var(--paper-muted))"
                      : "transparent",
                  color: section === item.value ? C.blue : C.muted,
                }}
              >
                <Icon size={14} />
                {t(item.labelKey)}
              </button>
            );
          })}
        </Card>

        <div style={{ display: "grid", gap: "12px" }}>
          {section === "account" && (
            <>
              <Card>
                <CardHeader
                  title={t("provider.settings.loginEmail", "Login email")}
                  subtitle={t(
                    "provider.settings.loginEmailHint",
                    "Use this email to sign in. It is managed by your account and cannot be edited here; your public business email is edited on the Profile page.",
                  )}
                />
                <div
                  style={{
                    padding: "14px 16px",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      flex: 1,
                      minWidth: "200px",
                      fontSize: "13px",
                      fontWeight: 500,
                      wordBreak: "break-word",
                    }}
                  >
                    {profile?.email}
                  </div>
                  <Badge tone={profile?.isVerified ? "green" : "warn"}>
                    {profile?.isVerified
                      ? t("home.verified")
                      : t("provider.profile.notVerified")}
                  </Badge>
                </div>
              </Card>

              <Card>
                <CardHeader
                  title={
                    passwordSetupMode
                      ? t("auth.passwordSetup.title")
                      : t("provider.settings.changePassword")
                  }
                  subtitle={
                    passwordSetupMode
                      ? t("auth.passwordSetup.intro", {
                          email: profile?.email || "",
                        })
                      : t(
                          "provider.settings.passwordRequirements",
                          "Use at least 8 characters with uppercase and lowercase letters, a number and a special character.",
                        )
                  }
                />
                <div
                  style={{
                    padding: "14px 16px",
                    display: "grid",
                    gap: "10px",
                    maxWidth: "460px",
                  }}
                >
                  {setupNotice ? (
                    setupNotice.tone === "error" ? (
                      <ErrorBox>{setupNotice.message}</ErrorBox>
                    ) : (
                      <div
                        role="status"
                        style={{
                          display: "flex",
                          gap: "9px",
                          alignItems: "center",
                          background: "rgb(var(--c-emerald-50))",
                          border: "1px solid rgb(var(--c-emerald-200))",
                          borderRadius: "8px",
                          padding: "10px 12px",
                          fontSize: "12px",
                          color: C.green,
                        }}
                      >
                        <ShieldCheck size={15} aria-hidden="true" />
                        <span>{setupNotice.message}</span>
                      </div>
                    )
                  ) : null}

                  {passwordSetupMode ? (
                    <>
                      <div>
                        <Button
                          variant="secondary"
                          loading={setupCodeState.sending}
                          onClick={sendSetupCode}
                          disabled={!profile?.email}
                        >
                          {setupCodeState.sent
                            ? t("auth.passwordSetup.resendCode")
                            : t("auth.passwordSetup.sendCode")}
                        </Button>
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: C.muted,
                          lineHeight: 1.55,
                        }}
                      >
                        {t("auth.passwordSetup.codeHint")}
                      </div>
                      <Field
                        label={t("auth.passwordSetup.codeLabel")}
                        error={setupErrors.code}
                        required
                      >
                        <Input
                          name="code"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          value={setupForm.code}
                          onChange={(event) => {
                            setSetupForm({
                              ...setupForm,
                              code: event.target.value,
                            });
                            clearSetupError("code");
                          }}
                        />
                      </Field>
                      {renderSetupPasswordRow({
                        name: "newPassword",
                        label: t("auth.forgot.newPasswordLabel"),
                        autoComplete: "new-password",
                      })}
                      {renderSetupPasswordRow({
                        name: "confirm",
                        label: t("provider.settings.confirmNew"),
                        autoComplete: "new-password",
                      })}
                      {setupCodeState.requiresTotp ? (
                        <Field
                          label={t("auth.passwordSetup.totpLabel")}
                          hint={t("auth.passwordSetup.totpHint")}
                          error={setupErrors.totpCode}
                          required
                        >
                          <Input
                            name="totpCode"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            value={setupForm.totpCode}
                            onChange={(event) => {
                              setSetupForm({
                                ...setupForm,
                                totpCode: event.target.value,
                              });
                              clearSetupError("totpCode");
                            }}
                          />
                        </Field>
                      ) : null}
                      <div>
                        <Button
                          icon={Lock}
                          loading={setupSaving}
                          onClick={submitPasswordSetup}
                        >
                          {setupSaving
                            ? t("auth.passwordSetup.saving")
                            : t("auth.passwordSetup.submit")}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      {[
                        {
                          key: "password",
                          labelKey: "provider.settings.currentPassword",
                        },
                        {
                          key: "newPassword",
                          labelKey: "auth.forgot.newPasswordLabel",
                        },
                        {
                          key: "confirm",
                          labelKey: "provider.settings.confirmNew",
                        },
                      ].map((row) => (
                        <Field
                          key={row.key}
                          label={t(row.labelKey)}
                          error={passwordErrors[row.key]}
                          required
                        >
                          <div style={{ position: "relative" }}>
                            <Input
                              name={row.key}
                              type={showPassword ? "text" : "password"}
                              value={passwordForm[row.key]}
                              onChange={(event) => {
                                const next = {
                                  ...passwordForm,
                                  [row.key]: event.target.value,
                                };
                                setPasswordForm(next);
                                setPasswordErrors((current) => {
                                  if (!current[row.key]) return current;
                                  const updated = { ...current };
                                  delete updated[row.key];
                                  return updated;
                                });
                              }}
                              style={{ paddingRight: "44px" }}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              aria-label={t("provider.settings.togglePassword")}
                              style={{
                                position: "absolute",
                                insetInlineEnd: "2px",
                                top: "50%",
                                transform: "translateY(-50%)",
                                width: "44px",
                                height: "44px",
                                border: "none",
                                background: "transparent",
                                color: C.muted,
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              {showPassword ? (
                                <EyeOff size={16} />
                              ) : (
                                <Eye size={16} />
                              )}
                            </button>
                          </div>
                        </Field>
                      ))}
                      <div>
                        <Button
                          icon={Lock}
                          loading={saving}
                          onClick={updatePassword}
                        >
                          {t("provider.settings.updatePassword")}
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </Card>

              {profile?.role === "service_provider_root" ? (
                <TwoFactorCard
                  settings={settings}
                  onUpdated={(nextSettings) => {
                    if (nextSettings) setSettings(nextSettings);
                    else load();
                  }}
                  showSnack={showSnack}
                />
              ) : (
                <Card>
                  <CardHeader title={t("auth.2fa.title")} />
                  <div
                    style={{
                      padding: "14px 16px",
                      fontSize: "12px",
                      color: C.muted,
                      lineHeight: 1.55,
                    }}
                  >
                    {t(
                      "provider.settings.twoFactorOwnerOnly",
                      "Only the provider owner account can set up or disable two-factor authentication for this team.",
                    )}
                  </div>
                </Card>
              )}

            </>
          )}

          {section === "notifications" && (
            <Card>
              <CardHeader
                title={t("provider.pref.title")}
                subtitle={t("provider.pref.subtitleShort")}
                actions={
                  <Badge tone="gray">
                    {t("provider.pref.enabledSummary", {
                      enabled: enabledPrefCount,
                      total: PREFERENCE_ROWS.length,
                    })}
                  </Badge>
                }
              />
              <NotificationPreferences
                preferences={settings?.notificationPreferences}
                onToggle={(key, nextValue) => savePrefs(key, nextValue)}
                savingKeys={savingKeys}
                feedback={prefFeedbackByKey}
                t={t}
              />
            </Card>
          )}

          {section === "billing" && (
            <Card>
              <CardHeader
                title={t("provider.settings.payoutTitle")}
                subtitle={t("provider.settings.payoutHint")}
              />
              {profile?.role !== "service_provider_root" ? (
                <div
                  style={{
                    padding: "14px 16px",
                    fontSize: "12px",
                    color: C.muted,
                    lineHeight: 1.55,
                  }}
                >
                  {t(
                    "provider.settings.payoutOwnerOnly",
                    "Only the provider owner account can view or change payout details.",
                  )}
                </div>
              ) : (
              <div
                style={{
                  padding: "14px 16px",
                  display: "grid",
                  gap: "11px",
                  maxWidth: "520px",
                }}
              >
                <Field label={t("provider.settings.holder")}>
                  <Input
                    value={payout.holder}
                    onChange={(event) =>
                      setPayout({ ...payout, holder: event.target.value })
                    }
                    placeholder={t("provider.settings.holderPlaceholder")}
                  />
                </Field>
                <Field label={t("provider.settings.bank")}>
                  <Input
                    value={payout.bank}
                    onChange={(event) =>
                      setPayout({ ...payout, bank: event.target.value })
                    }
                    placeholder={t("provider.settings.bankPlaceholder")}
                  />
                </Field>
                <Field
                  label={t("provider.settings.iban")}
                  hint={t("provider.settings.ibanHint")}
                >
                  <Input
                    value={payout.iban}
                    onChange={(event) =>
                      setPayout({ ...payout, iban: event.target.value })
                    }
                    placeholder="DE89 3704 0044 0532 0130 00"
                  />
                </Field>
                <div>
                  <Button icon={Save} loading={saving} onClick={savePayout}>
                    {t("provider.settings.savePayout")}
                  </Button>
                </div>
                <div style={{ fontSize: "12px", color: C.muted }}>
                  {t("provider.settings.payoutNote")}
                </div>
              </div>
              )}
            </Card>
          )}

          {section === "region" && (
            <Card>
              <CardHeader
                title={t("provider.settings.regionTitle")}
                subtitle={t("provider.settings.regionHint")}
              />
              <div
                style={{
                  padding: "14px 16px",
                  display: "grid",
                  gap: "11px",
                  maxWidth: "460px",
                }}
              >
                <Field
                  label={t("provider.settings.interfaceLanguage")}
                  hint={t("provider.settings.languageHint")}
                >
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
                <Field
                  label={t("provider.settings.timezone")}
                  hint={t(
                    "provider.settings.timezoneHint",
                    "Used for schedules and deadlines. Profile and Settings share this saved timezone.",
                  )}
                >
                  <Select
                    value={settings?.timezone || "Europe/Berlin"}
                    onChange={(event) =>
                      setSettings({ ...settings, timezone: event.target.value })
                    }
                  >
                    {[
                      ...new Set([
                        ...TIMEZONES,
                        ...(settings?.timezone ? [settings.timezone] : []),
                      ]),
                    ].map((timezone) => (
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
                    {t("provider.settings.saveTimezone")}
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
  const t = useT();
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
      showSnack?.(t("provider.settings.copyClipboardFailed"), "error");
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
      else setError(errorText(err, t));
    } finally {
      setBusy(false);
    }
  };

  const confirmEnable = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setError(t("provider.settings.codeInvalid"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await enableProvider2fa(code.trim());
      const codes =
        data?.recoveryCodes || data?.recovery_codes || data?.codes || [];
      setRecoveryCodes(
        Array.isArray(codes) ? codes : String(codes).split(",").filter(Boolean),
      );
      setPhase("done");
      setCode("");
      onUpdated?.({
        ...settings,
        twoFactorEnabled: true,
        twoFactorMethod: "authenticator",
      });
    } catch (err) {
      if (isUnavailableError(err)) setNotAvailable(true);
      else setError(errorText(err, t));
    } finally {
      setBusy(false);
    }
  };

  const confirmDisable = async () => {
    const value = code.trim();
    const isCode = /^\d{6}$/.test(value);
    const isRecoveryCode = /^[A-Za-z0-9]{5}-[A-Za-z0-9]{5}$/.test(value);
    if (!isCode && !isRecoveryCode) {
      setError(
        t(
          "provider.settings.codeOrRecoveryInvalid",
          "Enter the 6-digit authenticator code or a recovery code like ABCDE-12345.",
        ),
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      await disableProvider2fa(value);
      setCode("");
      setPhase("idle");
      showSnack?.(t("provider.settings.twoFactorDisabled"));
      onUpdated?.({
        ...settings,
        twoFactorEnabled: false,
        twoFactorMethod: "none",
      });
    } catch (err) {
      if (isUnavailableError(err)) setNotAvailable(true);
      else setError(errorText(err, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title={t("auth.2fa.title")}
        subtitle={t("provider.settings.twoFactorHint")}
        actions={
          <Badge tone={enabled ? "green" : notAvailable ? "gray" : "warn"}>
            {enabled
              ? t("provider.settings.enabled")
              : notAvailable
                ? t("provider.settings.notAvailable")
                : t("provider.settings.notEnabled")}
          </Badge>
        }
      />
      <div
        style={{
          padding: "14px 16px",
          display: "grid",
          gap: "11px",
          maxWidth: "560px",
        }}
      >
        <ErrorBox>{error}</ErrorBox>

        {notAvailable ? (
          <div
            style={{
              display: "flex",
              gap: "9px",
              alignItems: "flex-start",
              background: C.light,
              border: `1px solid ${C.border}`,
              borderRadius: "8px",
              padding: "10px 12px",
              fontSize: "12px",
              color: C.muted,
              lineHeight: 1.55,
            }}
          >
            <KeyRound size={15} style={{ flexShrink: 0, marginTop: "1px" }} />
            <span>{t("provider.settings.twoFactorUnavailable")}</span>
          </div>
        ) : enabled ? (
          <>
            <div
              style={{
                display: "flex",
                gap: "9px",
                alignItems: "center",
                background: "rgb(var(--c-emerald-50))",
                border: "1px solid rgb(var(--c-emerald-200))",
                borderRadius: "8px",
                padding: "10px 12px",
                fontSize: "12px",
                color: C.green,
              }}
            >
              <ShieldCheck size={15} />
              <span>
                {method && method !== "none"
                  ? t("provider.settings.twoFactorEnabled", { method })
                  : t("provider.settings.twoFactorEnabledNoMethod")}
              </span>
            </div>
            {phase === "disable" ? (
              <div style={{ display: "grid", gap: "9px" }}>
                <Field
                  label={t("provider.settings.codeLabel")}
                  required
                  hint={t(
                    "provider.settings.codeHintCurrent",
                    "Enter a 6-digit code from your app, or a recovery code.",
                  )}
                >
                  <Input
                    inputMode="text"
                    autoComplete="one-time-code"
                    maxLength={20}
                    value={code}
                    onChange={(event) =>
                      setCode(
                        event.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9-]/g, "")
                          .slice(0, 20),
                      )
                    }
                    data-autofocus
                  />
                </Field>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <Button
                    variant="danger"
                    loading={busy}
                    onClick={confirmDisable}
                  >
                    {t("provider.settings.disable2fa")}
                  </Button>
                  <Button variant="secondary" onClick={reset}>
                    {t("common.cancel")}
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="secondary" onClick={() => setPhase("disable")}>
                {t("provider.settings.disable2faLong")}
              </Button>
            )}
          </>
        ) : phase === "idle" ? (
          <>
            <div style={{ fontSize: "12px", color: C.muted, lineHeight: 1.6 }}>
              {t("provider.settings.twoFactorIntro")}
            </div>
            <Button icon={Smartphone} loading={busy} onClick={startSetup}>
              {t("provider.settings.setupApp")}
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
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: C.muted,
                }}
              >
                {t("provider.settings.setupSecret")}
              </div>
              <div
                style={{
                  display: "flex",
                  gap: "8px",
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <code
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "12.5px",
                    wordBreak: "break-all",
                    background: C.white,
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
                  {copied === "secret"
                    ? t("provider.common.copied")
                    : t("provider.common.copy")}
                </Button>
              </div>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: C.muted,
                  marginTop: "2px",
                }}
              >
                {t("provider.settings.otpauthUrl")}
              </div>
              <code
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  wordBreak: "break-all",
                  color: C.muted,
                }}
              >
                {setup.otpauthUrl}
              </code>
            </div>
            <Field
              label={t("provider.settings.codeLabel")}
              required
              hint={t("provider.settings.codeHintSetup")}
            >
              <Input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, ""))
                }
                data-autofocus
              />
            </Field>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <Button loading={busy} onClick={confirmEnable}>
                {t("provider.settings.verifyEnable")}
              </Button>
              <Button variant="secondary" onClick={reset}>
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        )}

        {phase === "done" && (
          <div style={{ display: "grid", gap: "10px" }}>
            <div
              style={{
                background: "rgb(var(--c-emerald-50))",
                border: "1px solid rgb(var(--c-emerald-200))",
                borderRadius: "8px",
                padding: "10px 12px",
                fontSize: "12px",
                color: C.green,
              }}
            >
              {t("provider.settings.twoFactorNowEnabled")}
            </div>
            <div style={{ display: "grid", gap: "7px" }}>
              <div style={{ fontSize: "12px", fontWeight: 600 }}>
                {t("provider.settings.recoveryCodes")}
              </div>
              <div
                style={{ fontSize: "12px", color: C.muted, lineHeight: 1.55 }}
              >
                {t("provider.settings.recoveryHint")}
              </div>
              {recoveryCodes.length === 0 ? (
                <div style={{ fontSize: "12px", color: C.warn }}>
                  {t("provider.settings.noRecoveryCodes")}
                </div>
              ) : (
                <>
                  <pre
                    style={{
                      margin: 0,
                      fontFamily: "var(--font-mono)",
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
                      {copied === "recovery"
                        ? t("provider.common.copied")
                        : t("provider.settings.copyRecovery")}
                    </Button>
                  </div>
                </>
              )}
            </div>
            <div>
              <Button onClick={reset}>{t("provider.common.done")}</Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
