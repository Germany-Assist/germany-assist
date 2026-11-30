import React from "react";
import {
  ChevronRight,
  ChevronLeft,
  Banknote,
  Calendar,
  Plus,
  Trash2,
  Clock,
  Users,
} from "lucide-react";
import { useT } from "../../../../i18n/index.jsx";

const StepTypeAndPricing = ({
  data,
  onUpdate,
  onNext,
  onBack,
  priceLocked = false,
}) => {
  const t = useT();
  // Logic: Ensure we have at least one valid entry based on the type
  const isInvalid =
    !data.type ||
    (data.type === "oneTime" &&
      (!data.variants ||
        data.variants.length === 0 ||
        data.variants.some(
          (v) => !v.label || v.price <= 0 || v.deliveryTime < 0,
        ))) ||
    (data.type === "timeline" &&
      (!data.timelines ||
        data.timelines.length === 0 ||
        data.timelines.some(
          (t) =>
            !t.label || !t.startDate || t.price <= 0 || t.maxParticipants <= 0,
        )));

  // Helper to add new items
  const addItem = () => {
    if (data.type === "oneTime") {
      const newVariants = [
        ...(data.variants || []),
        { label: "", price: "", deliveryTime: "" },
      ];
      onUpdate({ variants: newVariants });
    } else {
      const newTimelines = [
        ...(data.timelines || []),
        {
          label: "",
          startDate: "",
          endDate: "",
          price: "",
          maxParticipants: 1,
        },
      ];
      onUpdate({ timelines: newTimelines });
    }
  };

  // Helper to remove items
  const removeItem = (index) => {
    if (data.type === "oneTime") {
      onUpdate({ variants: data.variants.filter((_, i) => i !== index) });
    } else {
      onUpdate({ timelines: data.timelines.filter((_, i) => i !== index) });
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">
          {t("service.create.pricing.eyebrow", "Pricing")}
        </p>
        <h2 className="mt-3 text-2xl font-medium leading-tight tracking-[-0.02em] text-ink-950">
          {t("service.create.pricing.title")}
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
          {t("service.create.pricing.subtitle")}
        </p>
      </div>

      {priceLocked && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-[12.5px] leading-relaxed text-amber-900 ">
          {t(
            "service.create.pricing.priceLocked",
            "This service already has an order. You can still update the description, images and package names, but prices and the package structure are locked.",
          )}
        </div>
      )}

      {/* 1. Service Type Selection */}
      <div className="flex gap-4">
        <button
          type="button"
          disabled={priceLocked}
          onClick={() =>
            !priceLocked && onUpdate({ type: "oneTime", timelines: [] })
          }
          className={`flex flex-1 flex-col gap-2 rounded-xl border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            data.type === "oneTime"
              ? "border-ink-900 bg-paper-subtle"
              : "border-paper-line bg-white hover:border-ink-300"
          }`}
        >
          <Banknote
            className={
              data.type === "oneTime" ? "text-ink-900" : "text-ink-500"
            }
          />
          <div>
            <p className="text-[14px] font-medium text-ink-950 ">
              {t("service.create.pricing.oneTime")}
            </p>
            <p className="text-[12.5px] leading-relaxed text-ink-500">
              {t("service.create.pricing.oneTimeHint")}
            </p>
          </div>
        </button>

        <button
          type="button"
          disabled={priceLocked}
          onClick={() =>
            !priceLocked && onUpdate({ type: "timeline", variants: [] })
          }
          className={`flex flex-1 flex-col gap-2 rounded-xl border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            data.type === "timeline"
              ? "border-ink-900 bg-paper-subtle"
              : "border-paper-line bg-white hover:border-ink-300"
          }`}
        >
          <Calendar
            className={
              data.type === "timeline" ? "text-ink-900" : "text-ink-500"
            }
          />
          <div>
            <p className="text-[14px] font-medium text-ink-950 ">
              {t("service.create.pricing.timeline")}
            </p>
            <p className="text-[12.5px] leading-relaxed text-ink-500">
              {t("service.create.pricing.timelineHint")}
            </p>
          </div>
        </button>
      </div>

      {/* 2. Dynamic Fields Section */}
      <div className="space-y-4">
        {data.type === "oneTime" && (
          <div className="space-y-4 animate-in slide-in-from-top-2 duration-300">
            <label className="meta mb-2 block">
              {t("service.create.pricing.variants")}
            </label>
            {(data.variants || []).map((variant, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-paper-line bg-paper-subtle p-3 "
              >
                <div className="flex-1 space-y-3">
                  <input
                    placeholder={t("service.create.pricing.variantName")}
                    className="w-full p-2 bg-transparent border-b border-paper-line text-ink-950 focus:border-ink-900 outline-none"
                    value={variant.label}
                    onChange={(e) => {
                      const v = [...data.variants];
                      v[idx].label = e.target.value;
                      onUpdate({ variants: v });
                    }}
                  />
                  <div className="flex gap-3">
                    <div className="flex-1 relative">
                      <Clock
                        size={14}
                        className="absolute left-2 top-3 text-ink-500"
                      />
                      <input
                        type="number"
                        placeholder={t("service.create.pricing.deliveryTime")}
                        className="w-full pl-8 p-2 text-sm border border-paper-line rounded-lg bg-transparent text-ink-950 focus:border-ink-900 outline-none"
                        value={variant.deliveryTime}
                        onChange={(e) => {
                          const v = [...data.variants];
                          v[idx].deliveryTime = parseFloat(e.target.value) || 0;
                          onUpdate({ variants: v });
                        }}
                      />
                    </div>
                    <input
                      type="number"
                      placeholder={t("service.create.pricing.price")}
                      disabled={priceLocked}
                      className="w-24 p-2 text-sm border border-paper-line rounded-lg bg-transparent text-ink-950 focus:border-ink-900 outline-none disabled:cursor-not-allowed disabled:opacity-60"
                      value={variant.price}
                      onChange={(e) => {
                        const v = [...data.variants];
                        v[idx].price = parseFloat(e.target.value) || 0;
                        onUpdate({ variants: v });
                      }}
                    />
                  </div>
                </div>
                {!priceLocked && (
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    aria-label={t("service.create.pricing.removeItem")}
                    className="mt-2 text-ink-500 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {data.type === "timeline" && (
          <div className="space-y-4 animate-in slide-in-from-top-2 duration-300">
            <label className="meta mb-2 block">
              {t("service.create.pricing.timelines")}
            </label>
            {(data.timelines || []).map((timeline, idx) => (
              <div
                key={idx}
                className="relative space-y-4 rounded-xl border border-paper-line bg-paper-subtle p-5 "
              >
                <div className="flex gap-4">
                  <input
                    placeholder={t("service.create.pricing.batchLabel")}
                    className="flex-1 bg-transparent border-b border-paper-line text-[13px] font-medium text-ink-950 py-2 focus:border-ink-900 outline-none"
                    value={timeline.label}
                    onChange={(e) => {
                      const t = [...data.timelines];
                      t[idx].label = e.target.value;
                      onUpdate({ timelines: t });
                    }}
                  />
                  <div className="relative w-[25%]">
                    <Users
                      size={14}
                      className="absolute left-0 top-3 text-ink-500"
                    />
                    <input
                      type="number"
                      placeholder={t("service.create.pricing.maxPeople")}
                      className="w-full bg-transparent border-b border-paper-line text-[13px] font-medium text-ink-950 py-2 pl-5 focus:border-ink-900 outline-none"
                      value={timeline.maxParticipants}
                      onChange={(e) => {
                        const t = [...data.timelines];
                        t[idx].maxParticipants = parseInt(e.target.value) || 0;
                        onUpdate({ timelines: t });
                      }}
                    />
                  </div>
                  <input
                    type="number"
                    placeholder={t("service.create.pricing.price")}
                    disabled={priceLocked}
                    className="w-[20%] bg-transparent border-b border-paper-line text-[13px] font-medium text-ink-950 py-2 focus:border-ink-900 outline-none disabled:cursor-not-allowed disabled:opacity-60"
                    value={timeline.price}
                    onChange={(e) => {
                      const t = [...data.timelines];
                      t[idx].price = parseFloat(e.target.value) || 0;
                      onUpdate({ timelines: t });
                    }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="mb-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                      {t("service.create.pricing.start")}
                    </p>
                    <input
                      type="date"
                      className="w-full bg-transparent text-sm outline-none"
                      value={timeline.startDate}
                      onChange={(e) => {
                        const t = [...data.timelines];
                        t[idx].startDate = e.target.value;
                        onUpdate({ timelines: t });
                      }}
                    />
                  </div>
                  <div>
                    <p className="mb-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                      {t("service.create.pricing.end")}
                    </p>
                    <input
                      type="date"
                      className="w-full bg-transparent text-sm outline-none"
                      value={timeline.endDate}
                      onChange={(e) => {
                        const t = [...data.timelines];
                        t[idx].endDate = e.target.value;
                        onUpdate({ timelines: t });
                      }}
                    />
                  </div>
                  <div>
                    <p className="mb-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                      {t("service.create.pricing.deadline")}
                    </p>
                    <input
                      type="date"
                      className="w-full bg-transparent text-sm outline-none"
                      value={timeline.deadlineDate}
                      onChange={(e) => {
                        const t = [...data.timelines];
                        t[idx].deadlineDate = e.target.value;
                        onUpdate({ timelines: t });
                      }}
                    />
                  </div>
                </div>
                {!priceLocked && (
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    aria-label={t("service.create.pricing.removeItem")}
                    className="absolute top-4 right-4 text-ink-500 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {data.type && !priceLocked && (
          <button
            type="button"
            onClick={addItem}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-paper-line py-4 text-[12.5px] font-medium text-ink-500 transition-colors hover:border-ink-900 hover:bg-paper-subtle hover:text-ink-950"
          >
            <Plus size={18} />{" "}
            {data.type === "oneTime"
              ? t("service.create.pricing.addVariant")
              : t("service.create.pricing.addTimeline")}
          </button>
        )}
      </div>

      {/* Navigation */}
      <div className="flex gap-3 border-t border-paper-line pt-6 ">
        <button
          type="button"
          onClick={onBack}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-paper-line text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-950"
        >
          <ChevronLeft size={24} />
        </button>
        <button
          type="button"
          disabled={isInvalid}
          onClick={onNext}
          className="btn-primary flex-1 disabled:opacity-30"
        >
          {t("service.create.pricing.next")} <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
};

export default StepTypeAndPricing;
