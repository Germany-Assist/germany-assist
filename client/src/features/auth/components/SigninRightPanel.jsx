import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { getErrorMessage } from "../../../api/errorMessages";
import { useT } from "../../../i18n";
import { safeReturnTo } from "../../../utils/safeUrl";
import GoogleLoginButton from "./GoogleLoginButton";

const CODE_LENGTH = 6;

const SigninRightPanel = () => {
  const t = useT();
  const [searchParams] = useSearchParams();
  const next = safeReturnTo(searchParams.get("next")) || "";
  const emailParam = searchParams.get("email") || "";
  const justVerified = searchParams.get("verified") === "1";
  const verifyFailed = searchParams.get("verified") === "error";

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
    if (challenge?.source === "google") return;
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

  const handleGoogle2faChallenge = (result) => {
    if (result?.email) setEmail(result.email);
    setChallenge({
      challengeToken: result.challengeToken,
      source: "google",
    });
    setCode(Array(CODE_LENGTH).fill(""));
    setResendCooldown(30);
    setError("");
    setStatus("");
  };

  const isCodeComplete = code.every((digit) => digit);

  return (
    <div
      id="main-content"
      role="main"
      className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-5 py-12 text-left sm:px-10"
    >
      <div className="w-full max-w-[400px]">
        {verifyFailed && !challenge && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-[13px] text-red-800"
          >
            <AlertCircle
              className="mt-px h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{t("auth.signin.verifyFailed")}</span>
          </div>
        )}

        {justVerified && !challenge && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-[13px] text-emerald-800"
          >
            <CheckCircle2
              className="mt-px h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span className="flex flex-col gap-0.5">
              <span className="font-medium">
                {t("auth.signin.verifiedTitle")}
              </span>
              <span>{t("auth.signin.verified")}</span>
            </span>
          </div>
        )}

        {challenge ? (
          <>
            <p className="eyebrow">{t("auth.2fa.title")}</p>
            <h1 className="mt-3 font-display text-[38px] leading-[1.02] tracking-[-0.01em] text-[rgb(var(--ink-900))]">
              {t("auth.2fa.title")}
            </h1>
            <p className="mb-6 mt-3 text-[13.5px] leading-relaxed text-[rgb(var(--ink-500))]">
              {t("auth.2fa.subtitle")}
            </p>

            <div className="mb-4 flex items-center gap-2.5 rounded-lg border border-[rgb(var(--paper-line))] bg-[rgb(var(--paper-subtle))] p-3 text-[13px] text-[rgb(var(--ink-900))]">
              <ShieldCheck
                size={16}
                className="flex-shrink-0 text-[rgb(var(--ink-900))]"
                aria-hidden="true"
              />
              <span className="break-all">{email}</span>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-[13px] text-red-800"
              >
                <AlertCircle
                  className="mt-px h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{error}</span>
              </div>
            )}
            {status && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-[13px] text-emerald-800"
              >
                <CheckCircle2
                  className="mt-px h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{status}</span>
              </div>
            )}

            <form onSubmit={handleVerify2fa}>
              <fieldset>
                <legend className="mb-2 block text-[13px] font-medium text-[rgb(var(--ink-900))]">
                  {t("auth.2fa.label")}
                </legend>
                <div className="mb-5 grid grid-cols-6 gap-2">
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
                      className={`h-12 w-full min-w-0 rounded-lg border text-center text-lg font-medium text-[rgb(var(--ink-900))] outline-none transition-colors sm:h-14 ${
                        digit ? "border-[rgb(var(--ink-900))] bg-white" : "border-[rgb(var(--paper-line))]"
                      } focus:border-[rgb(var(--c-green-700))] focus:ring-1 focus:ring-[rgb(var(--ink-900))] ${
                        error ? "border-red-500 bg-red-50" : ""
                      }`}
                    />
                  ))}
                </div>
              </fieldset>

              <button
                type="submit"
                disabled={isPending || !isCodeComplete}
                className="btn-primary w-full disabled:opacity-40"
              >
                {isPending ? t("auth.2fa.verifying") : t("auth.2fa.verify")}
              </button>
              {isPending && (
                <p role="status" aria-live="polite" className="sr-only">
                  {t("auth.2fa.pending")}
                </p>
              )}

              <div
                className={`mt-4 flex flex-col gap-1 sm:flex-row sm:items-center ${
                  challenge?.source === "google"
                    ? "sm:justify-end"
                    : "sm:justify-between"
                }`}
              >
                {challenge?.source !== "google" && (
                  <button
                    type="button"
                    onClick={handleResend2fa}
                    disabled={resendCooldown > 0 || isResending}
                    className="inline-flex min-h-11 items-center px-0 text-left text-[13px] font-medium text-[rgb(var(--ink-900))] underline decoration-[rgb(var(--ink-200))] underline-offset-4 hover:decoration-[rgb(var(--ink-900))] disabled:cursor-not-allowed disabled:text-[rgb(var(--ink-500))] disabled:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                  >
                    {isResending
                      ? t("auth.2fa.resending")
                      : resendCooldown > 0
                        ? `${t("auth.2fa.resend")} (${resendCooldown}s)`
                        : t("auth.2fa.resend")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleBackToCredentials}
                  className="inline-flex min-h-11 items-center px-0 text-left text-[13px] text-[rgb(var(--ink-500))] hover:text-[rgb(var(--ink-900))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                >
                  ← {t("auth.2fa.back")}
                </button>
              </div>
            </form>
          </>
        ) : (
          <>
            <p className="eyebrow">{t("auth.signin.eyebrow")}</p>
            <h1 className="mt-3 font-display text-[40px] leading-[1.02] tracking-[-0.01em] text-[rgb(var(--ink-900))]">
              {t("auth.signin.title")}
            </h1>
            <p className="mb-6 mt-3 text-[13.5px] leading-relaxed text-[rgb(var(--ink-500))]">
              {t("auth.signin.subtitle")}
            </p>

            {next && (
              <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.08em] text-[rgb(var(--ink-500))]">
                {t("auth.signin.redirectHint")}
              </p>
            )}

            <div className="mb-4 flex flex-col gap-2">
              <GoogleLoginButton
                signin={true}
                onRequires2fa={handleGoogle2faChallenge}
                authStyle={
                  "flex items-center justify-center gap-2.5 w-full min-h-11 py-[11px] border border-[rgb(var(--paper-line))] rounded-full bg-white text-[13px] font-medium text-[rgb(var(--ink-900))] cursor-pointer transition-colors hover:border-[rgb(var(--ink-300))] hover:bg-[rgb(var(--paper-subtle))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                }
                setError={setError}
                rememberMe={rememberMe}
                returnTo={next || undefined}
              />
            </div>

            <div className="mb-5 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[rgb(var(--ink-400))]">
              <span className="h-px flex-1 bg-[rgb(var(--paper-line))]" aria-hidden="true" />
              {t("auth.signin.orEmail")}
              <span className="h-px flex-1 bg-[rgb(var(--paper-line))]" aria-hidden="true" />
            </div>

            {error && (
              <div
                id="signin-error"
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-[13px] text-red-800"
              >
                <AlertCircle
                  className="mt-px h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-4">
                <label
                  htmlFor="signin-email"
                  className="mb-1.5 block text-[13px] font-medium text-[rgb(var(--ink-900))]"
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
                  className="field"
                />
              </div>

              <div className="mb-4">
                <label
                  htmlFor="signin-password"
                  className="mb-1.5 block text-[13px] font-medium text-[rgb(var(--ink-900))]"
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
                    className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[rgb(var(--ink-500))] hover:text-[rgb(var(--ink-900))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                  >
                    {showPassword ? (
                      <EyeOff size={17} aria-hidden="true" />
                    ) : (
                      <Eye size={17} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="mb-5 flex items-center justify-between gap-3">
                <label className="flex min-h-11 cursor-pointer select-none items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-[rgb(var(--ink-200))] accent-[rgb(var(--ink-900))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                  />
                  <span className="text-[13px] text-[rgb(var(--ink-500))]">
                    {t("auth.signin.remember")}
                  </span>
                </label>
                <Link
                  to="/forgot-password"
                  className="inline-flex min-h-11 items-center text-[13px] font-medium text-[rgb(var(--ink-900))] no-underline hover:underline"
                >
                  {t("auth.signin.forgot")}
                </Link>
              </div>

              <button
                type="submit"
                disabled={isPending}
                aria-busy={isPending}
                className="btn-primary w-full disabled:opacity-40"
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

            <div className="mt-6 text-center text-[13px] text-[rgb(var(--ink-500))]">
              {t("auth.signin.noAccount")}{" "}
              <Link
                to="/signup"
                className="font-medium text-[rgb(var(--ink-900))] no-underline underline-offset-4 hover:underline"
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
