import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Loader2, UserPlus } from "lucide-react";
import {
  acceptEmployerInvite,
  validateEmployerInvite,
} from "../../../api/employerPortalApi";
import { useAuth } from "../../../contexts/AuthContext";
import { useT } from "../../../i18n";

const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^a-zA-Z0-9]).{8,}$/;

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
 * /join/employer/:token — invite-only employer signup (ADR 0015 §3.3.1).
 * Separate flow from the public role chooser; the public signup page is
 * untouched. An admin invite onboards a new employer (company profile); an
 * employer_root team invite onboards a rep (account details only). The raw
 * token stays in the URL through the whole flow.
 */
export default function EmployerJoinPage() {
  const t = useT();
  const { token } = useParams();
  const { adoptSession } = useAuth();

  const [state, setState] = useState({ loading: true, invite: null });
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    consent: false,
    companyName: "",
    about: "",
    website: "",
    city: "",
    industry: "",
  });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let mounted = true;
    validateEmployerInvite(token)
      .then((result) => {
        if (!mounted) return;
        if (result?.valid) {
          setState({ loading: false, invite: result });
          setForm((prev) => ({
            ...prev,
            email: result.email || prev.email,
            companyName: result.companyName || prev.companyName,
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
  }, [token]);

  const updateField = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const isTeamInvite = state.invite?.kind === "team";

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!PASSWORD_RULE.test(form.password)) {
      setFormError(t("public.teamJoin.passwordInvalid"));
      return;
    }
    if (!form.consent) {
      // ADR 0015 review L3: use a dedicated validation message, not the
      // checkbox label, so the error reads as an error.
      setFormError(t("employer.join.consentRequired"));
      return;
    }
    setSubmitting(true);
    try {
      const result = await acceptEmployerInvite(token, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        password: form.password,
        ...(!isTeamInvite
          ? {
              companyName: form.companyName.trim(),
              about: form.about.trim(),
              website: form.website.trim(),
              city: form.city.trim(),
              industry: form.industry.trim(),
            }
          : {}),
      });
      adoptSession(result.user, result.accessToken);
      setDone(true);
    } catch (err) {
      setFormError(responseErrorText(err, t("employer.join.errorGeneric")));
    } finally {
      setSubmitting(false);
    }
  };

  if (state.loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4 font-sans text-ink-900">
        <p className="inline-flex items-center gap-2 text-sm text-ink-600" role="status">
          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          {t("employer.join.checking")}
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
            {t("employer.join.invalidTitle")}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-600">
            {t("employer.join.invalidBody")}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="mailto:hello@germany-assist.com" className="btn-primary">
              {t("employer.join.contactUs")}
            </a>
            <Link to="/signin" className="btn-secondary">
              {t("employer.join.signIn")}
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
            {t("employer.join.title")}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-600" role="status">
            {t("employer.join.verifyNotice")}
          </p>
          <div className="mt-7">
            <Link to="/signin" className="btn-primary">
              {t("employer.join.goToSignIn")}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-paper px-4 py-6 font-sans text-ink-900 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-[480px] rounded-2xl border border-paper-line bg-white p-7 sm:p-9">
        <div className="font-sans text-xs font-semibold tracking-[0.01em] text-brand-800">
          {t("employer.join.eyebrow")}
        </div>
        <h1 className="mt-4 font-display text-[34px] leading-[1.04] tracking-[-0.01em] text-ink-950">
          {t("employer.join.title")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-600">
          {isTeamInvite
            ? t("employer.join.teamSubtitle", { company: state.invite.companyName })
            : t("employer.join.subtitle")}
        </p>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
          {formError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-900">
              {t("employer.join.firstName")}
              <input
                className="field"
                value={form.firstName}
                onChange={(e) => updateField("firstName", e.target.value)}
                autoComplete="given-name"
                required
              />
            </label>
            <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-900">
              {t("employer.join.lastName")}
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
            {t("employer.join.email")}
            <input
              className="field"
              type="email"
              value={form.email}
              autoComplete="email"
              required
              readOnly
            />
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-900">
            {t("employer.join.password")}
            <input
              className="field"
              type="password"
              value={form.password}
              onChange={(e) => updateField("password", e.target.value)}
              autoComplete="new-password"
              required
            />
          </label>

          {!isTeamInvite && (
            <>
              <div className="mt-2 border-t border-paper-line pt-4 text-[13px] font-semibold text-ink-900">
                {t("employer.join.stepCompany")}
              </div>
              <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-900">
                {t("employer.join.companyName")}
                <input
                  className="field"
                  value={form.companyName}
                  onChange={(e) => updateField("companyName", e.target.value)}
                  required
                />
              </label>
              <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-900">
                {t("employer.join.about")}
                <textarea
                  className="field"
                  rows={3}
                  value={form.about}
                  onChange={(e) => updateField("about", e.target.value)}
                />
              </label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-900">
                  {t("employer.join.website")}
                  <input
                    className="field"
                    type="url"
                    value={form.website}
                    onChange={(e) => updateField("website", e.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-900">
                  {t("employer.join.city")}
                  <input
                    className="field"
                    value={form.city}
                    onChange={(e) => updateField("city", e.target.value)}
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-900">
                {t("employer.join.industry")}
                <input
                  className="field"
                  value={form.industry}
                  onChange={(e) => updateField("industry", e.target.value)}
                />
              </label>
            </>
          )}

          <label className="flex items-start gap-2 text-[13px] text-ink-700">
            <input
              type="checkbox"
              checked={form.consent}
              onChange={(e) => updateField("consent", e.target.checked)}
              className="mt-1 h-4 w-4"
              required
            />
            <span>{t("employer.join.consent")}</span>
          </label>

          <button type="submit" className="btn-primary mt-2 w-full" disabled={submitting}>
            {submitting ? t("employer.join.submitting") : t("employer.join.submit")}
          </button>
        </form>

        <p className="mt-5 text-[13px] text-ink-600">
          {t("employer.join.haveAccount")}{" "}
          <Link to="/signin" className="font-semibold text-brand-800 underline underline-offset-2">
            {t("employer.join.signIn")}
          </Link>
        </p>
      </div>
    </main>
  );
}
