import React from "react";
import { Search } from "lucide-react";
import FilterTrigger from "./FilterTrigger";
import SortFilter from "./SortFilter";
import { useT } from "../../i18n/index.jsx";

const ServicesPageHUD = ({
  search,
  setSearch,
  filters,
  onUpdate,
  isSearching,
  categories,
}) => {
  const t = useT();
  const ratingOptions = [
    { title: "4", label: t("service.filters.rating4") },
    { title: "4.5", label: t("service.filters.rating45") },
    { title: "3", label: t("service.filters.rating3") },
  ];
  return (
    <section
      aria-label={t("service.hud.regionAria")}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <label htmlFor="service-search" className="sr-only">
            {t("service.hud.searchLabel")}
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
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
            className="min-h-12 w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-10 text-base text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-sky-700 focus:ring-1 focus:ring-sky-700 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
          />
          {isSearching && (
            <span
              className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-sky-700 border-t-transparent dark:border-sky-400 dark:border-t-transparent"
              aria-hidden="true"
            />
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <FilterTrigger
            label={t("service.filters.category")}
            options={Array.isArray(categories) ? categories : []}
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
      </div>
    </section>
  );
};

export default ServicesPageHUD;
