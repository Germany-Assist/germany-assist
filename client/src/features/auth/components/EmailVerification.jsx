import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Mail,
} from "lucide-react";
import { useT } from "../../../i18n";
import SignupStepHeader from "./SignupStepHeader";
import { extractVerificationToken } from "../utils/signupDraft";

const EmailVerification = ({
  email,
  roleConfig = null,
  onVerify,
  onResend,
  onStartOver,
  error,
  setError,
  cooldown = 0,
}) => {
  const t = useT();
  const [input, setInput] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [success, setSuccess] = useState("");
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const token = useMemo(() => extractVerificationToken(input), [input]);
  const hasInput = input.trim().length > 0;
  const isValid = Boolean(token);
  const showInvalidHint = hasInput && !isValid;

  const handleChange = (value) => {
    setInput(String(value || ""));
    setError?.("");
    setSuccess("");
  };

  const handleVerify = async () => {
    if (!isValid || isVerifying) return;
    setError?.("");
    setSuccess("");
    setIsVerifying(true);
    try {
      await onVerify(token);
    } finally {
      if (mountedRef.current) setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;
    setSuccess("");
    setError?.("");
    setIsResending(true);
    try {
      const ok = await onResend();
      if (ok !== false && mountedRef.current) {
        setSuccess(t("auth.verify.sent"));
      }
    } finally {
      if (mountedRef.current) setIsResending(false);
    }
  };

  const formatCooldown = (seconds) =>
    `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, "0")}`;

  const describedBy =
    [
      "verify-hint",
      showInvalidHint ? "verify-invalid" : null,
      error ? "verify-error" : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="w-full max-w-[560px] animate-fade-up text-left">
      <SignupStepHeader
        title={t("auth.verify.title")}
        subtitle={t("auth.verify.subtitle", {
          email: email || t("auth.emailPlaceholder"),
        })}
        roleConfig={roleConfig}
      />

      <div className="mb-5 flex w-fit max-w-full items-center gap-2 rounded-full border border-paper-line bg-white px-3 py-1.5">
        <Mail
          size={14}
          className="flex-shrink-0 text-ink-700"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <span dir="ltr" className="break-all text-sm font-medium text-ink-900">
          {email || t("auth.emailPlaceholder")}
        </span>
      </div>

      {error && (
        <div
          id="verify-error"
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      <div className="mb-4">
        <label
          htmlFor="verify-code"
          className="mb-1.5 block text-[13px] font-medium text-ink-800"
        >
          {t("auth.verify.label")}
        </label>
        <input
          id="verify-code"
          type="text"
          dir="ltr"
          inputMode="text"
          autoComplete="one-time-code"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={512}
          value={input}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleVerify();
            }
          }}
          placeholder={t("auth.verify.placeholder")}
          aria-invalid={error || showInvalidHint ? "true" : "false"}
          aria-describedby={describedBy}
          className={`field min-h-11 w-full font-mono text-[13px] placeholder:font-sans placeholder:text-ink-500 ${
            error || showInvalidHint ? "border-red-500 bg-red-50" : ""
          }`}
        />
        <p id="verify-hint" className="mt-1.5 text-[12px] text-ink-600">
          {t("auth.verify.hint")}
        </p>
        {showInvalidHint && (
          <p
            id="verify-invalid"
            role="status"
            className="mt-1 text-[12px] font-medium text-amber-800"
          >
            {t("auth.verify.invalidInput")}
          </p>
        )}
      </div>

      {success && (
        <div
          role="status"
          className="mb-3 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span>{success}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleVerify}
        disabled={!isValid || isVerifying}
        className="mb-2 min-h-11 w-full cursor-pointer rounded-xl bg-solid py-3 text-sm font-semibold text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isVerifying ? t("auth.verify.verifying") : t("auth.verify.submit")}
      </button>

      {isVerifying && (
        <p role="status" aria-live="polite" className="sr-only">
          {t("auth.verify.pending")}
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-1 text-xs">
        <span className="text-ink-600">{t("auth.verify.didntReceive")}</span>
        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0 || isResending}
          className="min-h-11 cursor-pointer border-none bg-transparent px-2 text-[13px] font-semibold text-brand-800 underline-offset-2 hover:text-brand-900 hover:underline disabled:cursor-not-allowed disabled:text-ink-500 disabled:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          {isResending
            ? t("auth.2fa.resending")
            : cooldown > 0
              ? `${t("auth.verify.resendIn")} ${formatCooldown(cooldown)}`
              : t("auth.verify.resend")}
        </button>
      </div>

      <ol className="mt-5 overflow-hidden rounded-xl border border-paper-line bg-white">
        {[
          {
            icon: Check,
            done: true,
            text: t("auth.verify.accountCreated"),
          },
          {
            icon: Clock,
            done: false,
            text: t("auth.verify.emailPending"),
          },
          {
            icon: ArrowRight,
            done: false,
            text: t("auth.verify.finishProfile"),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <li
              key={item.text}
              className="flex items-center gap-2.5 border-b border-paper-line px-3.5 py-2.5 text-[13px] text-ink-700 last:border-b-0"
            >
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                  item.done
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-paper-muted text-ink-900"
                }`}
              >
                <Icon
                  size={12}
                  strokeWidth={2}
                  className="rtl:rotate-180"
                  aria-hidden="true"
                />
              </span>
              <span>{item.text}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-5 rounded-2xl border border-paper-line bg-white p-4">
        <h2 className="text-[13px] font-semibold text-ink-900">
          {t("auth.verify.wrongEmailTitle")}
        </h2>
        <p className="mt-1 text-[12px] leading-relaxed text-ink-600">
          {t("auth.verify.wrongEmailBody", {
            email: email || t("auth.emailPlaceholder"),
          })}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onStartOver}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-ink-300 bg-white px-3 text-[12px] font-medium text-ink-800 transition-colors hover:border-brand-600 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            {t("auth.verify.startOver")}
          </button>
          <a
            href="mailto:support@germany-assist.com"
            className="inline-flex min-h-11 items-center rounded-lg px-2 text-[12px] font-medium text-brand-800 underline underline-offset-2 hover:text-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            {t("auth.verify.contactSupport")}
          </a>
        </div>
      </div>
    </div>
  );
};

export default EmailVerification;
