import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Laptop,
  Plane,
} from "lucide-react";
import { useT } from "../../../i18n";
import { useAuth } from "../../../contexts/AuthContext";
import SignupStepHeader from "./SignupStepHeader";
import GoogleLoginButton from "./GoogleLoginButton";
import { SIGNUP_ROLES } from "../signupRoles";

const CHOICES = [
  { role: SIGNUP_ROLES.client, Icon: Plane },
  { role: SIGNUP_ROLES.freelancer, Icon: Laptop },
  { role: SIGNUP_ROLES.company, Icon: Building2 },
];

const SignupRoleChooser = () => {
  const t = useT();
  const { googleSignupIntent, discardGoogleSignupIntent } = useAuth();
  const [googleError, setGoogleError] = useState("");
  const googlePending = Boolean(googleSignupIntent?.profile?.email);
  const googleButtonStyle =
    "flex min-h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-ink-300 bg-white px-4 py-3 text-sm font-medium text-ink-900 transition-colors hover:border-brand-600 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

  return (
    <div className="w-full max-w-[560px] animate-fade-up text-left">
      <SignupStepHeader
        title={t("auth.chooser.title")}
        subtitle={t("auth.chooser.subtitle")}
      />

      {googleError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span>{googleError}</span>
        </div>
      )}

      {googlePending ? (
        <div
          role="status"
          className="mb-6 rounded-2xl border border-paper-line bg-white p-4 sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border border-paper-line bg-brand-50 text-brand-800">
              <CheckCircle2
                className="h-5 w-5"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-medium text-ink-950">
                {t("auth.google.pendingTitle")}
              </p>
              <p
                dir="ltr"
                className="mt-1 break-all text-[13px] font-medium text-ink-800"
              >
                {googleSignupIntent.profile.email}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-ink-600">
                {t("auth.google.pendingBody")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              discardGoogleSignupIntent();
              setGoogleError("");
            }}
            className="mt-2 inline-flex min-h-11 items-center px-1 text-[12px] font-medium text-brand-800 underline underline-offset-2 hover:text-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            {t("auth.google.changeAccount")}
          </button>
        </div>
      ) : (
        <div className="mb-6">
          <GoogleLoginButton
            signin={false}
            authStyle={googleButtonStyle}
            setError={setGoogleError}
          />
          <p className="mt-2 text-[12px] leading-relaxed text-ink-600">
            {t("auth.signup.googleHelper")}
          </p>
        </div>
      )}

      {!googlePending && (
        <div className="mb-4 flex items-center gap-4">
          <div className="h-px flex-1 bg-ink-200" aria-hidden="true" />
          <span className="text-[12px] font-medium text-ink-600">
            {t("auth.chooser.orChooseRole")}
          </span>
          <div className="h-px flex-1 bg-ink-200" aria-hidden="true" />
        </div>
      )}

      <div className="flex flex-col gap-3">
        {CHOICES.map((choice) => {
          const role = choice.role;
          const Icon = choice.Icon;
          return (
          <Link
            key={role.id}
            to={role.path}
            className="group flex min-h-11 w-full items-start gap-3.5 rounded-2xl border border-ink-300 bg-white p-4 text-start no-underline transition-colors hover:border-brand-600 hover:bg-paper-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:p-5"
          >
            <span className="mt-0.5 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg border border-paper-line bg-white text-ink-800">
              <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium text-ink-950">
                {t(role.labelKey)}
              </span>
              <span className="mt-1 block text-[13px] leading-relaxed text-ink-500">
                {t(role.chooserDescKey)}
              </span>
            </span>
            <ArrowRight
              className="mt-1 h-4 w-4 flex-shrink-0 text-ink-500 transition-transform motion-safe:group-hover:translate-x-0.5 rtl:rotate-180 rtl:motion-safe:group-hover:-translate-x-0.5"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </Link>
          );
        })}
      </div>
    </div>
  );
};

export default SignupRoleChooser;
