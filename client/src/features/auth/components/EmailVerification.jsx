import React, { useEffect, useRef, useState } from "react";
import { Check, Clock, Lock, Mail } from "lucide-react";
import { useT } from "../../../i18n";

const CODE_LENGTH = 8;

const EmailVerification = ({
  email,
  onVerify,
  onResend,
  error,
  setError,
  cooldown = 0,
}) => {
  const t = useT();
  const [code, setCode] = useState(Array(CODE_LENGTH).fill(""));
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [success, setSuccess] = useState("");
  const inputRefs = useRef([]);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fillCode = (rawValue) => {
    const digits = rawValue.replace(/[^a-zA-Z0-9]/g, "").slice(0, CODE_LENGTH);
    if (!digits) return false;
    const next = Array(CODE_LENGTH).fill("");
    digits.split("").forEach((char, i) => {
      if (i < CODE_LENGTH) next[i] = char;
    });
    setCode(next);
    setError?.("");
    const focusIndex = Math.min(digits.length, CODE_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
    return true;
  };

  const handleChange = (index, value) => {
    if (value.length > 1) {
      fillCode(value);
      return;
    }
    const char = value.replace(/[^a-zA-Z0-9]/g, "");
    const next = [...code];
    next[index] = char;
    setCode(next);
    if (char) {
      setError?.("");
      if (index < CODE_LENGTH - 1) inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData?.getData("text") || "";
    if (pasted) {
      e.preventDefault();
      fillCode(pasted);
    }
  };

  const isComplete = code.every((digit) => digit);

  const handleVerify = async () => {
    if (!isComplete || isVerifying) return;
    setError?.("");
    setSuccess("");
    setIsVerifying(true);
    try {
      await onVerify(code.join(""));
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
        <span id="verify-code-label" className="sr-only">
          {t("auth.verify.label")}
        </span>
        <div
          role="group"
          aria-labelledby="verify-code-label"
          className="grid grid-cols-8 gap-1 sm:gap-2"
        >
          {code.map((digit, i) => (
            <input
              key={i}
              ref={(el) => (inputRefs.current[i] = el)}
              type="text"
              inputMode="text"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              pattern="[A-Za-z0-9]*"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={handlePaste}
              onFocus={(e) => e.target.select()}
              aria-label={`${t("auth.verify.charLabel")} ${i + 1} / ${CODE_LENGTH}`}
              aria-invalid={error ? "true" : "false"}
              className={`w-full min-w-0 h-11 sm:h-14 border-2 rounded-lg sm:rounded-xl text-center text-base sm:text-lg font-bold text-[rgb(var(--ink-900))] bg-white outline-none transition-all ${
                digit ? "border-ink-400" : "border-[rgb(var(--paper-line))]"
              } focus:border-[rgb(var(--ink-900))] focus:shadow-[0_0_0_3px_rgb(var(--ink-900)_/_0.1)] ${
                error ? "border-red-500 bg-[rgb(var(--c-red-50))]" : ""
              }`}
            />
          ))}
        </div>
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
        className="w-full min-h-11 py-3 rounded-xl bg-[rgb(var(--ink-900))] mb-2 text-white font-semibold text-sm cursor-pointer transition-all hover:bg-[rgb(var(--ink-700))] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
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
