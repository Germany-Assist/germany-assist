import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { RefreshCw, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import ServicesPageHUD from "../features/service/ServicesPageHUD";
import ServiceGrid from "../features/service/ServiceGrid";
import ServiceCardSkeleton from "../features/service/ServiceCardSkeleton";
import ServicesPagePagination from "../features/service/ServicesPagePagination";
import {
  ALLOWED_SORTS,
  DEFAULT_FILTERS,
  PAGE_LIMIT,
  SORT_OPTIONS,
  isDefaultSort,
} from "../features/service/serviceCatalogUtils";
import { localizeCategoryLabel } from "../features/service/serviceCategories";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import { useMeta } from "../contexts/MetadataContext";
import { fetchServicesApi } from "../api/publicApis";
import { useT } from "../i18n";

const readFiltersFromParams = (params) => {
  const sort = params.get("sort");
  const order = params.get("order");
  const resolvedSort = ALLOWED_SORTS.has(sort)
    ? sort
    : DEFAULT_FILTERS.sort;
  const defaultOrder = resolvedSort === "title" ? "asc" : DEFAULT_FILTERS.order;
  return {
    category: params.get("category") || "",
    minRating: params.get("minRating") || "",
    maxRating: params.get("maxRating") || "",
    sort: resolvedSort,
    order:
      order === "asc" || order === "desc" ? order : defaultOrder,
  };
};

const ServicesPage = () => {
  const t = useT();
  const { meta } = useMeta();
  const [searchParams, setSearchParams] = useSearchParams();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState(() => searchParams.get("q") || "");
  const [page, setPage] = useState(() =>
    Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1),
  );
  const [filters, setFilters] = useState(() =>
    readFiltersFromParams(searchParams),
  );
  const [resultMeta, setResultMeta] = useState({
    total: 0,
    totalPages: 1,
    limit: PAGE_LIMIT,
  });
  const [reloadKey, setReloadKey] = useState(0);

  const requestIdRef = useRef(0);
  const hasLoadedRef = useRef(false);
  const lastUrlRef = useRef(searchParams.toString());
  const skipUrlWriteRef = useRef(false);
  const historyModeRef = useRef("replace");
  const resultsTopRef = useRef(null);
  const resultsStatusRef = useRef(null);
  const previousPageRef = useRef(page);

  // Accept deep links and external navigations while the page is mounted.
  useEffect(() => {
    const current = searchParams.toString();
    if (current === lastUrlRef.current) return;
    lastUrlRef.current = current;
    skipUrlWriteRef.current = true;
    setFilters(readFiltersFromParams(searchParams));
    setSearch(searchParams.get("q") || "");
    setPage(
      Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1),
    );
  }, [searchParams]);

  // Write the current view back to the URL so filters and pages are shareable.
  useEffect(() => {
    // A change came from the URL itself; let the state update settle first.
    if (skipUrlWriteRef.current) {
      skipUrlWriteRef.current = false;
      return;
    }

    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (filters.category) params.set("category", filters.category);
    if (filters.minRating !== "") params.set("minRating", filters.minRating);
    if (filters.maxRating !== "") params.set("maxRating", filters.maxRating);
    if (!isDefaultSort(filters.sort, filters.order)) {
      params.set("sort", filters.sort);
      params.set("order", filters.order);
    }
    if (page > 1) params.set("page", String(page));

    const next = params.toString();
    if (next === searchParams.toString()) {
      lastUrlRef.current = next;
      historyModeRef.current = "replace";
      return;
    }
    const replace = historyModeRef.current !== "push";
    historyModeRef.current = "replace";
    lastUrlRef.current = next;
    setSearchParams(params, { replace });
  }, [search, filters, page, searchParams, setSearchParams]);

  // Single fetch effect for search, filters, pagination, and retries.
  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setError("");
    if (hasLoadedRef.current) {
      setIsSearching(true);
    } else {
      setLoading(true);
    }

    const timer = window.setTimeout(async () => {
      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_LIMIT),
        });
        if (search.trim()) query.set("title", search.trim());
        if (filters.category) query.set("category", filters.category);
        if (filters.minRating !== "") query.set("minRating", filters.minRating);
        if (filters.maxRating !== "") query.set("maxRating", filters.maxRating);
        query.set("orderBy", filters.sort || DEFAULT_FILTERS.sort);
        query.set("order", filters.order || DEFAULT_FILTERS.order);

        const payload = await fetchServicesApi(query);
        if (requestId !== requestIdRef.current) return;

        const list = Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload)
            ? payload
            : [];
        const total = Number(payload?.total) || list.length;
        const totalPages = Math.max(1, Number(payload?.totalPages) || 1);

        if (totalPages < page) {
          setPage(totalPages);
          return;
        }

        setServices(list);
        setResultMeta({
          total,
          totalPages,
          limit: Number(payload?.limit) || PAGE_LIMIT,
        });
        hasLoadedRef.current = true;
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        console.error(err);
        setServices([]);
        setResultMeta({ total: 0, totalPages: 1, limit: PAGE_LIMIT });
        setError(
          t(
            "public.services.loadError",
            "We couldn't load services right now. Please check your connection and try again.",
          ),
        );
        hasLoadedRef.current = true;
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setIsSearching(false);
        }
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [page, search, filters, reloadKey, t]);

  // Taking a page jump returns the visitor to the top of the results and
  // moves focus there so keyboard and screen-reader users land on new cards.
  useEffect(() => {
    if (previousPageRef.current === page) return undefined;
    previousPageRef.current = page;
    const frame = window.requestAnimationFrame(() => {
      const reduceMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      resultsTopRef.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
      resultsStatusRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [page]);

  const handleUpdate = useCallback((key, value) => {
    historyModeRef.current = "push";
    setFilters((current) => {
      const next = { ...current, [key]: value };
      if (key === "minRating" && value === "") next.maxRating = "";
      return next;
    });
    setPage(1);
  }, []);

  const handleApply = useCallback((updates) => {
    historyModeRef.current = "push";
    setFilters((current) => {
      const next = { ...current, ...updates };
      if (next.minRating === "") next.maxRating = "";
      return next;
    });
    setPage(1);
  }, []);

  const handleSearchChange = useCallback((value) => {
    historyModeRef.current = "replace";
    setSearch(value);
    setPage(1);
  }, []);

  const handlePageChange = useCallback((updater) => {
    historyModeRef.current = "push";
    setPage((current) =>
      typeof updater === "function" ? updater(current) : updater,
    );
  }, []);

  const clearFilters = useCallback(() => {
    historyModeRef.current = "push";
    setSearch("");
    setFilters({ ...DEFAULT_FILTERS });
    setPage(1);
  }, []);

  const categoryLabel = useMemo(() => {
    if (!filters.category) return "";
    const match = (meta?.categories || []).find(
      (category) => category.title === filters.category,
    );
    return localizeCategoryLabel(
      t,
      match || { title: filters.category, label: filters.category },
    );
  }, [filters.category, meta?.categories, t]);

  const sortLabel = useMemo(() => {
    const match = SORT_OPTIONS.find(
      (option) =>
        option.sort === filters.sort && option.order === filters.order,
    );
    return match ? t(match.labelKey) : t("service.filters.sort");
  }, [filters.sort, filters.order, t]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (search.trim()) {
      chips.push({
        key: "search",
        label: t("public.services.searchChip", "Search: “{query}”", {
          query: search.trim(),
        }),
        onRemove: () => {
          historyModeRef.current = "push";
          setSearch("");
          setPage(1);
        },
      });
    }
    if (filters.category) {
      chips.push({
        key: "category",
        label: t("public.services.categoryChip", "Category: {category}", {
          category: categoryLabel,
        }),
        onRemove: () => handleUpdate("category", ""),
      });
    }
    if (filters.minRating !== "") {
      chips.push({
        key: "rating",
        label: t("public.services.ratingChip", "Rating: {rating} stars & up", {
          rating: filters.minRating,
        }),
        onRemove: () => {
          historyModeRef.current = "push";
          setFilters((current) => ({
            ...current,
            minRating: "",
            maxRating: "",
          }));
          setPage(1);
        },
      });
    }
    if (!isDefaultSort(filters.sort, filters.order)) {
      chips.push({
        key: "sort",
        label: t("public.services.sortChip", "Sort: {sort}", {
          sort: sortLabel,
        }),
        onRemove: () => {
          historyModeRef.current = "push";
          setFilters((current) => ({
            ...current,
            sort: DEFAULT_FILTERS.sort,
            order: DEFAULT_FILTERS.order,
          }));
          setPage(1);
        },
      });
    }
    return chips;
  }, [
    search,
    filters.category,
    filters.minRating,
    filters.sort,
    filters.order,
    categoryLabel,
    sortLabel,
    handleUpdate,
    t,
  ]);

  const hasFilterCriteria = activeChips.some((chip) => chip.key !== "sort");
  const hasRefinements = activeChips.length > 0;
  const showSkeleton = loading || (isSearching && services.length === 0);
  const showError = !showSkeleton && Boolean(error);
  const showEmpty = !showSkeleton && !error && services.length === 0;
  const resultLimit = resultMeta.limit || PAGE_LIMIT;
  const rangeFrom =
    resultMeta.total === 0 ? 0 : (page - 1) * resultLimit + 1;
  const rangeTo = Math.min(page * resultLimit, resultMeta.total);
  const rangeLabel =
    rangeFrom === rangeTo ? String(rangeFrom) : `${rangeFrom}–${rangeTo}`;
  const resultLabel = showSkeleton
    ? t("public.services.loading", "Loading services…")
    : error
      ? t("public.services.unavailable", "Services are unavailable")
      : hasFilterCriteria
        ? t(
            resultMeta.total === 1
              ? "public.services.resultMatchOne"
              : "public.services.resultMatchMany",
            resultMeta.total === 1
              ? "Showing {from} of {count} matching service"
              : "Showing {from} of {count} matching services",
            { from: rangeLabel, count: resultMeta.total },
          )
        : t(
            resultMeta.total === 1
              ? "public.services.resultAvailableOne"
              : "public.services.resultAvailableMany",
            resultMeta.total === 1
              ? "Showing {from} of {count} service available"
              : "Showing {from} of {count} services available",
            { from: rangeLabel, count: resultMeta.total },
          );

  return (
    <div className="min-h-screen bg-paper text-left">
      <NavigationBar />

      <main
        id="main-content"
        className="mx-auto max-w-[1240px] scroll-mt-16 px-4 pb-20 pt-8 sm:px-6 sm:pt-14 lg:scroll-mt-20"
      >
        <header className="border-b border-paper-line pb-6 sm:pb-10">
          <p className="eyebrow">
            {t("public.services.eyebrow", "Service catalogue")}
          </p>
          <h1 className="display-lg mt-3 max-w-[18ch] sm:mt-5">
            {t("public.services.title", "Find a service for your move")}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-500 sm:mt-5 sm:text-[15px]">
            {t(
              "public.services.subtitle",
              "Search reviewed services by category or rating, then see the full offer and price.",
            )}
          </p>
        </header>

        <div className="mt-4 sm:mt-8">
          <ServicesPageHUD
            search={search}
            setSearch={handleSearchChange}
            filters={filters}
            onUpdate={handleUpdate}
            onApply={handleApply}
            isSearching={isSearching}
            categories={meta?.categories}
          />

          <div
            ref={resultsTopRef}
            className="mt-4 scroll-mt-24 sm:mt-6"
            aria-busy={loading || isSearching}
          >
            <h2 className="sr-only">{t("nav.services", "Services")}</h2>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p
                ref={resultsStatusRef}
                tabIndex={-1}
                role="status"
                aria-live="polite"
                className="inline-flex scroll-mt-24 items-center rounded-full border border-blue-200 bg-accent-soft px-3 py-1 font-sans text-xs font-medium tracking-[0.01em] text-accent focus:outline-none dark:bg-blue-50 dark:text-blue-700"
              >
                {resultLabel}
              </p>
              {hasRefinements && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-ink-300 bg-white px-4 text-sm text-ink-700 transition-colors hover:border-brand-600 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  {t("public.services.clear", "Clear filters")}
                </button>
              )}
            </div>

            {activeChips.length > 0 && (
              <ul
                className="mt-3 flex flex-wrap gap-2"
                aria-label={t("public.services.activeFilters", "Active filters")}
              >
                {activeChips.map((chip) => (
                  <li key={chip.key}>
                    <button
                      type="button"
                      onClick={chip.onRemove}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-300 bg-white px-3 text-sm text-ink-700 transition-colors hover:border-brand-600 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                    >
                      <span>{chip.label}</span>
                      <X className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only">
                        {t("public.services.removeFilter", "Remove filter")}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5 sm:mt-8">
              {showSkeleton ? (
                <div
                  className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
                  aria-hidden="true"
                >
                  {Array.from({ length: PAGE_LIMIT }).map((_, index) => (
                    <ServiceCardSkeleton key={index} />
                  ))}
                </div>
              ) : showError ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-200 bg-red-50 p-8 text-left"
                >
                  <h2 className="text-lg font-medium text-red-800">
                    {t(
                      "public.services.loadErrorTitle",
                      "We couldn't load the catalogue",
                    )}
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-700">
                    {error}
                  </p>
                  <button
                    type="button"
                    onClick={() => setReloadKey((key) => key + 1)}
                    className="btn-secondary mt-5 text-red-800 hover:border-brand-600 hover:bg-red-50"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    {t("common.retry")}
                  </button>
                </div>
              ) : showEmpty ? (
                <div className="rounded-2xl border border-paper-line bg-paper-subtle p-10 text-center">
                  <h2 className="text-lg font-medium text-ink-900">
                    {hasFilterCriteria
                      ? t(
                          "public.services.emptyFilteredTitle",
                          "No services match these filters",
                        )
                      : t(
                          "public.services.emptyTitle",
                          "No services are published yet",
                        )}
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
                    {hasFilterCriteria
                      ? t(
                          "public.services.emptyFilteredBody",
                          "Try a different search term or remove one of the active filters to see more of the catalogue.",
                        )
                      : t(
                          "public.services.emptyBody",
                          "Approved services will appear here as soon as providers publish them.",
                        )}
                  </p>
                  {hasRefinements && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="btn-primary mt-6"
                    >
                      {t("public.services.clear", "Clear filters")}
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <ServiceGrid services={services} isSearching={isSearching} />
                  {resultMeta.totalPages > 1 && (
                    <ServicesPagePagination
                      page={page}
                      setPage={handlePageChange}
                      totalPages={resultMeta.totalPages}
                    />
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      <FooterSection />
    </div>
  );
};

export default ServicesPage;
