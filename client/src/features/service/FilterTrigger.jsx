import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useT } from "../../i18n/index.jsx";

function FilterTrigger({
  label,
  options = [],
  onSelect,
  activeValue,
  align = "left",
}) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const panelId = useId();

  const activeLabel = options.find((opt) => opt.title === activeValue)?.label;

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
          activeLabel
            ? t("service.filters.ariaWithValue", "{label} filter: {value}", {
                label,
                value: activeLabel,
              })
            : t("service.filters.aria", "{label} filter", { label })
        }
        className={`inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 sm:w-auto sm:justify-start ${
          isOpen || activeValue
            ? "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-300"
            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        }`}
      >
        <span className="max-w-[10rem] truncate">{activeLabel || label}</span>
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
          className={`absolute top-full z-50 mt-2 min-w-[220px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900 ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="max-h-64 overflow-y-auto pr-1 custom-scrollbar">
            <button
              type="button"
              onClick={() => {
                onSelect("");
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
              className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-xs font-bold uppercase tracking-widest text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {t("service.filters.reset", "Reset {label}", { label })}
            </button>

            <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />

            {options.map((opt) => {
              const isActive = activeValue === opt.title;
              return (
                <button
                  key={opt.title}
                  type="button"
                  onClick={() => {
                    onSelect(opt.title);
                    setIsOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
                    isActive
                      ? "bg-sky-100 font-semibold text-sky-900 dark:bg-sky-500/20 dark:text-sky-200"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isActive && (
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default FilterTrigger;
