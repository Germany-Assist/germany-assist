import React, { useEffect, useRef, useState } from "react";
import { Check, Clock, Lock, Mail } from "lucide-react";
import { useT } from "../../../i18n";

const TOKEN_LENGTH = 32;

const EmailVerification = ({
  email,
  onVerify,
  onResend,
  error,
  setError,
  cooldown = 0,
}) => {
  const t = useT();
  const [code, setCode] = useState("");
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

  const isComplete = /^[a-fA-F0-9]{32}$/.test(code.trim());

  const handleChange = (value) => {
    setCode(
      String(value || "")
        .replace(/[^a-zA-Z0-9]/g, "")
        .slice(0, TOKEN_LENGTH),
    );
    setError?.("");
  };

  const handleVerify = async () => {
    if (!isComplete || isVerifying) return;
    setError?.("");
    setSuccess("");
    setIsVerifying(true);
    try {
      await onVerify(code.trim());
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

  return (
    <div className="w-full max-w-[560px] px-4 sm:px-0">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3 rounded-xl bg-[rgb(var(--c-red-50))] border border-[rgb(var(--c-red-200))] text-[rgb(var(--c-red-800))] text-sm mb-3.5"
        >
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-col items-center text-center py-1.5">
        <div
          aria-hidden="true"
          className="w-16 h-16 rounded-full bg-[rgb(var(--paper-muted))] text-[rgb(var(--ink-900))] flex items-center justify-center mx-auto mb-4"
        >
          <Mail size={30} />
        </div>
        <h1 className="text-xl font-bold text-[rgb(var(--ink-900))] mb-1.5">
          {t("auth.verify.title")}
        </h1>
        <div className="flex items-center justify-center mb-4 gap-2 w-fit max-w-full px-3 py-1.5 bg-ink-50 border border-paper-line rounded-full">
          <Mail
            size={14}
            className="text-ink-700 flex-shrink-0"
            aria-hidden="true"
          />
          <span className="text-sm font-medium text-blue-700 break-all">
            {email || t("auth.emailPlaceholder")}
          </span>
        </div>
        <p className="text-sm text-[rgb(var(--ink-500))] max-w-[340px] mx-auto mb-2 leading-relaxed">
          {t("auth.verify.subtitle")}
        </p>
      </div>

      <div className="my-4">
        <label
          htmlFor="verify-code"
          className="mb-1.5 block text-[13px] font-medium text-[rgb(var(--ink-900))]"
        >
          {t("auth.verify.label")}
        </label>
        <input
          id="verify-code"
          type="text"
          inputMode="text"
          autoComplete="one-time-code"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={TOKEN_LENGTH}
          value={code}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleVerify()}
          aria-invalid={error ? "true" : "false"}
          className={`field w-full text-center font-mono tracking-[0.08em] ${
            error ? "border-red-500 bg-[rgb(var(--c-red-50))]" : ""
          }`}
        />
      </div>

      {success && (
        <div
          role="status"
          className="flex items-start gap-2.5 p-3 rounded-xl bg-[rgb(var(--c-green-50))] border border-[rgb(var(--c-green-200))] text-[rgb(var(--c-green-800))] text-sm mb-3"
        >
          <span aria-hidden="true">✓</span>
          <span>{success}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleVerify}
        disabled={!isComplete || isVerifying}
        className="w-full min-h-11 py-3 rounded-xl bg-solid mb-2 text-white font-semibold text-sm cursor-pointer transition-all hover:bg-[rgb(var(--ink-700))] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
      >
        {isVerifying ? t("auth.verify.verifying") : t("auth.verify.submit")}
      </button>

      {isVerifying && (
        <p role="status" aria-live="polite" className="sr-only">
          {t("auth.verify.pending")}
        </p>
      )}

      <div className="text-center mt-2 text-xs">
        <span className="text-[rgb(var(--ink-500))]">{t("auth.verify.didntReceive")} </span>
        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0 || isResending}
          className="min-h-11 px-2 text-[rgb(var(--ink-900))] font-semibold bg-transparent border-none cursor-pointer underline-offset-2 hover:underline disabled:text-[rgb(var(--ink-500))] disabled:no-underline disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
        >
          {isResending
            ? t("auth.2fa.resending")
            : cooldown > 0
              ? `${t("auth.verify.resendIn")} ${formatCooldown(cooldown)}`
              : t("auth.verify.resend")}
        </button>
      </div>

      <div className="border border-[rgb(var(--paper-line))] rounded-xl overflow-hidden mt-3.5">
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
            icon: Lock,
            done: false,
            text: t("auth.verify.escrowReady"),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.text}
              className="flex items-center gap-2.5 py-2.5 px-3.5 text-sm text-[rgb(var(--ink-500))] border-b border-[rgb(var(--paper-line))] last:border-b-0"
            >
              <div
                aria-hidden="true"
                className={`w-5 h-5 rounded-full flex items-center justify-center ${item.done ? "bg-[rgb(var(--c-green-100))] text-emerald-600" : "bg-[rgb(var(--paper-muted))] text-[rgb(var(--ink-900))]"}`}
              >
                <Icon size={12} />
              </div>
              {item.text}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default EmailVerification;
