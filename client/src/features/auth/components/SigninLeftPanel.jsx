import React from "react";
import {
  Briefcase,
  ClipboardCheck,
  GraduationCap,
  Home,
  Plane,
  ShieldCheck,
} from "lucide-react";
import { useT } from "../../../i18n";

const SigninLeftPanel = () => {
  const t = useT();
  const features = [
    {
      icon: GraduationCap,
      titleKey: "auth.marketing.coursesTitle",
      descKey: "auth.marketing.coursesDesc",
    },
    {
      icon: Plane,
      titleKey: "auth.marketing.visaTitle",
      descKey: "auth.marketing.visaDesc",
    },
    {
      icon: Briefcase,
      titleKey: "auth.marketing.jobsTitle",
      descKey: "auth.marketing.jobsDesc",
    },
    {
      icon: Home,
      titleKey: "auth.marketing.housingTitle",
      descKey: "auth.marketing.housingDesc",
    },
    {
      icon: ClipboardCheck,
      titleKey: "auth.marketing.docsTitle",
      descKey: "auth.marketing.docsDesc",
    },
  ];

  return (
    <div className="relative flex w-full flex-col overflow-hidden bg-fixed-brand px-9 py-10 text-left text-fixed-white xl:px-11">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)",
          backgroundSize: "24px 24px",
          maskImage: "linear-gradient(to bottom, #000 0%, transparent 70%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, #000 0%, transparent 70%)",
        }}
      />

      <div className="relative">
        <p className="inline-flex items-center gap-2 rounded-full border border-fixed-white/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-fixed-white/70">
          <span
            className="h-1.5 w-1.5 rounded-full bg-fixed-white"
            aria-hidden="true"
          />
          {t("auth.marketing.badge")}
        </p>

        <h2 className="mt-8 font-display text-[42px] leading-[0.98] tracking-[-0.01em] text-fixed-white xl:text-[52px]">
          {t("auth.marketing.titleLine1")}
          <br />
          <span className="italic text-fixed-white/60">
            {t("auth.marketing.titleLine2")}
          </span>
        </h2>
        <p className="mt-5 max-w-sm text-[13.5px] leading-relaxed text-fixed-white/60">
          {t("auth.marketing.subtitle")}
        </p>
      </div>

      <ul className="relative mt-10 flex-1 border-t border-fixed-white/10">
        {features.map((feature, index) => {
          const Icon = feature.icon;
          return (
            <li
              key={feature.titleKey}
              className="flex items-start gap-3.5 border-b border-fixed-white/10 py-4"
            >
              <span className="mt-0.5 font-mono text-[10px] tracking-[0.1em] text-fixed-white/60">
                {String(index + 1).padStart(2, "0")}
              </span>
              <Icon
                className="mt-0.5 h-4 w-4 shrink-0 text-fixed-white/70"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-fixed-white">
                  {t(feature.titleKey)}
                </div>
                <div className="mt-0.5 text-[12.5px] leading-relaxed text-fixed-white/60">
                  {t(feature.descKey)}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="relative mt-8 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-fixed-white/60">
        <ShieldCheck
          className="h-3.5 w-3.5"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        {t("auth.marketing.verified", "Verified providers · Prices in EUR")}
      </div>
    </div>
  );
};

export default SigninLeftPanel;
