import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useT } from "../../i18n/index.jsx";

// The catalogue API can order by Service columns only; prices live on
// variants and timelines, so price ordering is intentionally not offered.
const SORT_OPTIONS = [
  { labelKey: "service.sort.newest", sort: "createdAt", order: "desc" },
  { labelKey: "service.sort.topRated", sort: "rating", order: "desc" },
  { labelKey: "service.sort.mostViewed", sort: "views", order: "desc" },
  { labelKey: "service.sort.titleAZ", sort: "title", order: "asc" },
];

function SortFilter({ currentSort, currentOrder, onUpdate }) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const panelId = useId();

  const options = SORT_OPTIONS.map((option) => ({
    ...option,
    label: t(option.labelKey),
  }));

  const activeOption = options.find(
    (option) => option.sort === currentSort && option.order === currentOrder,
  );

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
          activeOption
            ? t(
                "service.filters.sortAriaWithValue",
                "Sort services: {value}",
                { value: activeOption.label },
              )
            : t("service.filters.sortAria")
        }
        className={`inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 sm:w-auto sm:max-w-[14rem] sm:justify-start ${
          isOpen
            ? "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-300"
            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        }`}
      >
        <span className="truncate">
          {activeOption?.label || t("service.filters.sort")}
        </span>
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
          className="absolute left-0 top-full z-50 mt-2 min-w-[220px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-2 shadow-xl sm:left-auto sm:right-0 dark:border-slate-700 dark:bg-slate-900"
        >
          {options.map((option) => {
            const isActive =
              option.sort === currentSort && option.order === currentOrder;
            return (
              <button
                key={`${option.sort}-${option.order}`}
                type="button"
                onClick={() => {
                  onUpdate("sort", option.sort);
                  onUpdate("order", option.order);
                  setIsOpen(false);
                  triggerRef.current?.focus();
                }}
                className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
                  isActive
                    ? "bg-sky-100 font-semibold text-sky-900 dark:bg-sky-500/20 dark:text-sky-200"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                <span>{option.label}</span>
                {isActive && (
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default SortFilter;
