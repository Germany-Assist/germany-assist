import React from "react";
import { BadgeCheck, LockKeyhole, Sparkles } from "lucide-react";
import { useT } from "../../../i18n";

const SignupSidebar = ({ currentStep, variant = "individual" }) => {
  const t = useT();
  const isProvider = variant === "provider";

  const steps = isProvider
    ? [
        {
          num: 1,
          labelKey: "auth.providerSignup.steps.accountTitle",
          subLabelKey: "auth.providerSignup.steps.accountSub",
        },
        {
          num: 2,
          labelKey: "auth.providerSignup.steps.profileTitle",
          subLabelKey: "auth.providerSignup.steps.profileSub",
        },
        {
          num: 3,
          labelKey: "auth.providerSignup.steps.emailTitle",
          subLabelKey: "auth.providerSignup.steps.emailSub",
        },
      ]
    : [
        {
          num: 1,
          labelKey: "auth.sidebar.quickQuestions",
          subLabelKey: "auth.sidebar.quickQuestionsSub",
        },
        {
          num: 2,
          labelKey: "auth.sidebar.basicInfo",
          subLabelKey: "auth.sidebar.basicInfoSub",
        },
        {
          num: 3,
          labelKey: "auth.sidebar.additionalInfo",
          subLabelKey: "auth.sidebar.additionalInfoSub",
        },
        {
          num: 4,
          labelKey: "auth.sidebar.verification",
          subLabelKey: "auth.sidebar.verificationSub",
        },
      ];

  const trustItems = isProvider
    ? [
        { icon: LockKeyhole, label: t("auth.providerSignup.trustProtection") },
        { icon: BadgeCheck, label: t("auth.providerSignup.trustReview") },
        { icon: Sparkles, label: t("auth.providerSignup.trustFree") },
      ]
    : [
        { icon: LockKeyhole, label: t("auth.sidebar.escrow") },
        { icon: BadgeCheck, label: t("auth.sidebar.verifiedProviders") },
        { icon: Sparkles, label: t("auth.sidebar.freeRegistration") },
      ];

  return (
    <div className="flex h-full w-full flex-col text-left">
      <p className="eyebrow">{t("auth.progress.eyebrow", "Sign up")}</p>
      <div className="mt-3 text-[15px] font-medium text-ink-950">
        {t("auth.sidebar.title")}
      </div>
      <div className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
        {isProvider
          ? t("auth.providerSignup.subtitle")
          : t("auth.sidebar.subtitle")}
      </div>

      <ol className="mt-8 flex flex-1 flex-col">
        {steps.map((step, i) => {
          const isDone = step.num < currentStep;
          const isCurrent = step.num === currentStep;
          return (
            <li
              key={step.num}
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

      <ul className="mt-auto space-y-3 border-t border-paper-line pt-6">
        {trustItems.map((item) => {
          const Icon = item.icon;
          return (
            <li
              key={item.label}
              className="flex items-center gap-2.5 text-[12.5px] text-ink-500"
            >
              <Icon
                className="h-3.5 w-3.5 shrink-0 text-ink-700"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span className="leading-tight">{item.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default SignupSidebar;
