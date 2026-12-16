import React from "react";
import { Check } from "lucide-react";
import { useT } from "../../../i18n/index.jsx";

const WizardProgress = ({ currentStep }) => {
  const t = useT();
  const steps = [
    t("service.create.steps.type"),
    t("service.create.steps.details"),
    t("service.create.steps.review"),
  ];

  return (
    <nav
      className="border-y border-paper-line py-4"
      aria-label={t(
        "service.create.progressLabel",
        "Service creation progress",
      )}
    >
      <ol className="flex items-center gap-2 sm:gap-4">
        {steps.map((label, i) => {
          const stepNum = i + 1;
          const isDone = currentStep > stepNum;
          const isCurrent = currentStep === stepNum;

          return (
            <li
              key={label}
              className="flex min-w-0 flex-1 items-center gap-2.5"
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-sans text-[12px] font-semibold tabular-nums transition-colors ${
                  isDone
                    ? "border-solid bg-solid text-white"
                    : isCurrent
                      ? "border-ink-900 bg-white text-ink-950"
                      : "border-ink-300 bg-white text-ink-500"
                }`}
                aria-current={isCurrent ? "step" : undefined}
              >
                {isDone ? (
                  <Check
                    className="h-3.5 w-3.5"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                ) : (
                  stepNum
                )}
              </span>
              <span
                className={`hidden truncate text-[12.5px] sm:block ${
                  isCurrent
                    ? "font-medium text-ink-950"
                    : isDone
                      ? "text-ink-700"
                      : "text-ink-500"
                }`}
              >
                {label}
              </span>
              {stepNum < steps.length && (
                <span
                  className={`mx-1 h-px min-w-3 flex-1 ${
                    currentStep > stepNum ? "bg-solid" : "bg-paper-line"
                  }`}
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default WizardProgress;
