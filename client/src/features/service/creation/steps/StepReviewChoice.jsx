import { FileText, Send, ChevronLeft, CheckCircle2, Clock } from "lucide-react";
import { useT } from "../../../../i18n/index.jsx";

const StepReviewChoice = ({
  onBack,
  data,
  onComplete,
  onUpdate,
  isEditMode,
}) => {
  const t = useT();
  const handleChoiceSelection = (choice) => {
    onUpdate({ requestedStatus: choice });
  };

  const options = [
    {
      id: "draft",
      icon: FileText,
      title: t("service.create.review.saveDraft"),
      hint: t("service.create.review.saveDraftHint"),
    },
    {
      id: "review",
      icon: Send,
      title: t("service.create.review.requestReview"),
      hint: t("service.create.review.requestReviewHint"),
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">
          {t("service.create.review.eyebrow", "Publish")}
        </p>
        <h2 className="mt-3 text-2xl font-medium leading-tight tracking-[-0.02em] text-ink-950">
          {t("service.create.review.title")}
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
          {t("service.create.review.subtitle")}
        </p>
      </div>

      <div className="grid gap-3">
        {options.map((option) => {
          const Icon = option.icon;
          const isSelected = data.requestedStatus === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => handleChoiceSelection(option.id)}
              aria-pressed={isSelected}
              className={`flex items-start gap-4 rounded-xl border p-5 text-left transition-colors ${
                isSelected
                  ? "border-ink-900 bg-paper-subtle"
                  : "border-paper-line bg-white hover:border-ink-300"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                  isSelected
                    ? "border-ink-900 bg-ink-900 text-white"
                    : "border-paper-line bg-white text-ink-600"
                }`}
              >
                <Icon size={17} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <span className="flex-1">
                <span className="block text-[14px] font-medium text-ink-950">
                  {option.title}
                </span>
                <span className="mt-1 block text-[12.5px] leading-relaxed text-ink-500">
                  {option.hint}
                </span>
              </span>
              {isSelected && (
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-ink-900"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3 rounded-lg border border-paper-line bg-paper-subtle p-4">
        <Clock
          className="h-4 w-4 shrink-0 text-ink-500"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <p className="text-[12.5px] leading-relaxed text-ink-500">
          {t("service.create.review.timingHint")}
        </p>
      </div>

      <div className="flex gap-3 border-t border-paper-line pt-6">
        <button
          type="button"
          onClick={onBack}
          aria-label={t("common.back")}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-paper-line text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-950"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={!data.requestedStatus}
          onClick={onComplete}
          className="btn-primary flex-1 disabled:opacity-30"
        >
          {isEditMode
            ? t("service.create.review.updateStatus")
            : t("service.create.review.confirm")}
        </button>
      </div>
    </div>
  );
};

export default StepReviewChoice;
