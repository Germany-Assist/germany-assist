import React from "react";
import { Plus, Trash2, Users, Clock, Banknote } from "lucide-react";
import SessionCalendar from "./SessionCalendar";
import PickerInput from "../../../../components/ui/PickerInput";
import { useT } from "../../../../i18n/index.jsx";
import { useMeta } from "../../../../contexts/MetadataContext";
import {
  dateFromKey,
  formatHours,
  isSessionValid,
  sessionCountLabel,
  summarizeSessions,
  toDateKey,
} from "../../sessions";

/**
 * Shift a YYYY-MM-DD key by a number of days without leaving the local
 * calendar (a plain Date arithmetic would drift across DST boundaries).
 */
const shiftDateKey = (key, days) => {
  const date = dateFromKey(key);
  if (!date) return "";
  date.setDate(date.getDate() + days);
  return toDateKey(date);
};

/**
 * Price + capacity fields for the selected listing type.
 * Service (oneTime) gets packages with a price and a delivery deadline.
 * Course (timeline) gets cohorts with dates and a participant cap.
 */
const formatEuro = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
};

const VariantNameField = ({ index, value, error = "", onChange }) => {
  const t = useT();
  const inputId = `variant-label-${index}`;
  const errorId = `${inputId}-error`;

  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-1 block font-sans text-[12px] font-medium text-ink-500"
      >
        {t("service.create.details.variantName")}{" "}
        <span className="text-red-500" aria-hidden="true">
          *
        </span>
      </label>
      <input
        id={inputId}
        type="text"
        className={`field text-[14px] ${error ? "border-red-400" : ""}`}
        placeholder={t("service.create.pricing.variantName")}
        value={value}
        aria-required="true"
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={onChange}
      />
      {error && (
        <p id={errorId} className="mt-1 text-[12px] text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

const PricingFields = ({
  data,
  onUpdate,
  priceLocked = false,
  variantNameErrors = {},
  showVariantNameErrors = false,
}) => {
  const t = useT();
  const { meta } = useMeta();
  const isService = data.type === "oneTime";
  const items = isService ? data.variants || [] : data.timelines || [];
  const rawFeeRate = Number(meta?.platformFeeRate);
  const feeRate =
    meta?.platformFeeRate !== undefined &&
    Number.isFinite(rawFeeRate) &&
    rawFeeRate >= 0 &&
    rawFeeRate <= 1
      ? rawFeeRate
      : 0.2;
  const feePercent = Number(
    (
      Number.isFinite(Number(meta?.platformFeePercent)) &&
      meta?.platformFeePercent !== undefined
        ? Number(meta.platformFeePercent)
        : feeRate * 100
    ).toFixed(2),
  );
  const netPercent = Number((100 - feePercent).toFixed(2));
  const netForPrice = (price) => {
    const gross = Number(price);
    if (!Number.isFinite(gross) || gross <= 0) return null;
    return gross * (1 - feeRate);
  };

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
          sessions: [],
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

  /* The calendar is the source of truth for a cohort's span: whenever the
   * provider adds or removes a day, the cohort start/end dates follow the
   * earliest and latest session so the review step cannot contradict the
   * timetable. */
  const updateSessions = (index, sessions) => {
    const patch = { sessions };
    const dates = sessions
      .filter((session) => isSessionValid(session))
      .map((session) => session.date)
      .sort();
    if (dates.length > 0) {
      const startDate = dates[0];
      // Only re-derive the deadline when the course start actually moved, so
      // editing a session time does not overwrite a hand-picked deadline.
      if (startDate !== items[index]?.startDate) {
        patch.deadlineDate = shiftDateKey(startDate, -1);
      }
      patch.startDate = startDate;
      patch.endDate = dates[dates.length - 1];
    }
    updateItem(index, patch);
  };

  const courseSchedule = React.useMemo(() => {
    if (isService) return summarizeSessions([]);
    return summarizeSessions(
      (data.timelines || []).flatMap((timeline) => timeline.sessions || []),
    );
  }, [data.timelines, isService]);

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

      <div
        role="note"
        className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-[12.5px] leading-relaxed text-brand-900"
      >
        <p className="font-semibold">
          {t("service.create.pricing.commissionTitle", {
            percent: feePercent,
          })}
        </p>
        <p className="mt-1 text-brand-800">
          {t("service.create.pricing.commissionHint", {
            percent: feePercent,
            netPercent,
          })}
        </p>
      </div>

      {items.map((item, index) => (
        <div
          key={index}
          className="relative space-y-3 rounded-xl border border-paper-line bg-paper-subtle p-4"
        >
          {isService ? (
            <>
              <VariantNameField
                index={index}
                value={item.label}
                error={
                  showVariantNameErrors ? variantNameErrors[index] || "" : ""
                }
                onChange={(e) => updateItem(index, { label: e.target.value })}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center gap-1 font-sans text-[12px] font-medium text-ink-500">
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
                      updateItem(index, { price: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 font-sans text-[12px] font-medium text-ink-500">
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
                      updateItem(index, { deliveryTime: e.target.value })
                    }
                  />
                </div>
              </div>
              {netForPrice(item.price) !== null && (
                <p className="rounded-lg border border-paper-line bg-white px-3 py-2 text-[12px] text-ink-600">
                  {t("service.create.pricing.netReceipt", {
                    net: formatEuro(netForPrice(item.price)),
                    percent: feePercent,
                  })}
                </p>
              )}
            </>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px_120px]">
                <div>
                  <label className="mb-1 block font-sans text-[12px] font-medium text-ink-500">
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
                  <label className="mb-1 flex items-center gap-1 font-sans text-[12px] font-medium text-ink-500">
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
                        maxParticipants: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 font-sans text-[12px] font-medium text-ink-500">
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
                      updateItem(index, { price: e.target.value })
                    }
                  />
                </div>
              </div>

              {netForPrice(item.price) !== null && (
                <p className="rounded-lg border border-paper-line bg-white px-3 py-2 text-[12px] text-ink-600">
                  {t("service.create.pricing.netReceipt", {
                    net: formatEuro(netForPrice(item.price)),
                    percent: feePercent,
                  })}
                </p>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-sans text-[12px] font-medium text-ink-500">
                    {t("service.create.pricing.start")}
                  </label>
                  <PickerInput
                    type="date"
                    className="field text-[13px]"
                    value={item.startDate}
                    onChange={(e) => {
                      const startDate = e.target.value;
                      const patch = { startDate };
                      // The deadline is derived from the start day but stays
                      // editable; it can never land on or after that day.
                      if (startDate) {
                        patch.deadlineDate = shiftDateKey(startDate, -1);
                      }
                      updateItem(index, patch);
                    }}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-sans text-[12px] font-medium text-ink-500">
                    {t("service.create.pricing.end")}
                  </label>
                  <PickerInput
                    type="date"
                    className="field text-[13px]"
                    value={item.endDate}
                    onChange={(e) =>
                      updateItem(index, { endDate: e.target.value })
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-sans text-[12px] font-medium text-ink-500">
                    {t("service.create.details.registrationDeadline")}
                  </label>
                  <PickerInput
                    type="date"
                    className="field text-[13px]"
                    max={
                      item.startDate
                        ? shiftDateKey(item.startDate, -1)
                        : undefined
                    }
                    value={item.deadlineDate}
                    onChange={(e) =>
                      updateItem(index, { deadlineDate: e.target.value })
                    }
                  />
                  <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
                    {t("service.create.details.registrationDeadlineHint")}
                  </p>
                </div>
              </div>

              {(item.sessions || []).length > 0 && (
                <p className="text-[12px] leading-relaxed text-ink-500">
                  {t("service.create.pricing.datesFromCalendar")}
                </p>
              )}

              <div className="border-t border-paper-line pt-4">
                <SessionCalendar
                  sessions={item.sessions || []}
                  onChange={(sessions) => updateSessions(index, sessions)}
                  showMeetingLink={false}
                  idPrefix={`cohort-${index}`}
                />
              </div>
            </>
          )}

          {!priceLocked && (
            <button
              type="button"
              onClick={() => removeItem(index)}
              aria-label={t("service.create.pricing.removeItem")}
              className="absolute right-3 top-3 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-500 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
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
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-ink-300 bg-white py-4 text-[12.5px] font-medium text-ink-600 transition-colors hover:border-brand-700 hover:bg-paper-subtle hover:text-ink-950"
        >
          <Plus size={18} />{" "}
          {isService
            ? t("service.create.pricing.addVariant")
            : t("service.create.pricing.addTimeline")}
        </button>
      )}

      {!isService && courseSchedule.sessionCount > 0 && (
        <p className="rounded-lg border border-paper-line bg-white px-4 py-3 text-[12px] text-ink-600">
          {t("service.create.pricing.courseTotal", {
            sessions: sessionCountLabel(courseSchedule.sessionCount, t),
            hours: formatHours(courseSchedule.totalMinutes),
          })}
        </p>
      )}
    </div>
  );
};

export default PricingFields;
