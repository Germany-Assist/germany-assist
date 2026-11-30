import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useT } from "../../../i18n";

const QuickQuestions = () => {
  const t = useT();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [selection, setSelection] = useState({ goal: null, type: null });

  const goalOptions = [
    {
      value: "relocate",
      icon: "✈️",
      bg: "#EAF7FC",
      titleKey: "auth.quick.goalRelocateTitle",
      descKey: "auth.quick.goalRelocateDesc",
    },
    {
      value: "service",
      icon: "⚡",
      bg: "#F0FFF4",
      titleKey: "auth.quick.goalServiceTitle",
      descKey: "auth.quick.goalServiceDesc",
    },
  ];

  const typeOptions = [
    {
      value: "freelancer",
      icon: "🧑‍💻",
      bg: "#EBF1FD",
      titleKey: "auth.quick.freelancerTitle",
      descKey: "auth.quick.freelancerDesc",
    },
    {
      value: "company",
      icon: "🏛️",
      bg: "#F0FFF4",
      titleKey: "auth.quick.companyTitle",
      descKey: "auth.quick.companyDesc",
    },
  ];

  const getResultData = () => {
    if (selection.goal === "relocate") {
      return {
        icon: "✈️",
        roleKey: "auth.quick.individualRole",
        roleDescKey: "auth.quick.individualRoleDesc",
        tagKeys: [
          "auth.quick.tagVisa",
          "auth.quick.tagLanguage",
          "auth.quick.tagRecognition",
          "auth.quick.tagRelocation",
        ],
      };
    } else if (selection.type === "freelancer") {
      return {
        icon: "🧑‍💻",
        roleKey: "auth.quick.freelancerRole",
        roleDescKey: "auth.quick.freelancerRoleDesc",
        tagKeys: [
          "auth.quick.tagCareerCoach",
          "auth.quick.tagTranslator",
          "auth.quick.tagConsultant",
          "auth.quick.tagTeacher",
        ],
      };
    } else if (selection.type === "company") {
      return {
        icon: "🏛️",
        roleKey: "auth.quick.companyRole",
        roleDescKey: "auth.quick.companyRoleDesc",
        tagKeys: [
          "auth.quick.tagLanguageSchool",
          "auth.quick.tagAgency",
          "auth.quick.tagRecruitment",
          "auth.quick.tagOrganisation",
        ],
      };
    }
    return null;
  };

  const handleGoalSelect = (value) => {
    setSelection({ ...selection, goal: value });
    if (value === "relocate") {
      setStep(3);
    } else {
      setStep(2);
    }
  };

  const handleTypeSelect = (value) => {
    setSelection({ ...selection, type: value });
    setStep(3);
  };

  const handleConfirm = () => {
    if (selection.goal === "relocate") {
      navigate("/signup/individual");
    } else if (selection.type === "freelancer") {
      navigate("/signup/provider?subRole=freelancer");
    } else if (selection.type === "company") {
      navigate("/signup/provider?subRole=company");
    }
  };

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
      setSelection({ ...selection, goal: null });
    } else if (step === 3) {
      if (selection.goal === "relocate") {
        setStep(1);
        setSelection({ goal: null, type: null });
      } else {
        setStep(2);
        setSelection({ ...selection, type: null });
      }
    }
  };

  const resultData = step === 3 ? getResultData() : null;

  return (
    <div className="w-full max-w-[560px] text-left px-4 sm:px-0 animate-fade-up">
      {step === 1 && (
        <div className="animate-fade-up">
          <div className="text-[1.35rem] font-bold text-[#111827] mb-1">
            {t("auth.quick.title")} <span aria-hidden="true">👋</span>
          </div>
          <div className="text-[0.83rem] text-[#6B7280] mb-5 leading-relaxed">
            {t("auth.quick.subtitle")}
          </div>
          <div className="text-[0.72rem] font-semibold text-[#6B7280] uppercase tracking-wider mb-3">
            {t("auth.quick.goalQuestion")}
          </div>
          <div className="flex flex-col gap-[10px]">
            {goalOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleGoalSelect(option.value)}
                className="flex w-full text-left items-start gap-3.5 p-[18px] border-2 border-[#E5E7EB] rounded-[16px] cursor-pointer bg-white hover:border-[#93b4f7] hover:bg-[#F8FAFF] transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024CEE]"
                style={{ boxShadow: "0 2px 12px rgba(2,76,238,0.06)" }}
              >
                <div
                  aria-hidden="true"
                  className="w-[46px] h-[46px] rounded-xl flex items-center justify-center text-[22px] flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: option.bg }}
                >
                  {option.icon}
                </div>
                <div className="flex-1">
                  <span className="block text-[0.93rem] font-bold text-[#111827] mb-1">
                    {t(option.titleKey)}
                  </span>
                  <span className="block text-[0.78rem] text-[#6B7280] leading-relaxed">
                    {t(option.descKey)}
                  </span>
                </div>
                <div aria-hidden="true" className="w-5 h-5 rounded-full border-2 border-[#E5E7EB] flex-shrink-0 mt-0.5" />
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="animate-fade-up">
          <button
            onClick={handleBack}
            className="flex p-3 items-center gap-1.5 bg-none border border-[#E5E7EB] text-[#6B7280] text-[0.79rem] py-1.5 px-2.75 rounded-lg cursor-pointer transition-all hover:border-[#93b4f7] hover:text-[#111827] mb-4"
          >
            ← {t("common.back")}
          </button>
          <div className="text-[1.35rem] font-bold text-[#111827] mb-1">
            {t("auth.quick.almost")} <span aria-hidden="true">🎯</span>
          </div>
          <div className="text-[0.83rem] text-[#6B7280] mb-5 leading-relaxed">
            {t("auth.quick.oneMore")}
          </div>
          <div className="text-[0.72rem] font-semibold text-[#6B7280] uppercase tracking-wider mb-3">
            {t("auth.quick.typeQuestion")}
          </div>
          <div className="flex flex-col gap-[10px]">
            {typeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleTypeSelect(option.value)}
                className="flex w-full text-left items-start gap-3.5 p-[18px] border-2 border-[#E5E7EB] rounded-[16px] cursor-pointer bg-white hover:border-[#93b4f7] hover:bg-[#F8FAFF] transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024CEE]"
                style={{ boxShadow: "0 2px 12px rgba(2,76,238,0.06)" }}
              >
                <div
                  aria-hidden="true"
                  className="w-[46px] h-[46px] rounded-xl flex items-center justify-center text-[22px] flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: option.bg }}
                >
                  {option.icon}
                </div>
                <div className="flex-1">
                  <span className="block text-[0.93rem] font-bold text-[#111827] mb-1">
                    {t(option.titleKey)}
                  </span>
                  <span className="block text-[0.78rem] text-[#6B7280] leading-relaxed">
                    {t(option.descKey)}
                  </span>
                </div>
                <div aria-hidden="true" className="w-5 h-5 rounded-full border-2 border-[#E5E7EB] flex-shrink-0 mt-0.5" />
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 3 && resultData && (
        <div className="animate-fade-up">
          <button
            onClick={handleBack}
            className="flex p-3 items-center gap-1.5 bg-none border border-[#E5E7EB] text-[#6B7280] text-[0.79rem] py-1.5 px-2.75 rounded-lg cursor-pointer transition-all hover:border-[#93b4f7] hover:text-[#111827] mb-4"
          >
            ← {t("common.back")}
          </button>
          <div className="text-[1.35rem] font-bold text-[#111827] mb-1">
            {t("auth.quick.match")} <span aria-hidden="true">✅</span>
          </div>
          <div className="text-[0.83rem] text-[#6B7280] mb-5 leading-relaxed">
            {t("auth.quick.basedOn")}
          </div>
          <div
            className="bg-[#EBF1FD] border-2 border-[#024CEE] rounded-[16px] p-[22px] mb-5 flex items-start gap-3.5"
            style={{
              boxShadow:
                "0 0 0 3px rgba(2,76,238,0.1), 0 4px 16px rgba(2,76,238,0.1)",
            }}
          >
            <div className="text-[32px] flex-shrink-0">{resultData.icon}</div>
            <div>
              <div className="text-[0.95rem] font-bold text-[#111827] mb-1">
                {t(resultData.roleKey)}
              </div>
              <div className="text-[0.8rem] text-[#6B7280] leading-relaxed">
                {t(resultData.roleDescKey)}
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {resultData.tagKeys.map((tagKey) => (
                  <span
                    key={tagKey}
                    className="text-[0.67rem] px-2 py-0.5 rounded-full bg-white border border-[#a7bae4] text-[#024CEE]"
                  >
                    {t(tagKey)}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={handleConfirm}
            className="w-full py-3 rounded-[10px] bg-[#024CEE] text-white font-semibold text-[0.9rem] cursor-pointer transition-all hover:bg-[#0341cc] hover:-translate-y-0.5"
            style={{ boxShadow: "0 2px 10px rgba(2,76,238,0.18)" }}
          >
            {t("auth.quick.confirm")} <span aria-hidden="true">→</span>
          </button>
          <button
            onClick={handleBack}
            className="w-full py-[11px] border border-[#E5E7EB] rounded-[10px] bg-white text-[#6B7280] text-[0.9rem] font-medium cursor-pointer transition-all mt-2 hover:border-[#93b4f7] hover:text-[#111827]"
          >
            ← {t("auth.quick.restart")}
          </button>
        </div>
      )}
    </div>
  );
};

export default QuickQuestions;
