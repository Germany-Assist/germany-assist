import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { getErrorMessage } from "../../../api/errorMessages";
import { useT } from "../../../i18n";
import GoogleLoginButton from "./GoogleLoginButton";

const CODE_LENGTH = 6;

const SigninRightPanel = () => {
  const t = useT();
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next") || "";
  const emailParam = searchParams.get("email") || "";
  const justVerified = searchParams.get("verified") === "1";

  const [email, setEmail] = useState(emailParam);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState(Array(CODE_LENGTH).fill(""));
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);

  const codeRefs = useRef([]);
  const { login, complete2faLogin } = useAuth();

  useEffect(() => {
    setEmail(emailParam);
  }, [emailParam]);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timeout = setTimeout(
      () => setResendCooldown((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearTimeout(timeout);
  }, [resendCooldown]);

  useEffect(() => {
    if (challenge) codeRefs.current[0]?.focus();
  }, [challenge]);

  const validateCredentials = () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError(t("auth.signin.emailRequired"));
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(t("auth.signin.emailInvalid"));
      return false;
    }
    if (!password) {
      setError(t("auth.signin.passwordRequired"));
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatus("");

    if (!validateCredentials()) return;

    setIsPending(true);
    try {
      const result = await login(
        { email: email.trim(), password, rememberMe },
        { returnTo: next || undefined },
      );

      if (result?.requires2fa) {
        setChallenge({ challengeToken: result.challengeToken });
        setCode(Array(CODE_LENGTH).fill(""));
        setResendCooldown(30);
      }
    } catch (err) {
      setError(getErrorMessage(err, t("common.error")));
    } finally {
      setIsPending(false);
    }
  };

  const fillCode = (rawValue) => {
    const digits = rawValue.replace(/\D/g, "").slice(0, CODE_LENGTH);
    if (!digits) return;
    const nextCode = Array(CODE_LENGTH).fill("");
    digits.split("").forEach((char, index) => {
      nextCode[index] = char;
    });
    setCode(nextCode);
    setError("");
    codeRefs.current[Math.min(digits.length, CODE_LENGTH - 1)]?.focus();
  };

  const handleCodeChange = (index, value) => {
    setError("");
    if (value.length > 1) {
      fillCode(value);
      return;
    }
    const digit = value.replace(/\D/g, "");
    const nextCode = [...code];
    nextCode[index] = digit;
    setCode(nextCode);
    if (digit && index < CODE_LENGTH - 1) {
      codeRefs.current[index + 1]?.focus();
    }
  };

  const handleCodeKeyDown = (index, e) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      codeRefs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      codeRefs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      e.preventDefault();
      codeRefs.current[index + 1]?.focus();
    }
  };

  const handleCodePaste = (e) => {
    const pasted = e.clipboardData?.getData("text") || "";
    if (pasted) {
      e.preventDefault();
      fillCode(pasted);
    }
  };

  const handleVerify2fa = async (e) => {
    e.preventDefault();
    const enteredCode = code.join("");
    setStatus("");
    if (enteredCode.length !== CODE_LENGTH) {
      setError(t("auth.2fa.codeRequired"));
      return;
    }

    setError("");
    setIsPending(true);
    try {
      await complete2faLogin(
        { challengeToken: challenge?.challengeToken, code: enteredCode },
        { returnTo: next || undefined },
      );
    } catch (err) {
      setError(getErrorMessage(err, t("auth.2fa.invalid")));
      setCode(Array(CODE_LENGTH).fill(""));
      codeRefs.current[0]?.focus();
    } finally {
      setIsPending(false);
    }
  };

  const handleResend2fa = async () => {
    if (resendCooldown > 0 || isResending || isPending) return;
    setError("");
    setStatus("");
    setIsResending(true);
    try {
      const result = await login(
        { email: email.trim(), password, rememberMe },
        { returnTo: next || undefined },
      );
      if (result?.requires2fa) {
        setChallenge({ challengeToken: result.challengeToken });
        setCode(Array(CODE_LENGTH).fill(""));
        setResendCooldown(30);
        setStatus(t("auth.2fa.sent"));
        codeRefs.current[0]?.focus();
      }
    } catch (err) {
      setError(getErrorMessage(err, t("common.error")));
    } finally {
      setIsResending(false);
    }
  };

  const handleBackToCredentials = () => {
    setChallenge(null);
    setCode(Array(CODE_LENGTH).fill(""));
    setError("");
    setStatus("");
  };

  const isCodeComplete = code.every((digit) => digit);

  return (
    <div
      id="main-content"
      role="main"
      className="flex-1 flex flex-col justify-center items-center py-9 px-5 overflow-y-auto text-left"
    >
      <div className="w-full max-w-[560px]">
        {justVerified && !challenge && (
          <div
            role="status"
            className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-sm mb-4"
          >
            <span aria-hidden="true">✓</span>
            <span>{t("auth.signin.verified")}</span>
          </div>
        )}

        {challenge ? (
          <>
            <div className="text-[0.6rem] font-bold text-[#3f75e7] tracking-widest mb-1 uppercase">
              {t("auth.2fa.title")}
            </div>
            <h1 className="text-[1.35rem] font-bold text-[#111827] tracking-tight mb-1">
              {t("auth.2fa.title")}
            </h1>
            <p className="text-[0.83rem] text-[#6B7280] mb-5 leading-relaxed">
              {t("auth.2fa.subtitle")}
            </p>

            <div className="flex items-center gap-2 p-3 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] text-sm text-[#111827] mb-4">
              <ShieldCheck
                size={18}
                className="text-[#024CEE] flex-shrink-0"
                aria-hidden="true"
              />
              <span className="break-all">{email}</span>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm mb-3.5"
              >
                <span aria-hidden="true">⚠</span>
                <span>{error}</span>
              </div>
            )}
            {status && (
              <div
                role="status"
                className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-sm mb-3.5"
              >
                <span aria-hidden="true">✓</span>
                <span>{status}</span>
              </div>
            )}

            <form onSubmit={handleVerify2fa}>
              <fieldset>
                <legend className="block text-xs font-medium text-[#111827] mb-2">
                  {t("auth.2fa.label")}
                </legend>
                <div className="grid grid-cols-6 gap-2 mb-4">
                  {code.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => (codeRefs.current[index] = el)}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleCodeChange(index, e.target.value)}
                      onKeyDown={(e) => handleCodeKeyDown(index, e)}
                      onPaste={handleCodePaste}
                      onFocus={(e) => e.target.select()}
                      aria-label={`${t("auth.2fa.codeLabel")} ${index + 1} / ${CODE_LENGTH}`}
                      aria-invalid={error ? "true" : "false"}
                      className={`w-full min-w-0 h-12 sm:h-14 border-2 rounded-xl text-center text-lg font-bold text-[#111827] bg-white outline-none transition-all ${
                        digit ? "border-[#024CEE] bg-[#EBF4FF]" : "border-[#E5E7EB]"
                      } focus:border-[#024CEE] focus:shadow-[0_0_0_3px_rgba(2,76,238,0.1)] ${
                        error ? "border-red-500 bg-[#FEF2F2]" : ""
                      }`}
                    />
                  ))}
                </div>
              </fieldset>

              <button
                type="submit"
                disabled={isPending || !isCodeComplete}
                className="w-full min-h-11 py-3 rounded-lg bg-[#024CEE] text-white font-semibold text-sm cursor-pointer transition-all hover:bg-[#0341cc] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024CEE]"
              >
                {isPending ? t("auth.2fa.verifying") : t("auth.2fa.verify")}
              </button>
              {isPending && (
                <p role="status" aria-live="polite" className="sr-only">
                  {t("auth.2fa.pending")}
                </p>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-3">
                <button
                  type="button"
                  onClick={handleResend2fa}
                  disabled={resendCooldown > 0 || isResending}
                  className="min-h-11 px-2 text-sm text-[#024CEE] font-medium bg-transparent border-none cursor-pointer underline-offset-2 hover:underline disabled:text-[#6B7280] disabled:no-underline disabled:cursor-not-allowed text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024CEE]"
                >
                  {isResending
                    ? t("auth.2fa.resending")
                    : resendCooldown > 0
                      ? `${t("auth.2fa.resend")} (${resendCooldown}s)`
                      : t("auth.2fa.resend")}
                </button>
                <button
                  type="button"
                  onClick={handleBackToCredentials}
                  className="min-h-11 px-2 text-sm text-[#6B7280] bg-transparent border-none cursor-pointer hover:text-[#111827] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024CEE]"
                >
                  ← {t("auth.2fa.back")}
                </button>
              </div>
            </form>
          </>
        ) : (
          <>
            <div className="text-[0.6rem] font-bold text-[#3f75e7] tracking-widest mb-1 uppercase">
              {t("auth.signin.eyebrow")}
            </div>
            <h1 className="text-[1.35rem] font-bold text-[#111827] tracking-tight mb-1">
              {t("auth.signin.title")}
            </h1>
            <p className="text-[0.83rem] text-[#6B7280] mb-5 leading-relaxed">
              {t("auth.signin.subtitle")}
            </p>

            {next && (
              <p className="text-xs text-[#6B7280] mb-4">
                {t("auth.signin.redirectHint")}
              </p>
            )}

            <div className="flex flex-col gap-2.25 mb-4">
              <GoogleLoginButton
                signin={true}
                authStyle={
                  "flex items-center justify-center gap-2.5 w-full min-h-11 py-[11px] border border-[#E5E7EB] rounded-[10px] bg-white text-[0.86rem] font-medium text-[#111827] cursor-pointer transition-all hover:bg-[#F9FAFB] hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024CEE]"
                }
                setError={setError}
                rememberMe={rememberMe}
                returnTo={next || undefined}
              />
            </div>

            <div className="flex items-center gap-3 mb-4 text-[0.76rem] text-[#6B7280]">
              <span className="flex-1 h-px bg-[#E5E7EB]" aria-hidden="true" />
              {t("auth.signin.orEmail")}
              <span className="flex-1 h-px bg-[#E5E7EB]" aria-hidden="true" />
            </div>

            {error && (
              <div
                id="signin-error"
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm mb-3.5"
              >
                <span aria-hidden="true">⚠</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-2.5">
                <label
                  htmlFor="signin-email"
                  className="block text-xs font-medium text-[#111827] mb-1.5"
                >
                  {t("auth.signin.emailLabel")}
                </label>
                <input
                  id="signin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  placeholder={t("auth.emailPlaceholder")}
                  aria-invalid={error ? "true" : "false"}
                  aria-describedby={error ? "signin-error" : undefined}
                  className="w-full h-11 px-3 border border-[#E5E7EB] rounded-lg text-sm text-[#111827] bg-white outline-none transition-all focus:border-[#024CEE] focus:shadow-[0_0_0_3px_rgba(2,76,238,0.07)]"
                />
              </div>

              <div className="mb-2.5">
                <label
                  htmlFor="signin-password"
                  className="block text-xs font-medium text-[#111827] mb-1.5"
                >
                  {t("auth.signin.passwordLabel")}
                </label>
                <div className="relative">
                  <input
                    id="signin-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                    placeholder={t("auth.signin.passwordPlaceholder")}
                    aria-invalid={error ? "true" : "false"}
                    aria-describedby={error ? "signin-error" : undefined}
                    className="w-full h-11 px-3 pr-12 border border-[#E5E7EB] rounded-lg text-sm text-[#111827] bg-white outline-none transition-all focus:border-[#024CEE] focus:shadow-[0_0_0_3px_rgba(2,76,238,0.07)]"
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
                    className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#111827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024CEE]"
                  >
                    {showPassword ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between mb-3.5 gap-3">
                <label className="flex items-center gap-2.5 min-h-11 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-[#E5E7EB] accent-[#024CEE] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024CEE]"
                  />
                  <span className="text-sm text-[#6B7280]">
                    {t("auth.signin.remember")}
                  </span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm text-[#024CEE] no-underline font-medium hover:underline min-h-11 inline-flex items-center"
                >
                  {t("auth.signin.forgot")}
                </Link>
              </div>

              <button
                type="submit"
                disabled={isPending}
                aria-busy={isPending}
                className="w-full min-h-11 py-3 rounded-lg bg-[#024CEE] text-white font-semibold text-sm cursor-pointer transition-all hover:bg-[#0341cc] hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024CEE]"
                style={{ boxShadow: "0 2px 10px rgba(2,76,238,0.18)" }}
              >
                {isPending ? (
                  <>
                    <span className="spinner" aria-hidden="true"></span>
                    {t("auth.signin.submitting")}
                  </>
                ) : (
                  t("auth.signin.submit")
                )}
              </button>
              {isPending && (
                <p role="status" aria-live="polite" className="sr-only">
                  {t("auth.signin.submitting")}
                </p>
              )}
            </form>

            <div className="text-center mt-3.5 text-sm text-[#6B7280]">
              {t("auth.signin.noAccount")}{" "}
              <Link
                to="/signup"
                className="text-[#024CEE] font-semibold no-underline hover:underline"
              >
                {t("auth.signin.createAccount")}
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default SigninRightPanel;
