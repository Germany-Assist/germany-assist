import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Trash2,
} from "lucide-react";
import DropdownMenu from "../DropdownMenu";
import MediaPicker from "./MediaPicker";
import PricingFields from "./PricingFields";
import { useT } from "../../../../i18n/index.jsx";
import {
  DELIVERY_MODES,
  DESCRIPTION_MAX_LENGTH,
  DESCRIPTION_MIN_LENGTH,
  MAX_TAGS,
  TITLE_MAX_LENGTH,
  hasCoverImage,
  tagsForCategory,
} from "../listingOptions";

/**
 * Step 2 — everything a client sees: cover image, title, category, delivery
 * mode, pricing/capacity, description, requirements and up to three tags.
 * Mirrors the approved add-listing form: nothing moves forward until every
 * required field is valid.
 */
const StepDetails = ({
  data,
  onUpdate,
  onNext,
  onBack,
  categories = [],
  subcategories = [],
  updateCategory,
  onAssetDeleted,
  verificationLoading = false,
  verificationError = "",
  hasVerifiedCategory = false,
  priceLocked = false,
}) => {
  const t = useT();
  const [attempted, setAttempted] = useState(false);
  const [tagsAtLimit, setTagsAtLimit] = useState(false);

  const isService = data.type === "oneTime";
  const selectedCategory = categories.find((c) => c.id === data.category);
  const tagPool = tagsForCategory(selectedCategory?.title);
  const selectedTags = data.tags || [];
  const requirements = data.requirements || [""];
  const descriptionLength = (data.description || "").length;

  const errors = useMemo(() => {
    const next = {};

    if (!hasCoverImage(data.assets)) {
      next.cover = t("service.create.details.coverRequired");
    }
    const title = (data.title || "").trim();
    if (!title) next.title = t("service.create.details.titleRequired");
    else if (title.length > TITLE_MAX_LENGTH) {
      next.title = t("service.create.details.titleTooLong", {
        max: TITLE_MAX_LENGTH,
      });
    }
    if (!data.category) next.category = t("service.create.details.categoryRequired");
    if (!data.subcategory) {
      next.subcategory = t("service.create.details.subcategoryRequired");
    }
    if (!data.deliveryMode) {
      next.deliveryMode = t("service.create.details.deliveryRequired");
    }

    if (isService) {
      const variants = data.variants || [];
      if (!variants.length) {
        next.pricing = t("service.create.details.packageRequired");
      } else if (
        variants.some(
          (variant) =>
            !String(variant.label || "").trim() ||
            Number(variant.price) <= 0 ||
            Number(variant.deliveryTime) <= 0,
        )
      ) {
        next.pricing = t("service.create.details.packageInvalid");
      }
    } else {
      const timelines = data.timelines || [];
      if (!timelines.length) {
        next.pricing = t("service.create.details.cohortRequired");
      } else if (
        timelines.some(
          (timeline) =>
            !String(timeline.label || "").trim() ||
            Number(timeline.price) <= 0 ||
            Number(timeline.maxParticipants) <= 0 ||
            !timeline.startDate ||
            !timeline.endDate ||
            !timeline.deadlineDate ||
            new Date(timeline.endDate) < new Date(timeline.startDate),
        )
      ) {
        next.pricing = t("service.create.details.cohortInvalid");
      }
    }

    if (descriptionLength < DESCRIPTION_MIN_LENGTH) {
      next.description = t("service.create.details.descriptionTooShort", {
        min: DESCRIPTION_MIN_LENGTH,
      });
    }
    if (descriptionLength > DESCRIPTION_MAX_LENGTH) {
      next.description = t("service.create.details.descriptionTooLong", {
        max: DESCRIPTION_MAX_LENGTH,
      });
    }

    return next;
  }, [
    data.assets,
    data.title,
    data.category,
    data.subcategory,
    data.deliveryMode,
    data.variants,
    data.timelines,
    descriptionLength,
    isService,
    t,
  ]);

  const showError = (field) => attempted && errors[field];

  const handleContinue = () => {
    setAttempted(true);
    if (Object.keys(errors).length > 0) {
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }
    onNext();
  };

  const toggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      onUpdate({ tags: selectedTags.filter((item) => item !== tag) });
      setTagsAtLimit(false);
      return;
    }
    if (selectedTags.length >= MAX_TAGS) {
      setTagsAtLimit(true);
      return;
    }
    onUpdate({ tags: [...selectedTags, tag] });
    setTagsAtLimit(false);
  };

  const handleRequirementChange = (index, value) => {
    const next = [...requirements];
    next[index] = value;
    onUpdate({ requirements: next });
  };

  const addRequirement = () => {
    onUpdate({ requirements: [...requirements, ""] });
  };

  const removeRequirement = (index) => {
    const next = requirements.filter((_, i) => i !== index);
    onUpdate({ requirements: next.length ? next : [""] });
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">{t("service.create.details.eyebrow")}</p>
        <h2 className="mt-3 text-2xl font-medium leading-tight tracking-[-0.02em] text-ink-950">
          {isService
            ? t("service.create.details.serviceTitle")
            : t("service.create.details.courseTitle")}
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
          {t("service.create.details.subtitle")}
        </p>
      </div>

      {attempted && Object.keys(errors).length > 0 && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] text-red-700"
        >
          {t("service.create.details.fixErrors")}
        </p>
      )}

      <section className="space-y-4 border-t border-paper-line pt-6">
        <h3 className="text-[13px] font-medium text-ink-950">
          {t("service.create.details.coverSection")}
        </h3>
        <MediaPicker
          data={data}
          onUpdate={onUpdate}
          onAssetDeleted={onAssetDeleted}
        />
        {showError("cover") && (
          <p className="text-[11.5px] text-red-600">{errors.cover}</p>
        )}
      </section>

      <section className="space-y-4 border-t border-paper-line pt-6">
        <h3 className="text-[13px] font-medium text-ink-950">
          {t("service.create.details.identitySection")}
        </h3>

        <div>
          <label
            htmlFor="listing-title"
            className="mb-2 block text-[13px] font-medium text-ink-900"
          >
            {t("service.create.details.titleLabel")}{" "}
            <span className="text-red-500">*</span>
          </label>
          <input
            id="listing-title"
            type="text"
            maxLength={TITLE_MAX_LENGTH}
            className={`field text-[15px] ${
              showError("title") ? "border-red-400" : ""
            }`}
            placeholder={t("service.create.details.titlePlaceholder")}
            value={data.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
          />
          <div className="mt-1 flex items-center justify-between">
            {showError("title") ? (
              <p className="text-[11.5px] text-red-600">{errors.title}</p>
            ) : (
              <span />
            )}
            <span className="font-mono text-[10px] text-ink-400">
              {data.title.length} / {TITLE_MAX_LENGTH}
            </span>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-[13px] font-medium text-ink-900">
            {t("service.common.category")}{" "}
            <span className="text-red-500">*</span>
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <DropdownMenu
              placeholder={t("service.common.category")}
              categories={categories}
              selectedValue={data.category}
              disabled={verificationLoading || !hasVerifiedCategory}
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
                <span>
                  {t("service.create.stepBasics.categoryVerificationEmpty")}
                </span>
              </p>
              <Link
                to="/dashboard/verification"
                className="mt-2 inline-flex font-medium underline decoration-amber-400 underline-offset-4 hover:decoration-amber-900"
              >
                {t("service.create.stepBasics.categoryVerificationAction")}
              </Link>
            </div>
          )}
          {(showError("category") || showError("subcategory")) && (
            <p className="mt-2 text-[11.5px] text-red-600">
              {errors.category || errors.subcategory}
            </p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-[13px] font-medium text-ink-900">
            {t("service.create.details.deliveryMode")}{" "}
            <span className="text-red-500">*</span>
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            {DELIVERY_MODES.map((mode) => {
              const Icon = mode.icon;
              const selected = data.deliveryMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdate({ deliveryMode: mode.id })}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-[12.5px] transition-colors ${
                    selected
                      ? "border-ink-900 bg-paper-subtle font-medium text-ink-950"
                      : "border-paper-line bg-white text-ink-600 hover:border-ink-300"
                  }`}
                >
                  <Icon size={15} strokeWidth={1.5} aria-hidden="true" />
                  {t(mode.labelKey)}
                </button>
              );
            })}
          </div>
          {showError("deliveryMode") && (
            <p className="mt-1 text-[11.5px] text-red-600">
              {errors.deliveryMode}
            </p>
          )}
        </div>
      </section>

      <section className="space-y-4 border-t border-paper-line pt-6">
        <h3 className="text-[13px] font-medium text-ink-950">
          {isService
            ? t("service.create.details.packagesSection")
            : t("service.create.details.cohortsSection")}
        </h3>
        <PricingFields
          data={data}
          onUpdate={onUpdate}
          priceLocked={priceLocked}
        />
        {showError("pricing") && (
          <p className="text-[11.5px] text-red-600">{errors.pricing}</p>
        )}
      </section>

      <section className="space-y-4 border-t border-paper-line pt-6">
        <h3 className="text-[13px] font-medium text-ink-950">
          {t("service.create.details.descriptionSection")}
        </h3>

        <div>
          <label
            htmlFor="listing-description"
            className="mb-2 block text-[13px] font-medium text-ink-900"
          >
            {t("service.create.stepBasics.description")}{" "}
            <span className="text-red-500">*</span>
          </label>
          <textarea
            id="listing-description"
            maxLength={DESCRIPTION_MAX_LENGTH}
            className={`field h-32 resize-none py-3 text-[15px] ${
              showError("description") ? "border-red-400" : ""
            }`}
            placeholder={t("service.create.stepBasics.descriptionPlaceholder")}
            value={data.description}
            onChange={(e) => onUpdate({ description: e.target.value })}
          />
          <div className="mt-1 flex items-center justify-between">
            {showError("description") ? (
              <p className="text-[11.5px] text-red-600">
                {errors.description}
              </p>
            ) : (
              <span />
            )}
            <span
              className={`font-mono text-[10px] ${
                descriptionLength < DESCRIPTION_MIN_LENGTH
                  ? "text-red-500"
                  : "text-ink-400"
              }`}
            >
              {descriptionLength} / {DESCRIPTION_MAX_LENGTH} ·{" "}
              {t("service.create.details.minChars", {
                min: DESCRIPTION_MIN_LENGTH,
              })}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <label className="block text-[13px] font-medium text-ink-900">
            {t("service.create.details.requirementsLabel")}{" "}
            <span className="text-ink-400">
              ({t("service.create.details.optional")})
            </span>
          </label>
          <p className="text-[12.5px] text-ink-500">
            {t("service.create.stepBasics.requirementsHint")}
          </p>
          {requirements.map((requirement, index) => (
            <div key={index} className="flex gap-2">
              <input
                type="text"
                className="field flex-1 text-[14px]"
                placeholder={t(
                  "service.create.stepBasics.requirementPlaceholder",
                )}
                value={requirement}
                onChange={(e) =>
                  handleRequirementChange(index, e.target.value)
                }
              />
              <button
                type="button"
                onClick={() => removeRequirement(index)}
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
      </section>

      <section className="space-y-3 border-t border-paper-line pt-6">
        <h3 className="flex items-center gap-2 text-[13px] font-medium text-ink-950">
          <Tag size={14} strokeWidth={1.5} aria-hidden="true" />
          {t("service.create.details.tags")}{" "}
          <span className="font-normal text-ink-400">
            ({t("service.create.details.tagsSelected", {
              count: selectedTags.length,
              max: MAX_TAGS,
            })})
          </span>
        </h3>
        <p className="text-[12.5px] text-ink-500">
          {t("service.create.details.tagsHint", { max: MAX_TAGS })}
        </p>

        {tagPool.length === 0 ? (
          <p className="text-[12px] text-ink-400">
            {t("service.create.details.tagsEmpty")}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {tagPool.map((tag) => {
              const selected = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleTag(tag)}
                  className={`rounded-full border px-3 py-1 text-[11.5px] font-medium transition-colors ${
                    selected
                      ? "border-ink-900 bg-ink-900 text-white"
                      : "border-paper-line bg-white text-ink-600 hover:border-ink-900 hover:text-ink-950"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}

        {tagsAtLimit && (
          <p className="text-[11.5px] text-red-600">
            {t("service.create.details.tagsLimit", { max: MAX_TAGS })}
          </p>
        )}
      </section>

      <section className="space-y-3 border-t border-paper-line pt-6">
        <h3 className="text-[13px] font-medium text-ink-950">
          {t("service.create.details.advanced")}
        </h3>
        <div>
          <label
            htmlFor="service-pause-limit"
            className="mb-1 block text-[12.5px] font-medium text-ink-900"
          >
            {t("service.create.stepBasics.pauseLimit")}
          </label>
          <p className="mb-2 text-[12px] text-ink-500">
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
      </section>

      <div className="flex gap-3 border-t border-paper-line pt-6">
        <button
          type="button"
          onClick={onBack}
          aria-label={t("common.back")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-paper-line text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-950"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleContinue}
          className="btn-primary flex-1"
        >
          {t("service.create.details.next")}
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default StepDetails;
