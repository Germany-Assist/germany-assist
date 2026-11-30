import React, { useState } from "react";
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
      icon: "🎯",
      bg: "#EBF1FD",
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
      icon: "⚡",
      bg: "#F0FFF4",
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
      icon: "🎯",
      titleKey: "auth.role.guide.individualTitle",
      descKey: "auth.role.guide.individualDesc",
      benefits: [
        { icon: "🆓", textKey: "auth.role.guide.benefitFree" },
        { icon: "🔍", textKey: "auth.role.guide.benefitBrowse" },
        { icon: "🔒", textKey: "auth.role.guide.benefitEscrow" },
        { icon: "📋", textKey: "auth.role.guide.benefitSteps" },
        { icon: "🌍", textKey: "auth.role.guide.benefitConnect" },
        { icon: "📈", textKey: "auth.role.guide.benefitProgress" },
      ],
    },
    provider: {
      icon: "⚡",
      titleKey: "auth.role.guide.providerTitle",
      descKey: "auth.role.guide.providerDesc",
      benefits: [
        { icon: "🏅", textKey: "auth.role.guide.benefitBadges" },
        { icon: "🌐", textKey: "auth.role.guide.benefitMarket" },
        { icon: "💼", textKey: "auth.role.guide.benefitFee" },
        { icon: "📢", textKey: "auth.role.guide.benefitVisibility" },
        { icon: "🤝", textKey: "auth.role.guide.benefitClients" },
        { icon: "📊", textKey: "auth.role.guide.benefitAnalytics" },
      ],
    },
  };

  const subOptions = [
    {
      id: "freelancer",
      icon: "🧑‍💻",
      titleKey: "auth.role.freelancerTitle",
      descKey: "auth.role.freelancerDesc",
    },
    {
      id: "company",
      icon: "🏛️",
      titleKey: "auth.role.companyTitle",
      descKey: "auth.role.companyDesc",
    },
  ];

  const localizeGuide = (guide) => ({
    icon: guide.icon,
    title: t(guide.titleKey),
    desc: t(guide.descKey),
    benefits: guide.benefits.map((benefit) => ({
      icon: benefit.icon,
      text: t(benefit.textKey),
    })),
  });

  const canContinue = () => {
    if (!role) return false;
    if (role === "provider" && !subRole) return false;
    return true;
  };

  return (
    <div className="w-full max-w-[560px] text-left px-4 sm:px-0">
      <GuideModal
        isOpen={guideModalState.isOpen}
        data={guideModalState.data}
        onClose={() => setGuideModalState({ isOpen: false, data: null })}
      />

      <div className="text-[1.375rem]  font-bold text-[#111827] ">
        {t("auth.role.welcome")}
      </div>
      <div className="text-sm text-[#6B7280] mb-6">
        {t("auth.role.subtitle")}
      </div>

      <div className="flex flex-col gap-3 mb-6">
        {actors.map((actor) => {
          const isSelected = role === actor.id;

          return (
            <div
              key={actor.id}
              onClick={() => {
                onRoleChange(actor.id);
                if (actor.id !== "provider") onSubRoleChange(null);
              }}
              className={`flex flex-col border-2 rounded-2xl cursor-pointer transition-all duration-300 overflow-hidden ${
                isSelected
                  ? "border-[#024CEE] bg-[#F8FAFF] shadow-sm"
                  : "border-[#E5E7EB] bg-white hover:border-[#93b4f7]"
              }`}
            >
              {/* Main Card */}
              <div className="flex items-start gap-4 p-4">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl flex-shrink-0 mt-0.5 transition-transform duration-300"
                  style={{
                    backgroundColor: actor.bg,
                    transform: isSelected ? "scale(1.05)" : "scale(1)",
                  }}
                >
                  {actor.icon}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-base font-bold text-[#111827]">
                      {t(actor.titleKey)}
                    </span>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${isSelected ? "border-[#024CEE] bg-[#024CEE]" : "border-[#E5E7EB]"}`}
                    >
                      {isSelected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-[#6B7280] leading-relaxed mb-3">
                    {t(actor.descKey)}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {actor.tagKeys.map((tagKey) => (
                      <span
                        key={tagKey}
                        className={`text-xs px-2 py-0.5 rounded-full border ${isSelected ? "bg-white border-blue-200 text-[#024CEE]" : "bg-[#F9FAFB] border-[#E5E7EB] text-[#6B7280]"}`}
                      >
                        {t(tagKey)}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setGuideModalState({
                        isOpen: true,
                        data: localizeGuide(GUIDES[actor.id]),
                      });
                    }}
                    className="text-sm font-semibold text-[#024CEE] hover:underline flex items-center gap-1.5"
                  >
                    📄 {t("auth.role.readGuide")}
                  </button>
                </div>
              </div>

              {/* Expandable Sub-Options Section */}
              {actor.hasSubOptions && (
                <div
                  className={`grid transition-all duration-300 ease-in-out ${isSelected ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                >
                  <div className="overflow-hidden">
                    <div className="px-4 pb-4">
                      <div className="pt-4 border-t border-blue-100 mt-2">
                        <div className="text-xs font-semibold text-[#024CEE] uppercase tracking-wider mb-3">
                          {t("auth.role.howWork")}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          {subOptions.map((sub) => (
                            <div
                              key={sub.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSubRoleChange(sub.id);
                              }}
                              className={`p-4 rounded-xl border-2 transition-all relative ${
                                subRole === sub.id
                                  ? "border-[#024CEE] bg-white shadow-sm"
                                  : "border-[#E5E7EB] bg-white hover:border-blue-200"
                              }`}
                            >
                              <div
                                className={`absolute top-2 right-2 w-5 h-5 rounded-full bg-[#024CEE] text-white text-[10px] flex items-center justify-center transition-all ${subRole === sub.id ? "scale-100" : "scale-0"}`}
                              >
                                ✓
                              </div>
                              <div className="text-2xl mb-2">{sub.icon}</div>
                              <div className="text-sm font-bold text-[#111827] mb-1">
                                {t(sub.titleKey)}
                              </div>
                              <p className="text-xs text-[#6B7280] leading-snug">
                                {t(sub.descKey)}
                              </p>
                            </div>
                          ))}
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
        onClick={onContinue}
        disabled={!canContinue()}
        className="w-full py-3.5 rounded-xl bg-[#024CEE] text-white font-bold text-sm transition-all hover:bg-[#0341cc] disabled:opacity-30 disabled:cursor-not-allowed active:scale-[0.99]"
      >
        {t("common.continue")} <span aria-hidden="true">→</span>
      </button>
    </div>
  );
};

export default RoleSelection;
