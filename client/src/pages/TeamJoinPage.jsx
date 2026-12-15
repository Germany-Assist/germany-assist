import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { getTeamJoinInvite, registerTeamJoin } from "../api/providerTeamApi";
import { useT } from "../i18n";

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

function ProviderIdentity({ provider, t }) {
  const [imageFailed, setImageFailed] = useState(false);
  const name = provider?.name || t("public.teamJoin.providerFallback");
  const initials =
    String(name)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "GA";
  const typeKey =
    provider?.type === "school"
      ? "public.teamJoin.school"
      : provider?.type === "company"
        ? "public.teamJoin.company"
        : "public.teamJoin.providerType";
  return (
    <div className="flex items-center gap-3 rounded-xl border border-paper-line bg-paper-subtle p-3.5">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-solid font-mono text-sm font-semibold text-on-solid">
        {provider?.image && !imageFailed ? (
          <img
            src={provider.image}
            alt={name}
            className="h-full w-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          initials
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-ink-950">
          {name}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
          <span>{t(typeKey)}</span>
          {provider?.isVerified && (
            <span className="inline-flex items-center gap-1 text-emerald-600">
              <BadgeCheck size={13} aria-hidden="true" />
              {t("public.teamJoin.verifiedProvider")}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TeamJoinPage() {
  const t = useT();
  const { token } = useParams();
  const [state, setState] = useState({
    loading: true,
    error: "",
    errorStatus: null,
    invite: null,
  });
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    password: "",
    confirmPassword: "",
  });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    let mounted = true;
    getTeamJoinInvite(token)
      .then((invite) => {
        if (mounted) {
          setState({
            loading: false,
            error: "",
            errorStatus: null,
            invite,
          });
        }
      })
      .catch((err) => {
        if (!mounted) return;
        const status = err?.response?.status || null;
        const serverMessage = err?.response?.data?.message;
        let message = t("public.teamJoin.invalidBody");
        if (status === 410) message = t("public.teamJoin.unavailableBody");
        else if (status && status !== 404 && typeof serverMessage === "string") {
          message = serverMessage;
        }
        setState({
          loading: false,
          error: message,
          errorStatus: status,
          invite: null,
        });
      });
    return () => {
      mounted = false;
    };
  }, [token, t]);

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    if (firstName.length < 2 || lastName.length < 2) {
      setFormError(t("public.teamJoin.nameRequired"));
      return;
    }
    if (!PASSWORD_RULE.test(form.password)) {
      setFormError(t("public.teamJoin.passwordInvalid"));
      return;
    }
    if (form.password !== form.confirmPassword) {
      setFormError(t("public.teamJoin.passwordMismatch"));
      return;
    }
    setSubmitting(true);
    try {
      const result = await registerTeamJoin(token, {
        firstName,
        lastName,
        password: form.password,
      });
      setSuccess({
        email: result?.user?.email || state.invite?.email || "",
        requiresVerification: Boolean(result?.requiresVerification),
        accountReactivated: Boolean(result?.accountReactivated),
      });
    } catch (err) {
      setFormError(
        responseErrorText(err, t("public.teamJoin.registerError")),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const invite = state.invite;
  const providerName = invite?.provider?.name;
  const signInHref = invite?.email
    ? `/signin?email=${encodeURIComponent(invite.email)}&next=${encodeURIComponent("/dashboard")}`
    : "/signin?next=%2Fdashboard";
  const accessIsFinance = invite?.accessLevel === "operations_finance";

  return (
    <main className="min-h-screen bg-paper-subtle px-4 py-6 font-sans text-ink-900 sm:px-6 sm:py-10">
      <div className="mx-auto grid w-full max-w-[980px] overflow-hidden rounded-2xl border border-paper-line bg-white lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-fixed-brand p-10 text-fixed-white lg:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)",
              backgroundSize: "24px 24px",
              maskImage: "linear-gradient(to bottom, #000 0%, transparent 72%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, #000 0%, transparent 72%)",
            }}
          />
          <div className="relative">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-fixed-white/60">
              Germany Assist
            </div>
            <p className="mt-10 font-display text-[42px] leading-[0.98] tracking-[-0.01em] text-fixed-white">
              {providerName
                ? t("public.teamJoin.asideTitle", { provider: providerName })
                : t("public.teamJoin.asideTitleFallback")}
            </p>
            <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-fixed-white/65">
              {t("public.teamJoin.asideBody")}
            </p>
          </div>
          <ul className="relative mt-10 space-y-3 border-t border-fixed-white/10 pt-5 text-[13px] text-fixed-white/75">
            <li className="flex items-start gap-2.5">
              <Users
                className="mt-0.5 h-4 w-4 shrink-0 text-fixed-white/60"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              {t("public.teamJoin.asideOperations")}
            </li>
            <li className="flex items-start gap-2.5">
              <Wallet
                className="mt-0.5 h-4 w-4 shrink-0 text-fixed-white/60"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              {t("public.teamJoin.asideFinance")}
            </li>
          </ul>
        </aside>

        <section className="min-w-0 p-6 sm:p-9">
          <div className="mb-7 flex items-center justify-between gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-500 lg:hidden">
              Germany Assist
            </span>
            <Link
              to="/"
              className="inline-flex min-h-9 items-center text-xs font-medium text-ink-500 underline-offset-4 hover:text-ink-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              {t("public.teamJoin.home")}
            </Link>
          </div>

          {state.loading ? (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 py-12 text-sm text-ink-500"
            >
              <Loader2
                size={18}
                className="animate-spin"
                aria-hidden="true"
              />
              {t("public.teamJoin.checking")}
            </div>
          ) : state.error ? (
            <div>
              <p className="eyebrow">{t("public.teamJoin.unavailableEyebrow")}</p>
              <h1 className="mt-3 font-display text-[36px] leading-[1.02] tracking-[-0.01em] text-ink-950 sm:text-[42px]">
                {t("public.teamJoin.unavailableTitle")}
              </h1>
              <p
                role="alert"
                className="mt-4 text-sm leading-relaxed text-ink-600"
              >
                {state.error}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/signin" className="btn-primary">
                  {t("public.teamJoin.signIn")}
                </Link>
                <Link to="/" className="btn-secondary">
                  {t("public.teamJoin.home")}
                </Link>
              </div>
            </div>
          ) : success ? (
            <div>
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 size={20} aria-hidden="true" />
              </div>
              <h1 className="font-display text-[36px] leading-[1.02] tracking-[-0.01em] text-ink-950 sm:text-[42px]">
                {success.requiresVerification
                  ? t("public.teamJoin.checkEmailTitle")
                  : t("public.teamJoin.restoredTitle")}
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-ink-600">
                {success.requiresVerification
                  ? t("public.teamJoin.checkEmailBody", { email: success.email })
                  : t("public.teamJoin.restoredBody", {
                      provider: providerName || t("public.teamJoin.providerFallback"),
                    })}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to={signInHref} className="btn-primary">
                  {t("public.teamJoin.signIn")}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link to="/" className="btn-secondary">
                  {t("public.teamJoin.home")}
                </Link>
              </div>
            </div>
          ) : invite?.accountState === "already_member" ? (
            <div>
              <p className="eyebrow">{t("public.teamJoin.eyebrow")}</p>
              <h1 className="mt-3 font-display text-[36px] leading-[1.02] tracking-[-0.01em] text-ink-950 sm:text-[42px]">
                {t("public.teamJoin.alreadyMemberTitle")}
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-ink-600">
                {t("public.teamJoin.alreadyMemberBody", {
                  email: invite.email,
                })}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to={signInHref} className="btn-primary">
                  {t("public.teamJoin.signIn")}
                </Link>
                <Link to="/" className="btn-secondary">
                  {t("public.teamJoin.home")}
                </Link>
              </div>
            </div>
          ) : invite?.accountState === "conflict" ? (
            <div>
              <p className="eyebrow">{t("public.teamJoin.eyebrow")}</p>
              <h1 className="mt-3 font-display text-[36px] leading-[1.02] tracking-[-0.01em] text-ink-950 sm:text-[42px]">
                {t("public.teamJoin.conflictTitle")}
              </h1>
              <p
                role="alert"
                className="mt-4 text-sm leading-relaxed text-ink-600"
              >
                {t("public.teamJoin.conflictBody", { email: invite.email })}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="mailto:support@germany-assist.com"
                  className="btn-primary"
                >
                  {t("public.teamJoin.contactSupport")}
                </a>
                <Link to="/" className="btn-secondary">
                  {t("public.teamJoin.home")}
                </Link>
              </div>
            </div>
          ) : (
            <div>
              <p className="eyebrow">{t("public.teamJoin.eyebrow")}</p>
              <h1 className="mt-3 font-display text-[36px] leading-[1.02] tracking-[-0.01em] text-ink-950 sm:text-[42px]">
                {t("public.teamJoin.invitedTitle")}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-ink-600">
                {invite?.inviter?.name
                  ? t("public.teamJoin.invitedBy", {
                      inviter: invite.inviter.name,
                      provider: providerName || t("public.teamJoin.providerFallback"),
                    })
                  : t("public.teamJoin.invitedGeneric", {
                      provider: providerName || t("public.teamJoin.providerFallback"),
                    })}
              </p>

              <div className="mt-6">
                <ProviderIdentity provider={invite.provider} t={t} />
              </div>

              <div className="mt-4 rounded-xl border border-paper-line bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <ShieldCheck
                    size={15}
                    className="text-brand-800"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-ink-950">
                    {accessIsFinance
                      ? t("public.teamJoin.accessFinanceTitle")
                      : t("public.teamJoin.accessOperationsTitle")}
                  </span>
                </div>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-ink-600">
                  <li>{t("public.teamJoin.accessOperationsLine")}</li>
                  {accessIsFinance && (
                    <li>{t("public.teamJoin.accessFinanceLine")}</li>
                  )}
                </ul>
              </div>

              <div className="mt-5 rounded-xl border border-paper-line bg-paper-subtle p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
                  {t("public.teamJoin.invitedEmailLabel")}
                </div>
                <div className="mt-1 break-all text-sm font-medium text-ink-950">
                  {invite.email}
                </div>
                <div className="mt-1 text-[11px] leading-relaxed text-ink-500">
                  {t("public.teamJoin.emailLockedHint")}
                </div>
              </div>

              {invite.accountState === "inactive_member" && (
                <p className="mt-5 rounded-lg border border-paper-line bg-white px-3.5 py-3 text-xs leading-relaxed text-ink-600">
                  {t("public.teamJoin.reactivateNote")}
                </p>
              )}

              <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
                {formError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs leading-relaxed text-red-700"
                  >
                    {formError}
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="team-first-name"
                      className="mb-1.5 block text-xs font-semibold text-ink-900"
                    >
                      {t("public.teamJoin.firstNameLabel")}
                    </label>
                    <input
                      id="team-first-name"
                      className="field"
                      autoComplete="given-name"
                      value={form.firstName}
                      onChange={(event) =>
                        updateField("firstName", event.target.value)
                      }
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="team-last-name"
                      className="mb-1.5 block text-xs font-semibold text-ink-900"
                    >
                      {t("public.teamJoin.lastNameLabel")}
                    </label>
                    <input
                      id="team-last-name"
                      className="field"
                      autoComplete="family-name"
                      value={form.lastName}
                      onChange={(event) =>
                        updateField("lastName", event.target.value)
                      }
                      required
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="team-password"
                    className="mb-1.5 block text-xs font-semibold text-ink-900"
                  >
                    {t("public.teamJoin.passwordLabel")}
                  </label>
                  <input
                    id="team-password"
                    type="password"
                    className="field"
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(event) =>
                      updateField("password", event.target.value)
                    }
                    aria-describedby="team-password-hint"
                    required
                  />
                  <p
                    id="team-password-hint"
                    className="mt-1.5 text-[11px] leading-relaxed text-ink-500"
                  >
                    {t("public.teamJoin.passwordHint")}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="team-password-confirm"
                    className="mb-1.5 block text-xs font-semibold text-ink-900"
                  >
                    {t("public.teamJoin.confirmPasswordLabel")}
                  </label>
                  <input
                    id="team-password-confirm"
                    type="password"
                    className="field"
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={(event) =>
                      updateField("confirmPassword", event.target.value)
                    }
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn-primary w-full"
                  disabled={submitting}
                  aria-busy={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2
                        size={15}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                      {t("public.teamJoin.joining")}
                    </>
                  ) : (
                    <>
                      {invite.accountState === "inactive_member"
                        ? t("public.teamJoin.reactivateCta")
                        : t("public.teamJoin.createCta")}
                      <ArrowRight size={15} aria-hidden="true" />
                    </>
                  )}
                </button>
                <p className="text-[11px] leading-relaxed text-ink-500">
                  {t("public.teamJoin.verifyNote")}
                </p>
              </form>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
