import React, { useId } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useT } from "../../i18n/index.jsx";
import useFilterMenu from "./useFilterMenu";

function FilterTrigger({
  label,
  options = [],
  onSelect,
  activeValue,
  align = "left",
}) {
  const t = useT();
  const {
    isOpen,
    setIsOpen,
    menuRef,
    triggerRef,
    panelRef,
    handleMenuKeyDown,
    handleTriggerKeyDown,
    closeAndFocusTrigger,
  } = useFilterMenu();
  const panelId = useId();

  const activeLabel = options.find((opt) => opt.title === activeValue)?.label;

  const choose = (value) => {
    onSelect(value);
    closeAndFocusTrigger();
  };

  return (
    <div className="relative w-full sm:w-auto" ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        onKeyDown={handleTriggerKeyDown}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={panelId}
        aria-label={
          activeLabel
            ? t("service.filters.ariaWithValue", "{label} filter: {value}", {
                label,
                value: activeLabel,
              })
            : t("service.filters.aria", "{label} filter", { label })
        }
        className={`inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-full border px-4 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:w-auto sm:justify-start ${
          isOpen || activeValue
            ? "border-solid bg-solid text-white"
            : "border-paper-line bg-white text-ink-600 hover:border-ink-300 hover:text-ink-900"
        }`}
      >
        <span className="max-w-[10rem] truncate">{activeLabel || label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          ref={panelRef}
          id={panelId}
          role="menu"
          aria-label={label}
          onKeyDown={handleMenuKeyDown}
          className={`absolute top-full z-50 mt-2 min-w-[220px] max-w-[calc(100vw-2rem)] rounded-xl border border-paper-line bg-white p-1.5 shadow-lift ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="max-h-64 overflow-y-auto pr-1 custom-scrollbar">
            <button
              type="button"
              role="menuitem"
              onClick={() => choose("")}
              className="flex min-h-11 w-full items-center rounded-lg px-3 text-left font-mono text-[11px] uppercase tracking-[0.1em] text-ink-500 transition-colors hover:bg-ink-50 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              {t("service.filters.reset", "Reset {label}", { label })}
            </button>

            <div className="my-1 h-px bg-paper-line" />

            {options.map((opt) => {
              const isActive = activeValue === opt.title;
              return (
                <button
                  key={opt.title}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  onClick={() => choose(opt.title)}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                    isActive
                      ? "bg-ink-100 font-medium text-ink-900"
                      : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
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
