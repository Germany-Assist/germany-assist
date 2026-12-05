import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Mail } from "lucide-react";
import {
  forgotPassword,
  verifyResetCode,
  resetPassword,
} from "../../../api/authService";
import { useT } from "../../../i18n";
import BrandLogo from "../../../components/ui/BrandLogo";
import ThemeToggle from "../../../components/ui/ThemeToggle";

const CODE_LENGTH = 8;

const ForgotPasswordPage = () => {
  const t = useT();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [code, setCode] = useState(Array(CODE_LENGTH).fill(""));
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [timer, setTimer] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const codeInputs = useRef([]);
  const mountedRef = useRef(true);
  const navigate = useNavigate();

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Single countdown, cleaned up when the page unmounts or the timer restarts.
  useEffect(() => {
    if (timer <= 0) return undefined;
    const timeout = setTimeout(
      () => setTimer((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearTimeout(timeout);
  }, [timer]);

  const startTimer = () => setTimer(180);

  const maskEmail = (value) => {
    const [local = "", domain = ""] = String(value).split("@");
    if (!local || !domain) return value;
    return `${local[0]}***${local[local.length - 1]}@${domain}`;
  };

  const validateEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleSendCode = async () => {
    setError("");
    if (!validateEmail(email.trim())) {
      setError(t("auth.forgot.emailInvalid"));
      return;
    }
    setIsLoading(true);
    try {
      await forgotPassword(email.trim());
      if (!mountedRef.current) return;
      setStep(2);
      startTimer();
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err.response?.data?.message || t("auth.forgot.sendFailed"));
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  };

  const fillCode = (rawValue) => {
    const digits = String(rawValue)
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, CODE_LENGTH);
    if (!digits) return;
    const nextCode = Array(CODE_LENGTH).fill("");
    digits.split("").forEach((char, index) => {
      nextCode[index] = char;
    });
    setCode(nextCode);
    setError("");
    codeInputs.current[Math.min(digits.length, CODE_LENGTH - 1)]?.focus();
  };

  const handleCodeChange = (index, value) => {
    if (value.length > 1) {
      fillCode(value);
      return;
    }
    const char = value.replace(/[^a-zA-Z0-9]/g, "");
    const newCode = [...code];
    newCode[index] = char;
    setCode(newCode);
    setError("");
    if (char && index < CODE_LENGTH - 1) {
      codeInputs.current[index + 1]?.focus();
    }
  };

  const handleCodeKeyDown = (e, index) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      codeInputs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      codeInputs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      e.preventDefault();
      codeInputs.current[index + 1]?.focus();
    }
  };

  const handleCodePaste = (e) => {
    const pasted = e.clipboardData?.getData("text") || "";
    if (pasted) {
      e.preventDefault();
      fillCode(pasted);
    }
  };

  const handleVerifyCode = async () => {
    const codeStr = code.join("");
    if (codeStr.length < CODE_LENGTH) {
      setError(t("auth.forgot.codeRequired"));
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      const result = await verifyResetCode(codeStr);
      if (!mountedRef.current) return;
      setResetToken(result.newToken);
      setStep(3);
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err.response?.data?.message || t("auth.forgot.invalidCode"));
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    setError("");
    setSuccessMsg("");
    try {
      await forgotPassword(email.trim());
      if (!mountedRef.current) return;
      setSuccessMsg(t("auth.forgot.newCodeSent"));
      startTimer();
    } catch {
      if (!mountedRef.current) return;
      setError(t("auth.forgot.resendFailed"));
    }
  };

  const getPasswordStrength = () => {
    const p = password;
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[a-z]/.test(p)) score++;
    if (/\d/.test(p)) score++;
    if (/[^a-zA-Z0-9]/.test(p)) score++;
    if (p.length >= 12) score++;
    return score;
  };

  const passwordRequirements = [
    {
      id: "len",
      labelKey: "auth.forgot.reqLength",
      met: password.length >= 8,
    },
    {
      id: "upper",
      labelKey: "auth.forgot.reqUpper",
      met: /[A-Z]/.test(password),
    },
    {
      id: "lower",
      labelKey: "auth.forgot.reqLower",
      met: /[a-z]/.test(password),
    },
    {
      id: "num",
      labelKey: "auth.forgot.reqNumber",
      met: /\d/.test(password),
    },
    {
      id: "sym",
      labelKey: "auth.forgot.reqSpecial",
      met: /[^a-zA-Z0-9]/.test(password),
    },
  ];

  const handleResetPassword = async () => {
    setError("");
    const allMet = passwordRequirements.every((r) => r.met);

    if (!password) {
      setError(t("auth.forgot.passwordRequired"));
      return;
    }
    if (!allMet) {
      setError(t("auth.forgot.passwordWeak"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("auth.forgot.passwordMismatch"));
      return;
    }

    setIsLoading(true);
    try {
      await resetPassword({ token: resetToken, password });
      if (!mountedRef.current) return;
      setStep(4);
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err.response?.data?.message || t("auth.forgot.resetFailed"));
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  };

  const strengthLevel = [
    {
      labelKey: "auth.forgot.strengthVeryWeak",
      color: "rgb(var(--c-red-600))",
      width: "20%",
    },
    { labelKey: "auth.forgot.strengthWeak", color: "rgb(var(--c-orange-500))", width: "40%" },
    { labelKey: "auth.forgot.strengthFair", color: "rgb(var(--c-yellow-500))", width: "60%" },
    { labelKey: "auth.forgot.strengthStrong", color: "rgb(var(--c-green-500))", width: "85%" },
    {
      labelKey: "auth.forgot.strengthVeryStrong",
      color: "rgb(var(--c-green-600))",
      width: "100%",
    },
  ];
  const strength = getPasswordStrength();
  const strengthInfo =
    strengthLevel[Math.max(0, strength - 1)] || strengthLevel[0];

  const isCodeComplete = code.every(Boolean);

  return (
    <div className="min-h-screen bg-white font-sans text-ink-950">
      <header className="flex h-16 items-center justify-between gap-2 border-b border-paper-line bg-white px-4 sm:px-8">
        <Link
          to="/"
          className="flex items-center rounded-md no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink-900"
          aria-label={t("auth.header.homeLabel")}
        >
          <BrandLogo />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle compact />
          <Link
            to="/signin"
            className="inline-flex min-h-11 items-center gap-1.5 text-[13px] text-ink-500 no-underline transition-colors hover:text-ink-950"
          >
            <span aria-hidden="true">←</span> {t("auth.forgot.signIn")}
          </Link>
        </div>
      </header>

      <main className="flex min-h-[calc(100vh-65px)] bg-[rgb(var(--paper-subtle))]">
        <div className="flex-1 flex items-center justify-center p-4 sm:p-5 overflow-auto">
          <div className="w-full max-w-[420px]">
            {step < 4 && (
              <>
                <div
                  className="flex items-center gap-0 mb-7"
                  aria-hidden="true"
                >
                  {[1, 2, 3].map((s) => (
                    <React.Fragment key={s}>
                      <div
                        className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all ${
                          s < step
                            ? "border-green-500 bg-green-500 text-white"
                            : s === step
                              ? "border-[rgb(var(--ink-900))] bg-[rgb(var(--ink-900))] text-white shadow-[0_0_0_4px_rgb(var(--ink-900)_/_0.12)]"
                              : "border-[rgb(var(--paper-line))] bg-white text-[rgb(var(--ink-500))]"
                        }`}
                      >
                        {s < step ? "✓" : s}
                      </div>
                      {s < 3 && (
                        <div
                          className={`flex-1 h-0.5 transition-all ${s < step ? "bg-green-500" : "bg-[rgb(var(--paper-line))]"}`}
                        />
                      )}
                    </React.Fragment>
                  ))}
                </div>
                <div className="flex justify-between mb-5" aria-hidden="true">
                  {[
                    "auth.forgot.stepEmail",
                    "auth.forgot.stepVerify",
                    "auth.forgot.stepNewPassword",
                  ].map((labelKey, i) => (
                    <span
                      key={labelKey}
                      className={`text-[11px] font-medium text-center flex-1 ${
                        i + 1 === step
                          ? "text-[rgb(var(--ink-900))] font-bold"
                          : i + 1 < step
                            ? "text-green-500"
                            : "text-[rgb(var(--ink-500))]"
                      }`}
                    >
                      {t(labelKey)}
                    </span>
                  ))}
                </div>
                <p className="sr-only" role="status">
                  {t("auth.forgot.stepOf", "Step {step} of {total}", {
                    step,
                    total: 3,
                  })}
                </p>
              </>
            )}

            {step === 1 && (
              <div className="animate-fade-up">
                <div className="eyebrow mb-2">
                  {t("auth.forgot.stepOf", "Step {step} of {total}", {
                    step: 1,
                    total: 3,
                  })}
                </div>
                <h1 className="mb-2 font-display text-[38px] leading-[1.02] tracking-[-0.01em] text-ink-950">
                  {t("auth.forgot.title")}
                </h1>
                <p className="text-sm text-[rgb(var(--ink-500))] mb-5">
                  {t("auth.forgot.subtitle")}
                </p>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-[rgb(var(--c-red-50))] border border-[rgb(var(--c-red-200))] text-[rgb(var(--c-red-800))] text-sm mb-4"
                  >
                    <span aria-hidden="true">⚠</span>
                    <span>{error}</span>
                  </div>
                )}

                <div className="mb-5">
                  <label
                    htmlFor="forgot-email"
                    className="block text-sm font-medium text-[rgb(var(--ink-900))] mb-1.5"
                  >
                    {t("common.email")}
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      aria-hidden="true"
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[rgb(var(--ink-500))] pointer-events-none"
                    />
                    <input
                      id="forgot-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError("");
                      }}
                      onKeyDown={(e) => e.key === "Enter" && handleSendCode()}
                      placeholder={t("auth.emailPlaceholder")}
                      aria-invalid={error ? "true" : "false"}
                      className="w-full min-h-11 py-2.5 pl-9 pr-3 border border-[rgb(var(--paper-line))] rounded-xl text-sm text-[rgb(var(--ink-900))] bg-white outline-none focus:border-[rgb(var(--ink-900))] focus:shadow-[0_0_0_3px_rgb(var(--ink-900)_/_0.07)]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSendCode}
                  disabled={isLoading}
                  className="w-full min-h-11 py-3 rounded-xl bg-[rgb(var(--ink-900))] text-white font-bold text-sm cursor-pointer transition-all hover:bg-[rgb(var(--ink-700))] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                >
                  {isLoading ? t("auth.forgot.sending") : t("auth.forgot.send")}
                </button>

                <div className="text-center mt-4 text-sm text-[rgb(var(--ink-500))]">
                  {t("auth.forgot.remembered")}{" "}
                  <Link
                    to="/signin"
                    className="text-[rgb(var(--ink-900))] font-semibold no-underline hover:underline"
                  >
                    {t("auth.forgot.signIn")}
                  </Link>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="animate-fade-up">
                <div className="eyebrow mb-2">
                  {t("auth.forgot.stepOf", "Step {step} of {total}", {
                    step: 2,
                    total: 3,
                  })}
                </div>
                <h1 className="mb-2 font-display text-[38px] leading-[1.02] tracking-[-0.01em] text-ink-950">
                  {t("auth.forgot.checkEmail")}
                </h1>
                <p className="text-sm text-[rgb(var(--ink-500))] mb-5">
                  {t("auth.forgot.sentTo")}{" "}
                  <b className="text-[rgb(var(--ink-900))] break-all">{maskEmail(email)}</b>
                </p>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-[rgb(var(--c-red-50))] border border-[rgb(var(--c-red-200))] text-[rgb(var(--c-red-800))] text-sm mb-4"
                  >
                    <span aria-hidden="true">⚠</span>
                    <span>{error}</span>
                  </div>
                )}
                {successMsg && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-[rgb(var(--c-green-50))] border border-[rgb(var(--c-green-200))] text-[rgb(var(--c-green-800))] text-sm mb-4"
                  >
                    <span aria-hidden="true">✓</span>
                    <span>{successMsg}</span>
                  </div>
                )}

                <div className="mb-4">
                  <span
                    id="forgot-code-label"
                    className="block text-sm font-medium text-[rgb(var(--ink-900))] mb-1.5"
                  >
                    {t("auth.verify.label")}
                  </span>
                  <div
                    role="group"
                    aria-labelledby="forgot-code-label"
                    className="grid grid-cols-8 gap-1 sm:gap-2"
                  >
                    {code.map((c, i) => (
                      <input
                        key={i}
                        ref={(el) => (codeInputs.current[i] = el)}
                        type="text"
                        inputMode="text"
                        autoComplete={i === 0 ? "one-time-code" : "off"}
                        pattern="[A-Za-z0-9]*"
                        maxLength={1}
                        value={c}
                        autoFocus={i === 0}
                        onChange={(e) => handleCodeChange(i, e.target.value)}
                        onKeyDown={(e) => handleCodeKeyDown(e, i)}
                        onPaste={handleCodePaste}
                        onFocus={(e) => e.target.select()}
                        aria-label={`${t("auth.verify.charLabel")} ${i + 1} / ${CODE_LENGTH}`}
                        aria-invalid={error ? "true" : "false"}
                        className={`w-full min-w-0 h-11 sm:h-14 border-2 rounded-lg sm:rounded-xl text-center text-base sm:text-xl font-bold text-[rgb(var(--ink-900))] bg-white outline-none transition-all ${
                          c
                            ? "border-[rgb(var(--ink-900))] bg-[rgb(var(--paper-muted))]"
                            : "border-[rgb(var(--paper-line))] focus:border-[rgb(var(--ink-900))] focus:shadow-[0_0_0_3px_rgb(var(--ink-900)_/_0.1)]"
                        } ${error ? "border-red-500 bg-[rgb(var(--c-red-50))]" : ""}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between mb-4 gap-2">
                  <span className="text-xs text-[rgb(var(--ink-500))]">
                    {t("auth.verify.didntReceive")}
                  </span>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={timer > 0}
                    className="text-xs min-h-11 px-2 text-[rgb(var(--ink-900))] font-semibold bg-transparent border-none cursor-pointer disabled:text-[rgb(var(--ink-500))] disabled:cursor-not-allowed underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                  >
                    {timer > 0
                      ? `${t("auth.verify.resend")} (${Math.floor(timer / 60)}:${(timer % 60).toString().padStart(2, "0")})`
                      : t("auth.verify.resend")}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleVerifyCode}
                  disabled={isLoading || !isCodeComplete}
                  className="w-full min-h-11 py-3 rounded-xl bg-[rgb(var(--ink-900))] text-white font-bold text-sm cursor-pointer transition-all hover:bg-[rgb(var(--ink-700))] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                >
                  {isLoading
                    ? t("auth.forgot.verifying")
                    : t("auth.forgot.verify")}
                </button>

                <div className="text-center mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setCode(Array(CODE_LENGTH).fill(""));
                      setError("");
                      setSuccessMsg("");
                    }}
                    className="text-sm min-h-11 px-2 text-[rgb(var(--ink-500))] bg-transparent border-none cursor-pointer hover:text-[rgb(var(--ink-900))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                  >
                    <span aria-hidden="true">←</span>{" "}
                    {t("auth.forgot.useDifferent")}
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="animate-fade-up">
                <div className="eyebrow mb-2">
                  {t("auth.forgot.stepOf", "Step {step} of {total}", {
                    step: 3,
                    total: 3,
                  })}
                </div>
                <h1 className="mb-2 font-display text-[38px] leading-[1.02] tracking-[-0.01em] text-ink-950">
                  {t("auth.forgot.newPassword")}
                </h1>
                <p className="text-sm text-[rgb(var(--ink-500))] mb-5">
                  {t("auth.forgot.newPasswordSubtitle")}
                </p>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-[rgb(var(--c-red-50))] border border-[rgb(var(--c-red-200))] text-[rgb(var(--c-red-800))] text-sm mb-4"
                  >
                    <span aria-hidden="true">⚠</span>
                    <span>{error}</span>
                  </div>
                )}

                <div className="mb-5">
                  <label
                    htmlFor="passwordInput"
                    className="block text-sm font-medium text-[rgb(var(--ink-900))] mb-1.5"
                  >
                    {t("auth.forgot.newPasswordLabel")}
                  </label>
                  <div className="relative">
                    <input
                      id="passwordInput"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError("");
                      }}
                      onKeyDown={(e) =>
                        e.key === "Enter" && handleResetPassword()
                      }
                      placeholder={t("auth.forgot.passwordPlaceholder")}
                      aria-invalid={error ? "true" : "false"}
                      className="w-full min-h-11 py-2.5 pl-3 pr-12 border border-[rgb(var(--paper-line))] rounded-xl text-sm text-[rgb(var(--ink-900))] bg-white outline-none focus:border-[rgb(var(--ink-900))] focus:shadow-[0_0_0_3px_rgb(var(--ink-900)_/_0.07)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={
                        showPassword
                          ? t("common.hidePassword")
                          : t("common.showPassword")
                      }
                      aria-pressed={showPassword}
                      className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-lg text-[rgb(var(--ink-500))] hover:text-[rgb(var(--ink-900))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                    >
                      {showPassword ? (
                        <EyeOff size={18} aria-hidden="true" />
                      ) : (
                        <Eye size={18} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-2">
                      <div
                        className="h-1 rounded-full bg-[rgb(var(--paper-line))] overflow-hidden"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: strengthInfo.width,
                            background: strengthInfo.color,
                          }}
                        />
                      </div>
                      <div
                        className="text-[11px] mt-1"
                        style={{ color: strengthInfo.color }}
                      >
                        {t(strengthInfo.labelKey)}
                      </div>
                    </div>
                  )}
                  <div className="flex flex-col gap-1 mt-2">
                    {passwordRequirements.map((req) => (
                      <div
                        key={req.id}
                        className={`flex items-center gap-1.5 text-[11px] transition-colors ${req.met ? "text-green-600" : "text-[rgb(var(--ink-500))]"}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[8px] ${
                            req.met
                              ? "bg-green-500 border-green-500 text-white"
                              : "border-[rgb(var(--paper-line))]"
                          }`}
                        >
                          ✓
                        </span>
                        {t(req.labelKey)}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mb-5">
                  <label
                    htmlFor="confirmPasswordInput"
                    className="block text-sm font-medium text-[rgb(var(--ink-900))] mb-1.5"
                  >
                    {t("common.confirmPassword")}
                  </label>
                  <div className="relative">
                    <input
                      id="confirmPasswordInput"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setError("");
                      }}
                      onKeyDown={(e) =>
                        e.key === "Enter" && handleResetPassword()
                      }
                      placeholder={t("auth.forgot.confirmPlaceholder")}
                      aria-invalid={
                        confirmPassword && password !== confirmPassword
                          ? "true"
                          : "false"
                      }
                      className="w-full min-h-11 py-2.5 pl-3 pr-12 border border-[rgb(var(--paper-line))] rounded-xl text-sm text-[rgb(var(--ink-900))] bg-white outline-none focus:border-[rgb(var(--ink-900))] focus:shadow-[0_0_0_3px_rgb(var(--ink-900)_/_0.07)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((value) => !value)}
                      aria-label={
                        showConfirmPassword
                          ? t("common.hidePassword")
                          : t("common.showPassword")
                      }
                      aria-pressed={showConfirmPassword}
                      className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-lg text-[rgb(var(--ink-500))] hover:text-[rgb(var(--ink-900))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={18} aria-hidden="true" />
                      ) : (
                        <Eye size={18} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {confirmPassword && (
                    <div
                      className={`text-xs mt-1.5 ml-1 ${password === confirmPassword ? "text-green-600" : "text-red-600"}`}
                    >
                      {password === confirmPassword
                        ? `✓ ${t("auth.forgot.matchOk")}`
                        : `✗ ${t("auth.forgot.matchFail")}`}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleResetPassword}
                  disabled={isLoading}
                  className="w-full min-h-11 py-3 rounded-xl bg-[rgb(var(--ink-900))] text-white font-bold text-sm cursor-pointer transition-all hover:bg-[rgb(var(--ink-700))] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                >
                  {isLoading
                    ? t("auth.forgot.resetting")
                    : t("auth.forgot.reset")}
                </button>

                <div className="text-center mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(2);
                      setPassword("");
                      setConfirmPassword("");
                      setError("");
                    }}
                    className="text-sm min-h-11 px-2 text-[rgb(var(--ink-500))] bg-transparent border-none cursor-pointer hover:text-[rgb(var(--ink-900))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                  >
                    <span aria-hidden="true">←</span>{" "}
                    {t("auth.forgot.backToCode")}
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="animate-fade-up text-center">
                <div
                  aria-hidden="true"
                  className="w-[72px] h-[72px] rounded-full bg-gradient-to-br from-green-100 to-green-200 border-2 border-green-400 flex items-center justify-center text-4xl mx-auto mb-5"
                >
                  🎉
                </div>
                <h1 className="text-2xl font-extrabold mb-2">
                  {t("auth.forgot.successTitle")}
                </h1>
                <p className="text-sm text-[rgb(var(--ink-500))] mb-6 leading-relaxed">
                  {t("auth.forgot.successBody")}
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/signin")}
                  className="w-full min-h-11 py-3 rounded-xl bg-[rgb(var(--ink-900))] text-white font-bold text-sm cursor-pointer transition-all hover:bg-[rgb(var(--ink-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                >
                  {t("auth.forgot.goSignIn")}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ForgotPasswordPage;
