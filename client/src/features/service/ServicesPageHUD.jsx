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
      className="rounded-2xl border border-paper-line bg-white p-3.5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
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
              className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-ink-900 border-t-transparent"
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
