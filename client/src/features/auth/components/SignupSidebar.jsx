import React from "react";
import {
  BadgeCheck,
  FileCheck2,
  LayoutDashboard,
  LockKeyhole,
  Percent,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useT } from "../../../i18n";

const ICONS = {
  "auth.trust.paymentProtected": LockKeyhole,
  "auth.trust.reviewedCredentials": BadgeCheck,
  "auth.trust.freeToJoin": Sparkles,
  "auth.trust.manualReview": ShieldCheck,
  "auth.trust.platformFee": Percent,
  "auth.trust.manageServices": LayoutDashboard,
  "auth.trust.teamInvites": Users,
  "auth.trust.businessRegistration": FileCheck2,
};

const SignupSidebar = ({ currentStep, roleConfig = null }) => {
  const t = useT();
  const steps = [
    {
      num: 1,
      labelKey: "auth.sidebar.steps.account",
      subLabelKey: "auth.sidebar.steps.accountSub",
    },
    {
      num: 2,
      labelKey: "auth.sidebar.steps.verify",
      subLabelKey: "auth.sidebar.steps.verifySub",
    },
    {
      num: 3,
      labelKey: "auth.sidebar.steps.finish",
      subLabelKey: roleConfig
        ? roleConfig.finishSubKey
        : "auth.sidebar.steps.finishSubDefault",
    },
  ];

  const trustItems = roleConfig
    ? roleConfig.trustKeys.map((key) => ({ key, icon: ICONS[key] }))
    : [];

  return (
    <nav
      aria-label={t("auth.progress.label")}
      className="flex h-full w-full flex-col text-start"
    >
      <p className="eyebrow">{t("auth.progress.eyebrow", "Sign up")}</p>
      <div className="mt-3 text-[18px] font-medium text-ink-950">
        {roleConfig
          ? t(roleConfig.labelKey)
          : t("auth.sidebar.chooserTitle")}
      </div>
      <div className="mt-1.5 text-[13px] leading-relaxed text-ink-600">
        {roleConfig
          ? t("auth.sidebar.stepsIntro")
          : t("auth.sidebar.chooserSubtitle")}
      </div>

      <ol className="mt-8 flex flex-1 flex-col">
        {steps.map((step, i) => {
          const isDone = currentStep > step.num;
          const isCurrent = currentStep === step.num;
          return (
            <li
              key={step.num}
              aria-current={isCurrent ? "step" : undefined}
              className="relative flex items-start gap-3 pb-7 last:pb-0"
            >
              {i < steps.length - 1 && (
                <div
                  className={`absolute start-[13px] top-7 h-[calc(100%-1.75rem)] w-px ${
                    isDone ? "bg-solid" : "bg-ink-200"
                  }`}
                  aria-hidden="true"
                />
              )}

              <div
                className={`relative z-10 flex h-[27px] w-[27px] flex-shrink-0 items-center justify-center rounded-full border font-sans text-xs font-semibold tabular-nums transition-colors ${
                  isDone
                    ? "border-solid bg-solid text-on-solid"
                    : isCurrent
                      ? "border-ink-900 bg-white text-ink-900"
                      : "border-ink-300 bg-white text-ink-500"
                }`}
              >
                {step.num}
              </div>

              <div className="flex min-w-0 flex-col pt-0.5">
                <div
                  className={`text-[13.5px] transition-colors ${
                    isCurrent ? "font-medium text-ink-950" : "text-ink-500"
                  }`}
                >
                  {t(step.labelKey)}
                </div>
                <div className="mt-0.5 text-[12px] leading-snug text-ink-500">
                  {t(step.subLabelKey)}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {trustItems.length > 0 && (
        <ul className="mt-auto space-y-3 border-t border-paper-line pt-6">
          {trustItems.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.key}
                className="flex items-center gap-2.5 text-[12.5px] text-ink-600"
              >
                <Icon
                  className="h-3.5 w-3.5 shrink-0 text-ink-700"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="leading-tight">{t(item.key)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
};

export default SignupSidebar;
