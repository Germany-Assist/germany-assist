import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, KeyRound, ShieldCheck, Smartphone } from "lucide-react";
import { useT } from "../../../../i18n";
import {
  disableAdminTwoFactor,
  enableAdminTwoFactor,
  getAdminTwoFactorStatus,
  setupAdminTwoFactor,
} from "../../../../api/authService";
import {
  Badge,
  Button,
  Field,
  InlineNotice,
  Input,
  LoadingState,
  errorText,
} from "../../clientUi";
import { ProfileSection } from "../../../profile/profileUi";

const CODE_PATTERN = /^\d{6}$/;
const RECOVERY_CODE_PATTERN = /^[A-Za-z0-9]{5}-[A-Za-z0-9]{5}$/;

function AdminTwoFactorCard() {
  const t = useT();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [phase, setPhase] = useState("idle");
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState("");
  const copyTimer = useRef(null);

  const loadStatus = useCallback(
    async (isCancelled = () => false) => {
      setLoading(true);
      setLoadError("");
      try {
        const data = await getAdminTwoFactorStatus();
        if (!isCancelled()) {
          setStatus({
            enabled: Boolean(data?.enabled),
            method: data?.method || "none",
          });
        }
      } catch (err) {
        if (!isCancelled()) {
          setLoadError(errorText(err, t("admin.twoFactor.loadError"), t));
        }
      } finally {
        if (!isCancelled()) setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    let cancelled = false;
    loadStatus(() => cancelled);
    return () => {
      cancelled = true;
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, [loadStatus]);

  const resetCodeFlow = () => {
    setPhase("idle");
    setSetup(null);
    setCode("");
    setError("");
  };

  const copyValue = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setError(t("admin.twoFactor.copyFailed"));
    }
  };

  const startSetup = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await setupAdminTwoFactor();
      if (!data?.secret || !data?.otpauthUrl) {
        throw new Error(t("admin.twoFactor.loadError"));
      }
      setSetup(data);
      setCode("");
      setPhase("setup");
    } catch (err) {
      setError(errorText(err, t("admin.twoFactor.loadError"), t));
    } finally {
      setBusy(false);
    }
  };

  const confirmEnable = async () => {
    const value = code.trim();
    if (!CODE_PATTERN.test(value)) {
      setError(t("admin.twoFactor.codeInvalid"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await enableAdminTwoFactor(value);
      const codes = data?.recoveryCodes || [];
      setRecoveryCodes(Array.isArray(codes) ? codes : []);
      setStatus({ enabled: true, method: "authenticator" });
      setSetup(null);
      setCode("");
      setNotice(t("admin.twoFactor.enabledNotice"));
      setPhase("done");
    } catch (err) {
      setError(errorText(err, t("admin.twoFactor.loadError"), t));
    } finally {
      setBusy(false);
    }
  };

  const confirmDisable = async () => {
    const value = code.trim().toUpperCase();
    if (!CODE_PATTERN.test(value) && !RECOVERY_CODE_PATTERN.test(value)) {
      setError(t("admin.twoFactor.recoveryCodeInvalid"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      await disableAdminTwoFactor(value);
      setStatus({ enabled: false, method: "none" });
      setCode("");
      setPhase("idle");
      setNotice(t("admin.twoFactor.disabledNotice"));
    } catch (err) {
      setError(errorText(err, t("admin.twoFactor.loadError"), t));
    } finally {
      setBusy(false);
    }
  };

  const enabled = Boolean(status?.enabled);

  return (
    <ProfileSection
      title={t("admin.twoFactor.title")}
      description={t("admin.twoFactor.description")}
      actions={
        status && !loading ? (
          <Badge tone={enabled ? "green" : "amber"}>
            {enabled
              ? t("admin.twoFactor.enabled")
              : t("admin.twoFactor.disabled")}
          </Badge>
        ) : null
      }
      bodyClassName="p-5 sm:p-6"
    >
      <div className="grid max-w-2xl gap-4">
        {notice && <InlineNotice tone="success">{notice}</InlineNotice>}
        {error && <InlineNotice tone="error">{error}</InlineNotice>}

        {loading ? (
          <LoadingState label={t("admin.twoFactor.loading")} rows={1} />
        ) : loadError && !status ? (
          <>
            <InlineNotice tone="error">{loadError}</InlineNotice>
            <div>
              <Button variant="secondary" onClick={() => loadStatus()}>
                {t("common.retry")}
              </Button>
            </div>
          </>
        ) : enabled && phase === "idle" ? (
          <>
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] leading-5 text-emerald-800">
              <ShieldCheck
                size={18}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>{t("admin.twoFactor.enabledDetail")}</span>
            </div>
            <div>
              <Button
                variant="danger-outline"
                onClick={() => {
                  setError("");
                  setCode("");
                  setNotice("");
                  setPhase("disable");
                }}
              >
                {t("admin.twoFactor.disableOpen")}
              </Button>
            </div>
          </>
        ) : enabled && phase === "disable" ? (
          <div className="grid gap-4">
            <Field
              label={t("admin.twoFactor.codeLabel")}
              required
              hint={t("admin.twoFactor.codeHintDisable")}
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
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button variant="danger" loading={busy} onClick={confirmDisable}>
                {t("admin.twoFactor.disableConfirm")}
              </Button>
              <Button variant="secondary" onClick={resetCodeFlow}>
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        ) : enabled && phase === "done" ? (
          <div className="grid gap-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] leading-5 text-emerald-800">
              {t("admin.twoFactor.recoveryHint")}
            </div>
            <div>
              <h3 className="text-[13px] font-semibold text-ink-950">
                {t("admin.twoFactor.recoveryTitle")}
              </h3>
              <ul className="mt-2 grid gap-2 rounded-xl border border-paper-line bg-paper-subtle p-4 font-mono text-[13px] text-ink-900 sm:grid-cols-2">
                {recoveryCodes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                icon={copied === "codes" ? Check : Copy}
                onClick={() => copyValue(recoveryCodes.join("\n"), "codes")}
              >
                {copied === "codes"
                  ? t("admin.twoFactor.copied")
                  : t("admin.twoFactor.copyCodes")}
              </Button>
              <Button
                onClick={() => {
                  setRecoveryCodes([]);
                  setPhase("idle");
                }}
              >
                {t("admin.twoFactor.codesSaved")}
              </Button>
            </div>
          </div>
        ) : !enabled && phase === "idle" ? (
          <>
            <p className="text-[13px] leading-5 text-ink-600">
              {t("admin.twoFactor.intro")}
            </p>
            <div>
              <Button icon={Smartphone} loading={busy} onClick={startSetup}>
                {t("admin.twoFactor.setup")}
              </Button>
            </div>
          </>
        ) : !enabled && phase === "setup" && setup ? (
          <div className="grid gap-4">
            <div className="flex items-start gap-3 rounded-xl border border-paper-line bg-paper-subtle p-4">
              <KeyRound
                size={18}
                className="mt-0.5 shrink-0 text-ink-500"
                aria-hidden="true"
              />
              <div className="grid min-w-0 flex-1 gap-3">
                <div>
                  <h3 className="text-[13px] font-semibold text-ink-950">
                    {t("admin.twoFactor.setupTitle")}
                  </h3>
                </div>
                <div className="grid gap-1.5">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-500">
                    {t("admin.twoFactor.secretLabel")}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="min-w-0 flex-1 break-all rounded-lg border border-paper-line bg-white px-3 py-2 font-mono text-[13px] text-ink-950">
                      {setup.secret}
                    </code>
                    <Button
                      variant="secondary"
                      icon={copied === "secret" ? Check : Copy}
                      onClick={() => copyValue(setup.secret, "secret")}
                    >
                      {copied === "secret"
                        ? t("admin.twoFactor.copied")
                        : t("admin.twoFactor.copy")}
                    </Button>
                  </div>
                </div>
                <div className="grid gap-1.5">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-500">
                    {t("admin.twoFactor.otpauthLabel")}
                  </span>
                  <code className="break-all font-mono text-[11px] leading-5 text-ink-500">
                    {setup.otpauthUrl}
                  </code>
                </div>
              </div>
            </div>
            <Field
              label={t("admin.twoFactor.codeLabel")}
              required
              hint={t("admin.twoFactor.codeHintSetup")}
            >
              <Input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, ""))
                }
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button loading={busy} onClick={confirmEnable}>
                {t("admin.twoFactor.verifyEnable")}
              </Button>
              <Button variant="secondary" onClick={resetCodeFlow}>
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </ProfileSection>
  );
}

export default AdminTwoFactorCard;
