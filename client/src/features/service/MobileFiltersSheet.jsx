import React, { useEffect, useId, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import ModalPortal from "../../components/ui/ModalPortal";
import useDialogA11y from "../../components/ui/useDialogA11y";
import { useT } from "../../i18n/index.jsx";
import { localizeCategoryLabel } from "./serviceCategories";

const RATING_VALUES = ["4.5", "4", "3"];

function RadioRow({ name, value, checked, onChange, children }) {
  return (
    <label className="block cursor-pointer">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="peer sr-only"
      />
      <span className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-paper-line bg-white px-3.5 text-sm text-ink-700 transition-colors hover:border-ink-300 peer-checked:border-solid peer-checked:bg-solid peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink-900">
        <span>{children}</span>
        {checked && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
      </span>
    </label>
  );
}

export default function MobileFiltersSheet({
  open,
  onClose,
  categories = [],
  filters,
  onApply,
}) {
  const t = useT();
  const panelRef = useRef(null);
  const titleId = useId();
  const categoryName = useId();
  const ratingName = useId();
  const [draftCategory, setDraftCategory] = useState(filters.category || "");
  const [draftRating, setDraftRating] = useState(filters.minRating || "");

  useDialogA11y(open, onClose, panelRef);

  useEffect(() => {
    if (!open) return;
    setDraftCategory(filters.category || "");
    setDraftRating(filters.minRating || "");
  }, [open, filters.category, filters.minRating]);

  if (!open) return null;

  const handleClear = () => {
    onApply({ category: "", minRating: "", maxRating: "" });
    onClose();
  };

  const handleApply = () => {
    onApply({
      category: draftCategory,
      minRating: draftRating,
      maxRating: "",
    });
    onClose();
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-[110] sm:hidden">
        <div
          className="absolute inset-0 bg-black/40"
          onClick={onClose}
          aria-hidden="true"
        />
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="absolute inset-x-0 bottom-0 max-h-[86dvh] overflow-y-auto rounded-t-2xl border-t border-paper-line bg-white px-4 pb-5 pt-4 shadow-lift focus:outline-none"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id={titleId} className="text-base font-medium text-ink-950">
              {t("service.filters.sheetTitle", "Filter services")}
            </h2>
            <button
              type="button"
              data-autofocus
              onClick={onClose}
              aria-label={t("service.filters.close", "Close filters")}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-paper-line bg-white text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">
              {t("service.filters.category")}
            </p>
            <div
              role="radiogroup"
              aria-label={t("service.filters.category")}
              className="mt-2 grid gap-1.5"
            >
              <RadioRow
                name={categoryName}
                value=""
                checked={draftCategory === ""}
                onChange={setDraftCategory}
              >
                {t("service.filters.allCategories", "All categories")}
              </RadioRow>
              {(Array.isArray(categories) ? categories : []).map((category) => (
                <RadioRow
                  key={category.title || category.id}
                  name={categoryName}
                  value={category.title}
                  checked={draftCategory === category.title}
                  onChange={setDraftCategory}
                >
                  {localizeCategoryLabel(t, category)}
                </RadioRow>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">
              {t("service.filters.rating")}
            </p>
            <div
              role="radiogroup"
              aria-label={t("service.filters.rating")}
              className="mt-2 grid gap-1.5"
            >
              <RadioRow
                name={ratingName}
                value=""
                checked={draftRating === ""}
                onChange={setDraftRating}
              >
                {t("service.filters.anyRating", "Any rating")}
              </RadioRow>
              {RATING_VALUES.map((rating) => (
                <RadioRow
                  key={rating}
                  name={ratingName}
                  value={rating}
                  checked={draftRating === rating}
                  onChange={setDraftRating}
                >
                  {t(
                    rating === "4.5"
                      ? "service.filters.rating45"
                      : rating === "4"
                        ? "service.filters.rating4"
                        : "service.filters.rating3",
                  )}
                </RadioRow>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border border-paper-line bg-white px-4 text-sm text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              {t("public.services.clear", "Clear filters")}
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="btn-primary min-h-11 flex-1"
            >
              {t("service.filters.showResults", "Show results")}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
