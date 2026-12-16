import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Mail,
} from "lucide-react";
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
          className="mb-3.5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-col items-center text-center py-1.5">
        <div
          aria-hidden="true"
          className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-paper-muted text-ink-900"
        >
          <Mail size={30} strokeWidth={1.5} />
        </div>
        <h1 className="mb-1.5 text-[22px] font-semibold tracking-[-0.01em] text-ink-950">
          {t("auth.verify.title")}
        </h1>
        <div className="mb-4 flex w-fit max-w-full items-center justify-center gap-2 rounded-full border border-paper-line bg-ink-50 px-3 py-1.5">
          <Mail
            size={14}
            className="flex-shrink-0 text-ink-700"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span
            dir="ltr"
            className="break-all text-sm font-medium text-ink-900"
          >
            {email || t("auth.emailPlaceholder")}
          </span>
        </div>
        <p className="mx-auto mb-2 max-w-[340px] text-sm leading-relaxed text-ink-600">
          {t("auth.verify.subtitle")}
        </p>
      </div>

      <div className="my-4">
        <label
          htmlFor="verify-code"
          className="mb-1.5 block text-sm font-medium text-ink-800"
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
            error ? "border-red-500 bg-red-50" : ""
          }`}
        />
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
        disabled={!isComplete || isVerifying}
        className="mb-2 w-full min-h-11 cursor-pointer rounded-xl bg-solid py-3 text-sm font-semibold text-on-solid transition-colors hover:bg-solid-hover disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
      >
        {isVerifying ? t("auth.verify.verifying") : t("auth.verify.submit")}
      </button>

      {isVerifying && (
        <p role="status" aria-live="polite" className="sr-only">
          {t("auth.verify.pending")}
        </p>
      )}

      <div className="mt-2 text-center text-xs">
        <span className="text-ink-500">
          {t("auth.verify.didntReceive")}{" "}
        </span>
        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0 || isResending}
          className="min-h-11 cursor-pointer border-none bg-transparent px-2 text-xs font-semibold text-brand-800 underline-offset-2 hover:text-brand-900 hover:underline disabled:cursor-not-allowed disabled:text-ink-500 disabled:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          {isResending
            ? t("auth.2fa.resending")
            : cooldown > 0
              ? `${t("auth.verify.resendIn")} ${formatCooldown(cooldown)}`
              : t("auth.verify.resend")}
        </button>
      </div>

      <ol className="mt-3.5 overflow-hidden rounded-xl border border-paper-line">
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
            text: t("auth.verify.escrowReady"),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <li
              key={item.text}
              className="flex items-center gap-2.5 border-b border-paper-line px-3.5 py-2.5 text-sm text-ink-600 last:border-b-0"
            >
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                  item.done
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-paper-muted text-ink-900"
                }`}
              >
                <Icon size={12} strokeWidth={2} aria-hidden="true" />
              </span>
              <span>{item.text}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default EmailVerification;
