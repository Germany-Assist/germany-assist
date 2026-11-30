import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  Laptop,
  Plane,
  Target,
  Zap,
} from "lucide-react";
import { useT } from "../../../i18n";

const QuickQuestions = () => {
  const t = useT();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [selection, setSelection] = useState({ goal: null, type: null });

  const goalOptions = [
    {
      value: "relocate",
      Icon: Plane,
      titleKey: "auth.quick.goalRelocateTitle",
      descKey: "auth.quick.goalRelocateDesc",
    },
    {
      value: "service",
      Icon: Zap,
      titleKey: "auth.quick.goalServiceTitle",
      descKey: "auth.quick.goalServiceDesc",
    },
  ];

  const typeOptions = [
    {
      value: "freelancer",
      Icon: Laptop,
      titleKey: "auth.quick.freelancerTitle",
      descKey: "auth.quick.freelancerDesc",
    },
    {
      value: "company",
      Icon: Building2,
      titleKey: "auth.quick.companyTitle",
      descKey: "auth.quick.companyDesc",
    },
  ];

  const getResultData = () => {
    if (selection.goal === "relocate") {
      return {
        Icon: Plane,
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
        Icon: Laptop,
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
        Icon: Building2,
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

  const renderOptions = (options, onSelect) =>
    options.map((option) => {
      const Icon = option.Icon;
      return (
        <button
          key={option.value}
          type="button"
          onClick={() => onSelect(option.value)}
          className="flex w-full items-start gap-3.5 rounded-xl border border-paper-line bg-white p-4 text-left transition-colors hover:border-ink-300 hover:bg-paper-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          <span className="mt-0.5 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg border border-paper-line bg-white text-ink-800">
            <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          </span>
          <span className="flex-1">
            <span className="mb-1 block text-[14.5px] font-medium text-ink-950">
              {t(option.titleKey)}
            </span>
            <span className="block text-[12.5px] leading-relaxed text-ink-500">
              {t(option.descKey)}
            </span>
          </span>
          <span
            aria-hidden="true"
            className="mt-1 h-[18px] w-[18px] flex-shrink-0 rounded-full border border-ink-300"
          />
        </button>
      );
    });

  const resultData = step === 3 ? getResultData() : null;

  return (
    <div className="w-full max-w-[560px] animate-fade-up px-4 text-left sm:px-0">
      {step === 1 && (
        <div className="animate-fade-up">
          <p className="eyebrow">{t("auth.progress.eyebrow", "Sign up")}</p>
          <h1 className="mt-3 font-display text-[40px] leading-[1.02] tracking-[-0.01em] text-ink-950">
            {t("auth.quick.title")}
          </h1>
          <p className="mb-7 mt-3 text-[13.5px] leading-relaxed text-ink-500">
            {t("auth.quick.subtitle")}
          </p>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-500">
            {t("auth.quick.goalQuestion")}
          </p>
          <div className="flex flex-col gap-2.5">
            {renderOptions(goalOptions, handleGoalSelect)}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="animate-fade-up">
          <button
            type="button"
            onClick={handleBack}
            className="mb-5 inline-flex min-h-11 items-center gap-1.5 text-[13px] text-ink-500 transition-colors hover:text-ink-950"
          >
            ← {t("common.back")}
          </button>
          <p className="eyebrow">{t("auth.progress.eyebrow", "Sign up")}</p>
          <h1 className="mt-3 font-display text-[40px] leading-[1.02] tracking-[-0.01em] text-ink-950">
            {t("auth.quick.almost")}
          </h1>
          <p className="mb-7 mt-3 text-[13.5px] leading-relaxed text-ink-500">
            {t("auth.quick.oneMore")}
          </p>
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-500">
            {t("auth.quick.typeQuestion")}
          </p>
          <div className="flex flex-col gap-2.5">
            {renderOptions(typeOptions, handleTypeSelect)}
          </div>
        </div>
      )}

      {step === 3 && resultData && (
        <div className="animate-fade-up">
          <button
            type="button"
            onClick={handleBack}
            className="mb-5 inline-flex min-h-11 items-center gap-1.5 text-[13px] text-ink-500 transition-colors hover:text-ink-950"
          >
            ← {t("common.back")}
          </button>
          <p className="eyebrow">{t("auth.progress.eyebrow", "Sign up")}</p>
          <h1 className="mt-3 flex items-center gap-3 font-display text-[40px] leading-[1.02] tracking-[-0.01em] text-ink-950">
            {t("auth.quick.match")}
            <CheckCircle2
              className="h-7 w-7 text-ink-900"
              strokeWidth={1.25}
              aria-hidden="true"
            />
          </h1>
          <p className="mb-6 mt-3 text-[13.5px] leading-relaxed text-ink-500">
            {t("auth.quick.basedOn")}
          </p>
          <div className="mb-6 flex items-start gap-3.5 rounded-xl border border-ink-900 bg-paper-subtle p-5">
            <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-ink-900 text-white">
              <resultData.Icon
                className="h-5 w-5"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </span>
            <div>
              <div className="mb-1 text-[14.5px] font-medium text-ink-950">
                {t(resultData.roleKey)}
              </div>
              <div className="text-[12.5px] leading-relaxed text-ink-500">
                {t(resultData.roleDescKey)}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {resultData.tagKeys.map((tagKey) => (
                  <span
                    key={tagKey}
                    className="rounded-full border border-paper-line bg-white px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.04em] text-ink-600"
                  >
                    {t(tagKey)}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleConfirm}
            className="btn-primary w-full"
          >
            {t("auth.quick.confirm")} <span aria-hidden="true">→</span>
          </button>
          <button
            type="button"
            onClick={handleBack}
            className="btn-secondary mt-2 w-full"
          >
            ← {t("auth.quick.restart")}
          </button>
        </div>
      )}
    </div>
  );
};

export default QuickQuestions;
