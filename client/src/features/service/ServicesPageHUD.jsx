import React, { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import FilterTrigger from "./FilterTrigger";
import SortFilter from "./SortFilter";
import MobileFiltersSheet from "./MobileFiltersSheet";
import { localizeCategoryLabel } from "./serviceCategories";
import { useT } from "../../i18n/index.jsx";

const ServicesPageHUD = ({
  search,
  setSearch,
  filters,
  onUpdate,
  onApply,
  isSearching,
  categories,
}) => {
  const t = useT();
  const [sheetOpen, setSheetOpen] = useState(false);

  const ratingOptions = [
    { title: "4.5", label: t("service.filters.rating45") },
    { title: "4", label: t("service.filters.rating4") },
    { title: "3", label: t("service.filters.rating3") },
  ];

  const localizedCategories = useMemo(
    () =>
      (Array.isArray(categories) ? categories : []).map((category) => ({
        ...category,
        label: localizeCategoryLabel(t, category),
      })),
    [categories, t],
  );

  const activeFilterCount =
    (filters.category ? 1 : 0) + (filters.minRating !== "" ? 1 : 0);

  return (
    <>
      <section
        aria-label={t("service.hud.regionAria")}
        className="rounded-2xl border border-paper-line bg-white p-3 sm:p-3.5"
      >
        <div className="flex flex-col gap-2.5 sm:gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <label htmlFor="service-search" className="sr-only">
              {t("service.hud.searchLabel")}
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500"
              aria-hidden="true"
            />
            <input
              id="service-search"
              type="search"
              autoComplete="off"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("service.hud.searchPlaceholder")}
              aria-label={t("service.hud.searchAria")}
              className="field pl-10 pr-10"
            />
            {isSearching && (
              <span
                className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-ink-900 border-t-transparent motion-reduce:animate-none"
                aria-hidden="true"
              />
            )}
          </div>

          <div className="hidden gap-2 sm:flex sm:flex-row sm:flex-wrap sm:items-center">
            <FilterTrigger
              label={t("service.filters.category")}
              options={localizedCategories}
              activeValue={filters.category}
              onSelect={(value) => onUpdate("category", value)}
            />
            <FilterTrigger
              label={t("service.filters.rating")}
              align="right"
              options={ratingOptions}
              activeValue={filters.minRating}
              onSelect={(value) => onUpdate("minRating", value)}
            />
            <SortFilter
              currentSort={filters.sort}
              currentOrder={filters.order}
              onUpdate={onUpdate}
            />
          </div>

          <div className="flex gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={sheetOpen}
              aria-label={
                activeFilterCount > 0
                  ? t("service.filters.openWithCount", "Filters, {count} active", {
                      count: activeFilterCount,
                    })
                  : t("service.filters.open", "Filters")
              }
              className="inline-flex min-h-11 flex-1 items-center justify-between gap-2 rounded-full border border-ink-300 bg-white px-4 text-sm text-ink-600 transition-colors hover:border-brand-600 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal
                  className="h-4 w-4"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                {t("service.filters.open", "Filters")}
              </span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-solid px-1.5 font-sans text-xs font-semibold tabular-nums text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
            <div className="flex-1">
              <SortFilter
                currentSort={filters.sort}
                currentOrder={filters.order}
                onUpdate={onUpdate}
              />
            </div>
          </div>
        </div>
      </section>

      <MobileFiltersSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        categories={categories}
        filters={filters}
        onApply={onApply}
      />
    </>
  );
};

export default ServicesPageHUD;
