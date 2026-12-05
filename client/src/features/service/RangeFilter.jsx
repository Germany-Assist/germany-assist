import React, { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useT } from "../../i18n/index.jsx";

function RangeFilter({ label, minKey, maxKey, filters, onUpdate }) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const panelId = useId();

  const minValue = filters[minKey];
  const maxValue = filters[maxKey];
  const isActive = Boolean(minValue || maxValue);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative w-full sm:w-auto" ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={
          isActive
            ? t("service.filters.priceAriaActive")
            : t("service.filters.priceAria")
        }
        className={`inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:w-auto sm:justify-start ${
          isOpen || isActive
            ? "border-ink-300 bg-ink-50 text-ink-950 "
            : "border-ink-200 bg-white text-ink-700 hover:bg-ink-50 "
        }`}
      >
        <span>{label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          id={panelId}
          className="absolute left-0 top-full z-50 mt-2 w-[260px] max-w-[calc(100vw-2rem)] rounded-2xl border border-ink-200 bg-white p-4 shadow-xl sm:left-auto sm:right-0 "
        >
          <p className="text-[10px] font-bold uppercase tracking-widest text-ink-500 ">
            {t("service.filters.rangeTitle", "Set {label} range (EUR)", {
              label,
            })}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <label className="sr-only" htmlFor={`${panelId}-min`}>
              {t("service.filters.minAria")}
            </label>
            <input
              id={`${panelId}-min`}
              type="number"
              min="0"
              step="1"
              inputMode="decimal"
              placeholder={t("service.filters.minPlaceholder")}
              value={minValue}
              onChange={(event) => onUpdate(minKey, event.target.value)}
              className="min-h-11 w-full rounded-lg border border-ink-200 bg-white px-3 text-sm text-ink-950 outline-none transition-colors placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700 "
            />
            <span className="text-ink-500" aria-hidden="true">
              –
            </span>
            <label className="sr-only" htmlFor={`${panelId}-max`}>
              {t("service.filters.maxAria")}
            </label>
            <input
              id={`${panelId}-max`}
              type="number"
              min="0"
              step="1"
              inputMode="decimal"
              placeholder={t("service.filters.maxPlaceholder")}
              value={maxValue}
              onChange={(event) => onUpdate(maxKey, event.target.value)}
              className="min-h-11 w-full rounded-lg border border-ink-200 bg-white px-3 text-sm text-ink-950 outline-none transition-colors placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700 "
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              triggerRef.current?.focus();
            }}
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-solid px-3 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            {t("service.filters.done")}
          </button>
        </div>
      )}
    </div>
  );
}

export default RangeFilter;
