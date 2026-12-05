import React from "react";
import { Plus, Trash2, Users, Clock, Banknote } from "lucide-react";
import { useT } from "../../../../i18n/index.jsx";

/**
 * Price + capacity fields for the selected listing type.
 * Service (oneTime) gets packages with a price and a delivery deadline.
 * Course (timeline) gets cohorts with dates and a participant cap.
 */
const PricingFields = ({ data, onUpdate, priceLocked = false }) => {
  const t = useT();
  const isService = data.type === "oneTime";
  const items = isService ? data.variants || [] : data.timelines || [];

  const addItem = () => {
    if (isService) {
      onUpdate({
        variants: [
          ...(data.variants || []),
          { label: "", price: "", deliveryTime: "" },
        ],
      });
      return;
    }
    onUpdate({
      timelines: [
        ...(data.timelines || []),
        {
          label: "",
          startDate: "",
          endDate: "",
          deadlineDate: "",
          price: "",
          maxParticipants: 1,
        },
      ],
    });
  };

  const removeItem = (index) => {
    if (isService) {
      onUpdate({ variants: data.variants.filter((_, i) => i !== index) });
      return;
    }
    onUpdate({ timelines: data.timelines.filter((_, i) => i !== index) });
  };

  const updateItem = (index, patch) => {
    if (isService) {
      const next = [...data.variants];
      next[index] = { ...next[index], ...patch };
      onUpdate({ variants: next });
      return;
    }
    const next = [...data.timelines];
    next[index] = { ...next[index], ...patch };
    onUpdate({ timelines: next });
  };

  return (
    <div className="space-y-4">
      {priceLocked && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-[12.5px] leading-relaxed text-amber-900">
          {t("service.create.pricing.priceLocked")}
        </div>
      )}

      <p className="text-[12.5px] leading-relaxed text-ink-500">
        {isService
          ? t("service.create.details.packagesHint")
          : t("service.create.details.cohortsHint")}
      </p>

      {items.map((item, index) => (
        <div
          key={index}
          className="relative space-y-3 rounded-xl border border-paper-line bg-paper-subtle p-4"
        >
          {isService ? (
            <>
              <div>
                <label className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                  {t("service.create.details.variantName")}
                </label>
                <input
                  type="text"
                  className="field text-[14px]"
                  placeholder={t("service.create.pricing.variantName")}
                  value={item.label}
                  onChange={(e) => updateItem(index, { label: e.target.value })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                    <Banknote size={11} /> {t("service.create.details.price")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="field text-[14px] disabled:cursor-not-allowed disabled:opacity-60"
                    placeholder="€ 0"
                    disabled={priceLocked}
                    value={item.price}
                    onChange={(e) =>
                      updateItem(index, {
                        price: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                    <Clock size={11} />{" "}
                    {t("service.create.details.deadline")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="field text-[14px]"
                    placeholder={t("service.create.details.deadlinePlaceholder")}
                    value={item.deliveryTime}
                    onChange={(e) =>
                      updateItem(index, {
                        deliveryTime: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px_120px]">
                <div>
                  <label className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                    {t("service.create.details.cohortName")}
                  </label>
                  <input
                    type="text"
                    className="field text-[14px]"
                    placeholder={t("service.create.pricing.batchLabel")}
                    value={item.label}
                    onChange={(e) =>
                      updateItem(index, { label: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                    <Users size={11} />{" "}
                    {t("service.create.details.maxParticipants")}
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="field text-[14px]"
                    value={item.maxParticipants}
                    onChange={(e) =>
                      updateItem(index, {
                        maxParticipants: parseInt(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                    <Banknote size={11} /> {t("service.create.details.price")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="field text-[14px] disabled:cursor-not-allowed disabled:opacity-60"
                    placeholder="€ 0"
                    disabled={priceLocked}
                    value={item.price}
                    onChange={(e) =>
                      updateItem(index, {
                        price: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                    {t("service.create.pricing.start")}
                  </label>
                  <input
                    type="date"
                    className="field text-[13px]"
                    value={item.startDate}
                    onChange={(e) =>
                      updateItem(index, { startDate: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                    {t("service.create.pricing.end")}
                  </label>
                  <input
                    type="date"
                    className="field text-[13px]"
                    value={item.endDate}
                    onChange={(e) =>
                      updateItem(index, { endDate: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-500">
                    {t("service.create.details.registrationDeadline")}
                  </label>
                  <input
                    type="date"
                    className="field text-[13px]"
                    value={item.deadlineDate}
                    onChange={(e) =>
                      updateItem(index, { deadlineDate: e.target.value })
                    }
                  />
                </div>
              </div>
            </>
          )}

          {!priceLocked && (
            <button
              type="button"
              onClick={() => removeItem(index)}
              aria-label={t("service.create.pricing.removeItem")}
              className="absolute right-3 top-3 text-ink-500 transition-colors hover:text-red-500"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      ))}

      {!priceLocked && (
        <button
          type="button"
          onClick={addItem}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-paper-line py-4 text-[12.5px] font-medium text-ink-500 transition-colors hover:border-brand-700 hover:bg-paper-subtle hover:text-ink-950"
        >
          <Plus size={18} />{" "}
          {isService
            ? t("service.create.pricing.addVariant")
            : t("service.create.pricing.addTimeline")}
        </button>
      )}
    </div>
  );
};

export default PricingFields;
