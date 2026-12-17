import React from "react";
import { ArrowRight, Lock } from "lucide-react";
import { useT } from "../../../../i18n/index.jsx";
import { LISTING_TYPES } from "../listingOptions";

/**
 * Step 1 — pick what kind of listing is being created. The type decides the
 * rest of the form: a service sells packages, a course sells scheduled cohorts.
 */
const StepListingType = ({ data, onUpdate, onNext, locked = false }) => {
  const t = useT();

  const selectType = (typeId) => {
    const patch = { type: typeId };
    if (typeId === "oneTime" && (data.variants || []).length === 0) {
      patch.variants = [{ label: "", price: "", deliveryTime: "" }];
    }
    if (typeId === "timeline" && (data.timelines || []).length === 0) {
      patch.timelines = [
        {
          label: "",
          startDate: "",
          endDate: "",
          deadlineDate: "",
          price: "",
          maxParticipants: 1,
          sessions: [],
        },
      ];
    }
    onUpdate(patch);
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">{t("service.create.type.eyebrow")}</p>
        <h2 className="mt-3 text-lg font-semibold leading-snug tracking-[-0.01em] text-ink-950">
          {t("service.create.type.title")}
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
          {t("service.create.type.subtitle")}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {LISTING_TYPES.map((type) => {
          const Icon = type.icon;
          const selected = data.type === type.id;
          return (
            <button
              key={type.id}
              type="button"
              aria-pressed={selected}
              disabled={locked && !selected}
              onClick={() => selectType(type.id)}
              className={`flex flex-col gap-3 rounded-xl border p-5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                selected
                  ? "border-ink-900 bg-paper-subtle"
                  : "border-ink-300 bg-white hover:border-brand-600"
              }`}
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                  selected
                    ? "bg-solid text-white"
                    : "bg-paper-subtle text-ink-600"
                }`}
              >
                <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <span>
                <span className="block text-[14px] font-medium text-ink-950">
                  {t(type.labelKey)}
                </span>
                <span className="mt-1 block text-[12.5px] leading-relaxed text-ink-500">
                  {t(type.hintKey)}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {locked && (
        <p className="flex items-center gap-1.5 text-[12px] text-ink-500">
          <Lock size={13} aria-hidden="true" />
          {t("service.create.type.locked")}
        </p>
      )}

      <div className="flex justify-end border-t border-paper-line pt-6">
        <button
          type="button"
          disabled={!data.type}
          onClick={onNext}
          className="btn-primary disabled:opacity-30"
        >
          {t("service.create.type.next")}
          <ArrowRight size={16} aria-hidden="true" className="rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
};

export default StepListingType;
