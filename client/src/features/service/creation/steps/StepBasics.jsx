import React from "react";
import { Link } from "react-router-dom";
import {
  ChevronRight,
  Plus,
  Trash2,
  ShieldAlert,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import DropdownMenu from "../DropdownMenu";
import { useT } from "../../../../i18n/index.jsx";

const StepBasics = ({
  data,
  onUpdate,
  onNext,
  categories,
  updateCategory,
  subcategories,
  verificationLoading = false,
  verificationError = "",
  hasVerifiedCategory = false,
}) => {
  const t = useT();
  const hasRequirements = data.requirements?.some((r) => r.trim().length > 0);

  const isInvalid =
    data.title.length < 5 ||
    (data.description?.length || 0) < 100 ||
    !data.category ||
    !data.subcategory ||
    !hasRequirements ||
    data.limitToPause < 0;

  const handleRequirementChange = (index, value) => {
    const newReqs = [...(data.requirements || [""])];
    newReqs[index] = value;
    onUpdate({ requirements: newReqs });
  };

  const addRequirement = () => {
    onUpdate({ requirements: [...(data.requirements || []), ""] });
  };

  const removeRequirement = (index) => {
    const newReqs = data.requirements.filter((_, i) => i !== index);
    onUpdate({ requirements: newReqs.length ? newReqs : [""] });
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">
          {t("service.create.stepBasics.eyebrow", "Basics")}
        </p>
        <h2 className="mt-3 text-2xl font-medium leading-tight tracking-[-0.02em] text-ink-950">
          {t("service.create.stepBasics.title")}
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
          {t("service.create.stepBasics.subtitle")}
        </p>
      </div>

      <div className="space-y-6">
        <div>
          <label
            htmlFor="service-title"
            className="mb-2 block text-[13px] font-medium text-ink-900"
          >
            {t("service.create.stepBasics.serviceTitle")}
          </label>
          <input
            id="service-title"
            type="text"
            className="field text-[15px]"
            placeholder={t("service.create.stepBasics.titlePlaceholder")}
            value={data.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
          />
        </div>

        <div>
          <label className="mb-2 block text-[13px] font-medium text-ink-900">
            {t("service.common.category")}
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <DropdownMenu
              placeholder={t("service.common.category")}
              categories={categories}
              selectedValue={data.category}
              onSelect={(cat) => updateCategory({ category: cat.id })}
            />
            <DropdownMenu
              placeholder={t("service.create.stepBasics.subcategory")}
              disabled={!data.category}
              categories={subcategories}
              selectedValue={data.subcategory}
              onSelect={(sub) => onUpdate({ subcategory: sub.id })}
            />
          </div>
          {verificationLoading ? (
            <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-500">
              <Loader2
                size={13}
                className="animate-spin"
                aria-hidden="true"
              />
              {t("service.create.stepBasics.categoryVerificationLoading")}
            </p>
          ) : verificationError ? (
            <p
              role="alert"
              className="mt-2 flex items-start gap-1.5 text-[12px] text-red-600"
            >
              <ShieldAlert
                size={13}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              {t("service.create.stepBasics.categoryVerificationError")}
            </p>
          ) : hasVerifiedCategory ? (
            <p className="mt-2 flex items-start gap-1.5 text-[12px] text-ink-500">
              <ShieldCheck
                size={13}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              {t("service.create.stepBasics.categoryVerificationHint")}
            </p>
          ) : (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-[12.5px] leading-relaxed text-amber-900">
              <p className="flex items-start gap-2">
                <ShieldAlert
                  size={15}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{t("service.create.stepBasics.categoryVerificationEmpty")}</span>
              </p>
              <Link
                to="/dashboard/verification"
                className="mt-2 inline-flex font-medium underline decoration-amber-400 underline-offset-4 hover:decoration-amber-900"
              >
                {t("service.create.stepBasics.categoryVerificationAction")}
              </Link>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="service-description"
            className="mb-2 block text-[13px] font-medium text-ink-900"
          >
            {t("service.create.stepBasics.description")}
          </label>
          <textarea
            id="service-description"
            className="field h-32 resize-none py-3 text-[15px]"
            placeholder={t("service.create.stepBasics.descriptionPlaceholder")}
            value={data.description}
            onChange={(e) => onUpdate({ description: e.target.value })}
          />
        </div>

        <div className="space-y-3">
          <label className="block text-[13px] font-medium text-ink-900">
            {t("service.create.stepBasics.requirements")}
          </label>
          <p className="text-[12.5px] text-ink-500">
            {t("service.create.stepBasics.requirementsHint")}
          </p>
          {(data.requirements || [""]).map((req, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                className="field flex-1 text-[14px]"
                placeholder={t(
                  "service.create.stepBasics.requirementPlaceholder",
                )}
                value={req}
                onChange={(e) => handleRequirementChange(idx, e.target.value)}
              />
              <button
                type="button"
                onClick={() => removeRequirement(idx)}
                aria-label={t("service.create.stepBasics.removeRequirement")}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addRequirement}
            className="mt-1 inline-flex min-h-9 items-center gap-1.5 text-[12.5px] font-medium text-ink-900 underline decoration-ink-300 underline-offset-4 hover:decoration-ink-900"
          >
            <Plus size={13} aria-hidden="true" />
            {t("service.create.stepBasics.addRequirement")}
          </button>
        </div>

        <div>
          <label
            htmlFor="service-pause-limit"
            className="mb-2 block text-[13px] font-medium text-ink-900"
          >
            {t("service.create.stepBasics.pauseLimit")}
          </label>
          <p className="mb-2 text-[12.5px] text-ink-500">
            {t("service.create.stepBasics.pauseLimitHint")}
          </p>
          <input
            id="service-pause-limit"
            type="number"
            className="field"
            value={data.limitToPause}
            min="0"
            onChange={(e) =>
              onUpdate({ limitToPause: parseInt(e.target.value) || 0 })
            }
          />
        </div>
      </div>

      <div className="flex justify-end border-t border-paper-line pt-6">
        <button
          type="button"
          disabled={isInvalid}
          onClick={onNext}
          className="btn-primary disabled:opacity-30"
        >
          {t("service.create.stepBasics.next")}
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default StepBasics;
