import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, Laptop, Plane } from "lucide-react";
import { useT } from "../../../i18n";
import SignupStepHeader from "./SignupStepHeader";
import { SIGNUP_ROLES } from "../signupRoles";

const CHOICES = [
  { role: SIGNUP_ROLES.client, Icon: Plane },
  { role: SIGNUP_ROLES.freelancer, Icon: Laptop },
  { role: SIGNUP_ROLES.company, Icon: Building2 },
];

const SignupRoleChooser = () => {
  const t = useT();
  return (
    <div className="w-full max-w-[560px] animate-fade-up text-left">
      <SignupStepHeader
        title={t("auth.chooser.title")}
        subtitle={t("auth.chooser.subtitle")}
      />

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
