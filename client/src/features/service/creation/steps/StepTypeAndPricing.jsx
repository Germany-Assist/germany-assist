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
    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
      <div>
        <h1 className="text-4xl font-bold text-ink-950 leading-tight">
          {t("service.create.pricing.title")}
        </h1>
        <p className="text-ink-500 mt-3 text-lg">
          {t("service.create.pricing.subtitle")}
        </p>
      </div>

      {priceLocked && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 ">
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
          className={`flex-1 p-4 rounded-2xl border flex flex-col gap-2 transition-all text-left disabled:cursor-not-allowed disabled:opacity-60 ${
            data.type === "oneTime"
              ? "border-ink-900 bg-ink-50 ring-2 ring-ink-900/20"
              : "border-paper-line "
          }`}
        >
          <Banknote
            className={
              data.type === "oneTime" ? "text-ink-900" : "text-ink-500"
            }
          />
          <div>
            <p className="font-bold text-sm text-ink-950 ">
              {t("service.create.pricing.oneTime")}
            </p>
            <p className="text-xs text-ink-500">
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
          className={`flex-1 p-4 rounded-2xl border flex flex-col gap-2 transition-all text-left disabled:cursor-not-allowed disabled:opacity-60 ${
            data.type === "timeline"
              ? "border-ink-900 bg-ink-50 ring-2 ring-ink-900/20"
              : "border-paper-line "
          }`}
        >
          <Calendar
            className={
              data.type === "timeline" ? "text-ink-900" : "text-ink-500"
            }
          />
          <div>
            <p className="font-bold text-sm text-ink-950 ">
              {t("service.create.pricing.timeline")}
            </p>
            <p className="text-xs text-ink-500">
              {t("service.create.pricing.timelineHint")}
            </p>
          </div>
        </button>
      </div>

      {/* 2. Dynamic Fields Section */}
      <div className="space-y-4">
        {data.type === "oneTime" && (
          <div className="space-y-4 animate-in slide-in-from-top-2 duration-300">
            <label className="block text-xs font-bold uppercase tracking-widest text-ink-500 mb-2 ml-1">
              {t("service.create.pricing.variants")}
            </label>
            {(data.variants || []).map((variant, idx) => (
              <div
                key={idx}
                className="flex gap-3 items-start bg-paper-subtle p-3 rounded-2xl border border-paper-line "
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
            <label className="block text-xs font-bold uppercase tracking-widest text-ink-500 mb-2 ml-1">
              {t("service.create.pricing.timelines")}
            </label>
            {(data.timelines || []).map((timeline, idx) => (
              <div
                key={idx}
                className="p-5 border border-paper-line rounded-2xl space-y-4 relative group bg-paper-subtle "
              >
                <div className="flex gap-4">
                  <input
                    placeholder={t("service.create.pricing.batchLabel")}
                    className="flex-1 bg-transparent border-b border-paper-line text-ink-950 font-bold py-2 focus:border-ink-900 outline-none"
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
                      className="w-full bg-transparent border-b border-paper-line text-ink-950 font-bold py-2 pl-5 focus:border-ink-900 outline-none"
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
                    className="w-[20%] bg-transparent border-b border-paper-line text-ink-950 font-bold py-2 focus:border-ink-900 outline-none disabled:cursor-not-allowed disabled:opacity-60"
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
                    <p className="text-[10px] uppercase font-bold text-ink-500 mb-1">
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
                    <p className="text-[10px] uppercase font-bold text-ink-500 mb-1">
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
                    <p className="text-[10px] uppercase font-bold text-ink-500 mb-1">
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
            className="w-full py-4 border-2 border-dashed border-paper-line rounded-2xl text-ink-500 hover:border-ink-900 hover:text-ink-900 hover:bg-ink-50 transition-all flex items-center justify-center gap-2 font-bold text-sm"
          >
            <Plus size={18} />{" "}
            {data.type === "oneTime"
              ? t("service.create.pricing.addVariant")
              : t("service.create.pricing.addTimeline")}
          </button>
        )}
      </div>

      {/* Navigation */}
      <div className="flex gap-4 pt-4 border-t border-paper-line ">
        <button
          type="button"
          onClick={onBack}
          className="p-4 rounded-2xl border border-paper-line text-ink-500 hover:bg-paper-subtle transition-all"
        >
          <ChevronLeft size={24} />
        </button>
        <button
          type="button"
          disabled={isInvalid}
          onClick={onNext}
          className="flex-1 flex items-center justify-center gap-2 bg-ink-950 disabled:opacity-20 text-white font-bold py-4 rounded-2xl transition-all shadow-xl hover:bg-ink-900 hover:text-white active:scale-95"
        >
          {t("service.create.pricing.next")} <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
};

export default StepTypeAndPricing;
