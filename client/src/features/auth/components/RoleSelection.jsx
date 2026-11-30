import React, { useState } from "react";
import { Building2, Check, FileText, Laptop, Target, Zap } from "lucide-react";
import GuideModal from "./GuideModal";
import { useT } from "../../../i18n";

const RoleSelection = ({
  role,
  subRole,
  onRoleChange,
  onSubRoleChange,
  onContinue,
}) => {
  const t = useT();
  const [guideModalState, setGuideModalState] = useState({
    isOpen: false,
    data: null,
  });

  const actors = [
    {
      id: "individual",
      Icon: Target,
      titleKey: "auth.role.individualTitle",
      descKey: "auth.role.individualDesc",
      tagKeys: [
        "auth.role.tagJobSeeker",
        "auth.role.tagStudent",
        "auth.role.tagScholarship",
        "auth.role.tagRelocation",
        "auth.role.tagChanceCard",
      ],
    },
    {
      id: "provider",
      Icon: Zap,
      titleKey: "auth.role.providerTitle",
      descKey: "auth.role.providerDesc",
      tagKeys: [
        "auth.role.tagLanguageSchool",
        "auth.role.tagCareerCoach",
        "auth.role.tagTranslator",
        "auth.role.tagVisaConsultant",
        "auth.role.tagRecruiter",
      ],
      hasSubOptions: true,
    },
  ];

  const GUIDES = {
    individual: {
      Icon: Target,
      titleKey: "auth.role.guide.individualTitle",
      descKey: "auth.role.guide.individualDesc",
      benefits: [
        { textKey: "auth.role.guide.benefitFree" },
        { textKey: "auth.role.guide.benefitBrowse" },
        { textKey: "auth.role.guide.benefitEscrow" },
        { textKey: "auth.role.guide.benefitSteps" },
        { textKey: "auth.role.guide.benefitConnect" },
        { textKey: "auth.role.guide.benefitProgress" },
      ],
    },
    provider: {
      Icon: Zap,
      titleKey: "auth.role.guide.providerTitle",
      descKey: "auth.role.guide.providerDesc",
      benefits: [
        { textKey: "auth.role.guide.benefitBadges" },
        { textKey: "auth.role.guide.benefitMarket" },
        { textKey: "auth.role.guide.benefitFee" },
        { textKey: "auth.role.guide.benefitVisibility" },
        { textKey: "auth.role.guide.benefitClients" },
        { textKey: "auth.role.guide.benefitAnalytics" },
      ],
    },
  };

  const subOptions = [
    {
      id: "freelancer",
      Icon: Laptop,
      titleKey: "auth.role.freelancerTitle",
      descKey: "auth.role.freelancerDesc",
    },
    {
      id: "company",
      Icon: Building2,
      titleKey: "auth.role.companyTitle",
      descKey: "auth.role.companyDesc",
    },
  ];

  const localizeGuide = (guide) => ({
    Icon: guide.Icon,
    title: t(guide.titleKey),
    desc: t(guide.descKey),
    benefits: guide.benefits.map((benefit) => ({
      text: t(benefit.textKey),
    })),
  });

  const canContinue = () => {
    if (!role) return false;
    if (role === "provider" && !subRole) return false;
    return true;
  };

  return (
    <div className="w-full max-w-[560px] px-4 text-left sm:px-0">
      <GuideModal
        isOpen={guideModalState.isOpen}
        data={guideModalState.data}
        onClose={() => setGuideModalState({ isOpen: false, data: null })}
      />

      <p className="eyebrow">{t("auth.progress.eyebrow", "Sign up")}</p>
      <h1 className="mt-3 font-display text-[40px] leading-[1.02] tracking-[-0.01em] text-ink-950">
        {t("auth.role.welcome")}
      </h1>
      <p className="mb-7 mt-3 text-[13.5px] text-ink-500">
        {t("auth.role.subtitle")}
      </p>

      <div className="mb-6 flex flex-col gap-3">
        {actors.map((actor) => {
          const isSelected = role === actor.id;
          const Icon = actor.Icon;

          return (
            <div
              key={actor.id}
              onClick={() => {
                onRoleChange(actor.id);
                if (actor.id !== "provider") onSubRoleChange(null);
              }}
              className={`cursor-pointer overflow-hidden rounded-xl border transition-colors duration-200 ${
                isSelected
                  ? "border-ink-900 bg-white"
                  : "border-paper-line bg-white hover:border-ink-300"
              }`}
            >
              <div className="flex items-start gap-4 p-4">
                <div
                  className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg border ${
                    isSelected
                      ? "border-ink-900 bg-ink-900 text-white"
                      : "border-paper-line bg-paper-subtle text-ink-700"
                  }`}
                >
                  <Icon
                    className="h-5 w-5"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center justify-between gap-3">
                    <span className="text-[15px] font-medium text-ink-950">
                      {t(actor.titleKey)}
                    </span>
                    <div
                      className={`flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-full border ${
                        isSelected
                          ? "border-ink-900 bg-ink-900"
                          : "border-ink-300"
                      }`}
                    >
                      {isSelected && (
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                      )}
                    </div>
                  </div>
                  <p className="mb-3 text-[13px] leading-relaxed text-ink-500">
                    {t(actor.descKey)}
                  </p>

                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {actor.tagKeys.map((tagKey) => (
                      <span
                        key={tagKey}
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.04em] ${
                          isSelected
                            ? "border-ink-300 bg-white text-ink-700"
                            : "border-paper-line bg-paper-subtle text-ink-500"
                        }`}
                      >
                        {t(tagKey)}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setGuideModalState({
                        isOpen: true,
                        data: localizeGuide(GUIDES[actor.id]),
                      });
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 text-[12.5px] font-medium text-ink-700 underline decoration-ink-300 underline-offset-4 hover:text-ink-950 hover:decoration-ink-950"
                  >
                    <FileText
                      className="h-3.5 w-3.5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    {t("auth.role.readGuide")}
                  </button>
                </div>
              </div>

              {actor.hasSubOptions && (
                <div
                  className={`grid transition-all duration-300 ease-in-out ${
                    isSelected
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="px-4 pb-4">
                      <div className="mt-2 border-t border-paper-line pt-4">
                        <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-500">
                          {t("auth.role.howWork")}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          {subOptions.map((sub) => {
                            const SubIcon = sub.Icon;
                            return (
                              <div
                                key={sub.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSubRoleChange(sub.id);
                                }}
                                className={`relative cursor-pointer rounded-lg border p-4 transition-colors ${
                                  subRole === sub.id
                                    ? "border-ink-900 bg-white"
                                    : "border-paper-line bg-white hover:border-ink-300"
                                }`}
                              >
                                <div
                                  className={`absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-ink-900 text-white transition-transform ${
                                    subRole === sub.id ? "scale-100" : "scale-0"
                                  }`}
                                >
                                  <Check
                                    className="h-3 w-3"
                                    strokeWidth={3}
                                    aria-hidden="true"
                                  />
                                </div>
                                <SubIcon
                                  className="mb-2 h-5 w-5 text-ink-700"
                                  strokeWidth={1.5}
                                  aria-hidden="true"
                                />
                                <div className="mb-1 text-[13.5px] font-medium text-ink-950">
                                  {t(sub.titleKey)}
                                </div>
                                <p className="text-[12px] leading-snug text-ink-500">
                                  {t(sub.descKey)}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onContinue}
        disabled={!canContinue()}
        className="btn-primary w-full disabled:opacity-30"
      >
        {t("common.continue")} <span aria-hidden="true">→</span>
      </button>
    </div>
  );
};

export default RoleSelection;
