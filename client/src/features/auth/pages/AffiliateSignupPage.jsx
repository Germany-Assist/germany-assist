import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Loader2, UserPlus } from "lucide-react";
import {
  affiliateSignupRequest,
  validateAffiliateInvite,
} from "../../../api/affiliatePortalApi";
import { api } from "../../../api/client";
import { GOOGLE_CLIENT_ID } from "../../../config/api";
import { useAuth } from "../../../contexts/AuthContext";
import { useT } from "../../../i18n";

const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^a-zA-Z0-9]).{8,}$/;
const GOOGLE_GSI_SRC = "https://accounts.google.com/gsi/client";

function responseErrorText(error, fallback) {
  const message = error?.response?.data?.message;
  if (Array.isArray(message?.errors)) {
    return message.errors.map((item) => item.msg).filter(Boolean).join(", ");
  }
  if (typeof message === "string" && message.trim()) return message;
  if (typeof message?.publicMessage === "string") return message.publicMessage;
  return fallback;
}

/**
 * /affiliate-signup/:code — invite-only affiliate signup (ADR 0014 D7).
 * Separate flow from the public client/provider/company signup; the public
 * role chooser is untouched. Google signup is offered next to email/password;
 * the invite code stays in the URL through the whole flow.
 */
export default function AffiliateSignupPage() {
  const t = useT();
  const { code } = useParams();
  const navigate = useNavigate();
  const { adoptSession } = useAuth();

  const [state, setState] = useState({ loading: true, invite: null });
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });
  const [googleTicket, setGoogleTicket] = useState(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const googleButtonRef = useRef(null);

  // Validate the invite code.
  useEffect(() => {
    let mounted = true;
    validateAffiliateInvite(code)
      .then((result) => {
        if (!mounted) return;
        if (result?.valid) {
          setState({ loading: false, invite: result });
          setForm((prev) => ({
            ...prev,
            email: result.email || prev.email,
          }));
        } else {
          setState({ loading: false, invite: null });
        }
      })
      .catch(() => {
        if (mounted) setState({ loading: false, invite: null });
      });
    return () => {
      mounted = false;
    };
  }, [code]);

  // Render the Google button once the invite is valid. The credential
  // callback exchanges the Google identity for a signup ticket; the invite
  // code never leaves the URL, so the OAuth round-trip cannot lose it.
  useEffect(() => {
    if (state.loading || !state.invite || googleTicket) return undefined;
    let cancelled = false;

    const handleCredential = async (response) => {
      setFormError("");
      try {
        const res = await api.post(
          "/auth/google/signin",
          { payload: { credential: response.credential } },
          { skipAuthRefresh: true },
        );
        const result = res.data;
        if (result?.needsSignup) {
          setGoogleTicket(result.signupTicket);
          setForm((prev) => ({
            ...prev,
            email: result.profile?.email || prev.email,
            firstName: prev.firstName || result.profile?.firstName || "",
            lastName: prev.lastName || result.profile?.lastName || "",
          }));
        } else if (result?.accessToken) {
          // Existing account: adopt the session and continue to the dashboard.
          adoptSession(result.user, result.accessToken);
          navigate("/dashboard", { replace: true });
        }
      } catch (err) {
        setFormError(responseErrorText(err, t("affiliate.signup.errorGeneric")));
      }
    };

    const initialize = () => {
      if (cancelled || !window.google?.accounts?.id || !googleButtonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredential,
        auto_select: false,
        context: "signup",
      });
      googleButtonRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: "outline",
        size: "large",
        text: "signup_with",
        width: 320,
      });
    };

    if (window.google?.accounts?.id) {
      initialize();
      return () => {
        cancelled = true;
      };
    }
    const script = document.createElement("script");
    script.src = GOOGLE_GSI_SRC;
    script.async = true;
    script.defer = true;
    script.onload = initialize;
    document.head.appendChild(script);
    return () => {
      cancelled = true;
    };
  }, [state.loading, state.invite, googleTicket, adoptSession, navigate, t]);

  const updateField = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const email = form.email.trim();
    if (!googleTicket && !PASSWORD_RULE.test(form.password)) {
      setFormError(t("public.teamJoin.passwordInvalid"));
      return;
    }
    setSubmitting(true);
    try {
      const result = await affiliateSignupRequest({
        firstName,
        lastName,
        email,
        ...(googleTicket
          ? { googleSignupTicket: googleTicket }
          : { password: form.password }),
        inviteCode: code,
      });
      adoptSession(result.user, result.accessToken);
      setDone({ google: Boolean(googleTicket), email: result.user?.email || email });
    } catch (err) {
      setFormError(responseErrorText(err, t("affiliate.signup.errorGeneric")));
    } finally {
      setSubmitting(false);
    }
  };

  if (state.loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4 font-sans text-ink-900">
        <p className="inline-flex items-center gap-2 text-sm text-ink-600" role="status">
          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          {t("affiliate.signup.checking")}
        </p>
      </main>
    );
  }

  if (!state.invite) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-10 font-sans text-ink-900">
        <div className="w-full max-w-[460px] rounded-2xl border border-paper-line bg-white p-7 sm:p-9">
          <div className="font-sans text-xs font-semibold tracking-[0.01em] text-brand-800">
            Germany Assist
          </div>
          <div className="mt-6 inline-flex h-11 w-11 items-center justify-center rounded-full bg-paper-subtle text-ink-700">
            <UserPlus size={19} aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-[34px] leading-[1.04] tracking-[-0.01em] text-ink-950">
            {t("affiliate.signup.invalidTitle")}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-600">
            {t("affiliate.signup.invalidBody")}
          </p>
          <div className="mt-7">
            <Link to="/signin" className="btn-secondary">
              {t("affiliate.signup.signIn")}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (done) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-10 font-sans text-ink-900">
        <div className="w-full max-w-[460px] rounded-2xl border border-paper-line bg-white p-7 sm:p-9">
          <h1 className="font-display text-[34px] leading-[1.04] tracking-[-0.01em] text-ink-950">
            {t("affiliate.signup.title")}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-600" role="status">
            {done.google
              ? t("affiliate.signup.googleNotice")
              : t("affiliate.signup.verifyNotice")}
          </p>
          <div className="mt-7">
            {done.google ? (
              <Link to="/dashboard" className="btn-primary">
                {t("affiliate.signup.continueToDashboard")}
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            ) : (
              <Link to="/signin" className="btn-primary">
                {t("affiliate.signup.signIn")}
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </main>
    );
  }

  const rate = `${Math.round(Number(state.invite.commissionRate ?? 0.01) * 10000) / 100}%`;

  return (
    <main className="min-h-screen bg-paper px-4 py-6 font-sans text-ink-900 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-[480px] rounded-2xl border border-paper-line bg-white p-7 sm:p-9">
        <div className="font-sans text-xs font-semibold tracking-[0.01em] text-brand-800">
          {t("affiliate.signup.eyebrow")}
        </div>
        <h1 className="mt-4 font-display text-[34px] leading-[1.04] tracking-[-0.01em] text-ink-950">
          {t("affiliate.signup.title")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-600">
          {t("affiliate.signup.subtitle", { rate })}
        </p>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-500">
          {t("affiliate.signup.thresholdNote", { minimum: "50" })}
        </p>

        {!googleTicket && (
          <>
            <div className="mt-6" ref={googleButtonRef} />
            <div className="my-5 flex items-center gap-4">
              <div className="h-px flex-1 bg-ink-200" aria-hidden="true" />
              <span className="text-[12px] font-medium text-ink-600">
                {t("affiliate.signup.or")}
              </span>
              <div className="h-px flex-1 bg-ink-200" aria-hidden="true" />
            </div>
          </>
        )}

        <form onSubmit={submit} className="flex flex-col gap-4" noValidate={false}>
          {formError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-900">
              {t("affiliate.signup.firstName")}
              <input
                className="field"
                value={form.firstName}
                onChange={(e) => updateField("firstName", e.target.value)}
                autoComplete="given-name"
                required
              />
            </label>
            <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-900">
              {t("affiliate.signup.lastName")}
              <input
                className="field"
                value={form.lastName}
                onChange={(e) => updateField("lastName", e.target.value)}
                autoComplete="family-name"
                required
              />
            </label>
          </div>
          <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-900">
            {t("affiliate.signup.email")}
            <input
              className="field"
              type="email"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              autoComplete="email"
              required
              readOnly={Boolean(state.invite.email) || Boolean(googleTicket)}
            />
          </label>
          {!googleTicket && (
            <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-900">
              {t("affiliate.signup.password")}
              <input
                className="field"
                type="password"
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
                autoComplete="new-password"
                required
              />
            </label>
          )}
          <button type="submit" className="btn-primary mt-2 w-full" disabled={submitting}>
            {submitting
              ? t("affiliate.signup.submitting")
              : t("affiliate.signup.submit")}
          </button>
        </form>

        <p className="mt-5 text-[13px] text-ink-600">
          {t("affiliate.signup.haveAccount")}{" "}
          <Link to="/signin" className="font-semibold text-brand-800 underline underline-offset-2">
            {t("affiliate.signup.signIn")}
          </Link>
        </p>
      </div>
    </main>
  );
}
