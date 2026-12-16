import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, Eye, EyeOff, Mail } from "lucide-react";
import {
  forgotPassword,
  verifyResetCode,
  resetPassword,
} from "../../../api/authService";
import { useT } from "../../../i18n";
import BrandLogo from "../../../components/ui/BrandLogo";
import ThemeToggle from "../../../components/ui/ThemeToggle";

const TOKEN_LENGTH = 32;
const TOKEN_PATTERN = /^[a-f0-9]{32}$/i;

const extractResetToken = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (TOKEN_PATTERN.test(raw)) return raw.toLowerCase();
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // Keep the raw string when it is not URL-encoded.
  }
  try {
    const url = new URL(decoded);
    const token = url.searchParams.get("token");
    if (token && TOKEN_PATTERN.test(token.trim())) {
      return token.trim().toLowerCase();
    }
  } catch {
    // Not a full URL; fall back to a token query match below.
  }
  const match = decoded.match(/[?&]token=([a-f0-9]{32})(?:[&#\s]|$)/i);
  return match ? match[1].toLowerCase() : "";
};

const ForgotPasswordPage = () => {
  const t = useT();
  const [step, setStep] = useState(1);
  const [linkStatus, setLinkStatus] = useState("idle");
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [timer, setTimer] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const mountedRef = useRef(true);
  const processedLinkTokenRef = useRef("");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Emails link to /forgot-password?token=<reset-token>. Exchange that token
  // once for a one-time passwordChange token, then open the new-password step.
  useEffect(() => {
    const rawToken = searchParams.get("token");
    if (!rawToken) return;
    if (processedLinkTokenRef.current === rawToken) return;
    processedLinkTokenRef.current = rawToken;

    const clearTokenParam = () => {
      navigate("/forgot-password", { replace: true });
    };
    const token = extractResetToken(rawToken);
    if (!token) {
      setError(t("auth.forgot.invalidLink"));
      setStep(1);
      setLinkStatus("idle");
      clearTokenParam();
      return;
    }

    setError("");
    setSuccessMsg("");
    setLinkStatus("verifying");
    (async () => {
      try {
        const result = await verifyResetCode(token);
        if (!mountedRef.current) return;
        const newToken = String(result?.newToken || "").trim();
        if (!TOKEN_PATTERN.test(newToken)) {
          setError(t("auth.forgot.invalidLink"));
          setStep(1);
          setLinkStatus("idle");
          clearTokenParam();
          return;
        }
        setResetToken(newToken);
        setCode("");
        setStep(3);
        setLinkStatus("idle");
        clearTokenParam();
      } catch (err) {
        if (!mountedRef.current) return;
        setError(err.response?.data?.message || t("auth.forgot.invalidLink"));
        setStep(1);
        setLinkStatus("idle");
        clearTokenParam();
      }
    })();
  }, [searchParams, navigate, t]);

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

  const handleCodeChange = (value) => {
    const extracted = extractResetToken(value);
    setCode(
      extracted ||
        String(value || "")
          .replace(/[^a-zA-Z0-9]/g, "")
          .slice(0, TOKEN_LENGTH),
    );
    setError("");
  };

  const handleVerifyCode = async () => {
    const codeStr = extractResetToken(code) || code.trim();
    if (!/^[a-fA-F0-9]{32}$/.test(codeStr)) {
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

  const isCodeComplete = /^[a-fA-F0-9]{32}$/.test(code.trim());

  return (
    <div className="min-h-screen bg-paper font-sans text-ink-950">
      <header className="flex h-16 items-center justify-between gap-2 border-b border-ink-200 bg-white px-4 sm:px-8">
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
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand-800 no-underline transition-colors hover:text-brand-900"
          >
            <span aria-hidden="true">←</span> {t("auth.forgot.signIn")}
          </Link>
        </div>
      </header>

      <main className="flex min-h-[calc(100vh-65px)] bg-paper">
        <div className="flex-1 flex items-center justify-center p-4 sm:p-5 overflow-auto">
          <div className="w-full max-w-[420px]">
            {linkStatus === "verifying" && (
              <div className="animate-fade-up">
                <div className="eyebrow mb-2">
                  {t("auth.forgot.stepOf", "Step {step} of {total}", {
                    step: 3,
                    total: 3,
                  })}
                </div>
                <h1 className="mb-2 font-display text-[38px] leading-[1.02] tracking-[-0.01em] text-ink-950">
                  {t("auth.forgot.verifyingLinkTitle")}
                </h1>
                <p role="status" className="mb-5 text-sm text-ink-600">
                  {t("auth.forgot.verifyingLinkBody")}
                </p>
                <div
                  aria-hidden="true"
                  className="h-8 w-8 animate-spin rounded-full border-2 border-ink-200 border-t-brand-700 motion-reduce:animate-none"
                />
              </div>
            )}

            {linkStatus !== "verifying" && step < 4 && (
              <>
                <div
                  className="flex items-center gap-0 mb-7"
                  aria-hidden="true"
                >
                  {[1, 2, 3].map((s) => (
                    <React.Fragment key={s}>
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-all ${
                          s < step
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : s === step
                              ? "border-ink-900 bg-solid text-white ring-4 ring-ink-100"
                              : "border-ink-300 bg-white text-ink-500"
                        }`}
                      >
                        {s < step ? "✓" : s}
                      </div>
                      {s < 3 && (
                        <div
                          className={`h-0.5 flex-1 transition-all ${s < step ? "bg-emerald-600" : "bg-paper-line"}`}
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
                      className={`flex-1 text-center text-xs ${
                        i + 1 === step
                          ? "font-semibold text-ink-950"
                          : i + 1 < step
                            ? "font-medium text-emerald-700"
                            : "font-medium text-ink-500"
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

            {linkStatus !== "verifying" && step === 1 && (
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
                <p className="mb-5 text-sm text-ink-600">
                  {t("auth.forgot.subtitle")}
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                  >
                    <span aria-hidden="true">⚠</span>
                    <span>{error}</span>
                  </div>
                )}

                <div className="mb-5">
                  <label
                    htmlFor="forgot-email"
                    className="mb-1.5 block text-sm font-medium text-ink-800"
                  >
                    {t("common.email")}
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"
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
                      className="field pl-9"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSendCode}
                  disabled={isLoading}
                  className="min-h-11 w-full cursor-pointer rounded-xl bg-solid py-3 text-sm font-semibold text-white transition-colors hover:bg-solid-hover disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                >
                  {isLoading ? t("auth.forgot.sending") : t("auth.forgot.send")}
                </button>

                <div className="mt-4 text-center text-sm text-ink-600">
                  {t("auth.forgot.remembered")}{" "}
                  <Link
                    to="/signin"
                    className="font-semibold text-brand-800 no-underline hover:text-brand-900 hover:underline"
                  >
                    {t("auth.forgot.signIn")}
                  </Link>
                </div>
              </div>
            )}

            {linkStatus !== "verifying" && step === 2 && (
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
                <p className="mb-5 text-sm text-ink-600">
                  {t("auth.forgot.sentTo")}{" "}
                  <b className="break-all text-ink-900">{maskEmail(email)}</b>
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                  >
                    <span aria-hidden="true">⚠</span>
                    <span>{error}</span>
                  </div>
                )}
                {successMsg && (
                  <div
                    role="status"
                    className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
                  >
                    <span aria-hidden="true">✓</span>
                    <span>{successMsg}</span>
                  </div>
                )}

                <div className="mb-4">
                  <label
                    htmlFor="forgot-code"
                    className="mb-1.5 block text-sm font-medium text-ink-800"
                  >
                    {t("auth.forgot.codeLabel")}
                  </label>
                  <input
                    id="forgot-code"
                    type="text"
                    inputMode="text"
                    autoComplete="one-time-code"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={TOKEN_LENGTH}
                    value={code}
                    autoFocus
                    onChange={(e) => handleCodeChange(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleVerifyCode()
                    }
                    aria-invalid={error ? "true" : "false"}
                    className={`w-full min-h-11 rounded-xl border bg-white px-3 py-2.5 text-center font-mono text-sm tracking-[0.08em] text-ink-900 outline-none transition-colors placeholder:text-ink-400 ${
                      error
                        ? "border-red-500 bg-red-50"
                        : "border-ink-300 focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between mb-4 gap-2">
                  <span className="text-xs text-ink-500">
                    {t("auth.forgot.didntReceive")}
                  </span>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={timer > 0}
                    className="min-h-11 cursor-pointer border-none bg-transparent px-2 text-xs font-semibold text-brand-800 underline-offset-2 hover:text-brand-900 hover:underline disabled:cursor-not-allowed disabled:text-ink-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                  >
                    {timer > 0
                      ? `${t("auth.forgot.resend")} (${Math.floor(timer / 60)}:${(timer % 60).toString().padStart(2, "0")})`
                      : t("auth.forgot.resend")}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleVerifyCode}
                  disabled={isLoading || !isCodeComplete}
                  className="min-h-11 w-full cursor-pointer rounded-xl bg-solid py-3 text-sm font-semibold text-white transition-colors hover:bg-solid-hover disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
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
                      setCode("");
                      setError("");
                      setSuccessMsg("");
                    }}
                    className="min-h-11 cursor-pointer border-none bg-transparent px-2 text-sm text-ink-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                  >
                    <span aria-hidden="true">←</span>{" "}
                    {t("auth.forgot.useDifferent")}
                  </button>
                </div>
              </div>
            )}

            {linkStatus !== "verifying" && step === 3 && (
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
                <p className="mb-5 text-sm text-ink-600">
                  {t("auth.forgot.newPasswordSubtitle")}
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                  >
                    <span aria-hidden="true">⚠</span>
                    <span>{error}</span>
                  </div>
                )}

                <div className="mb-5">
                  <label
                    htmlFor="passwordInput"
                    className="mb-1.5 block text-sm font-medium text-ink-800"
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
                      className="field pr-12"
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
                      className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink-500 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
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
                        className="h-1 overflow-hidden rounded-full bg-ink-100"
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
                      <div className="mt-1 text-xs text-ink-600">
                        {t(strengthInfo.labelKey)}
                      </div>
                    </div>
                  )}
                  <div className="mt-2 flex flex-col gap-1">
                    {passwordRequirements.map((req) => (
                      <div
                        key={req.id}
                        className={`flex items-center gap-1.5 text-xs transition-colors ${req.met ? "text-emerald-700" : "text-ink-500"}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border ${
                            req.met
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-ink-300"
                          }`}
                        >
                          {req.met && (
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          )}
                        </span>
                        {t(req.labelKey)}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mb-5">
                  <label
                    htmlFor="confirmPasswordInput"
                    className="mb-1.5 block text-sm font-medium text-ink-800"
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
                      className="field pr-12"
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
                      className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink-500 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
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
                      className={`ml-1 mt-1.5 text-xs ${password === confirmPassword ? "text-emerald-700" : "text-red-700"}`}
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
                  className="min-h-11 w-full cursor-pointer rounded-xl bg-solid py-3 text-sm font-semibold text-white transition-colors hover:bg-solid-hover disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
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
                    className="min-h-11 cursor-pointer border-none bg-transparent px-2 text-sm text-ink-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                  >
                    <span aria-hidden="true">←</span>{" "}
                    {t("auth.forgot.backToCode")}
                  </button>
                </div>
              </div>
            )}

            {linkStatus !== "verifying" && step === 4 && (
              <div className="animate-fade-up text-center">
                <div
                  aria-hidden="true"
                  className="mx-auto mb-5 flex h-[72px] w-[72px] items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-4xl"
                >
                  🎉
                </div>
                <h1 className="mb-2 font-display text-[38px] leading-[1.02] tracking-[-0.01em] text-ink-950">
                  {t("auth.forgot.successTitle")}
                </h1>
                <p className="mb-6 text-sm leading-relaxed text-ink-600">
                  {t("auth.forgot.successBody")}
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/signin")}
                  className="min-h-11 w-full cursor-pointer rounded-xl bg-solid py-3 text-sm font-semibold text-white transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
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
