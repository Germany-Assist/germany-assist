import React, { useId } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useT } from "../../i18n/index.jsx";
import useFilterMenu from "./useFilterMenu";
import { SORT_OPTIONS, isDefaultSort } from "./serviceCatalogUtils";

// The catalogue API can order by Service columns only; prices live on
// variants and timelines, so price ordering is intentionally not offered.
function SortFilter({ currentSort, currentOrder, onUpdate }) {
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

  const options = SORT_OPTIONS.map((option) => ({
    ...option,
    label: t(option.labelKey),
  }));

  const activeOption = options.find(
    (option) => option.sort === currentSort && option.order === currentOrder,
  );
  const isActiveSort = !isDefaultSort(currentSort, currentOrder);

  const choose = (option) => {
    onUpdate("sort", option.sort);
    onUpdate("order", option.order);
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
          activeOption
            ? t("service.filters.sortAriaWithValue", "Sort services: {value}", {
                value: activeOption.label,
              })
            : t("service.filters.sortAria")
        }
        className={`inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-full border px-4 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:w-auto sm:max-w-[14rem] sm:justify-start ${
          isOpen || isActiveSort
            ? "border-solid bg-solid text-white"
            : "border-paper-line bg-white text-ink-600 hover:border-ink-300 hover:text-ink-900"
        }`}
      >
        <span className="truncate">
          {activeOption?.label || t("service.filters.sort")}
        </span>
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
          aria-label={t("service.filters.sortAria")}
          onKeyDown={handleMenuKeyDown}
          className="absolute left-0 top-full z-50 mt-2 min-w-[220px] max-w-[calc(100vw-2rem)] rounded-xl border border-paper-line bg-white p-1.5 shadow-lift sm:left-auto sm:right-0"
        >
          {options.map((option) => {
            const isActive =
              option.sort === currentSort && option.order === currentOrder;
            return (
              <button
                key={`${option.sort}-${option.order}`}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                onClick={() => choose(option)}
                className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                  isActive
                    ? "bg-ink-100 font-medium text-ink-900"
                    : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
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
