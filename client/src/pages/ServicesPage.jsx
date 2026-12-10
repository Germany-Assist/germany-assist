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
import ServicesPagePagination from "../features/service/ServicesPagePagination";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import { useMeta } from "../contexts/MetadataContext";
import { fetchServicesApi } from "../api/publicApis";
import { useT } from "../i18n";

const PAGE_LIMIT = 9;

const DEFAULT_FILTERS = {
  category: "",
  minRating: "",
  maxRating: "",
  sort: "createdAt",
  order: "desc",
};

const ALLOWED_SORTS = new Set(["createdAt", "rating", "views", "title"]);

const readFiltersFromParams = (params) => {
  const sort = params.get("sort");
  const order = params.get("order");
  return {
    category: params.get("category") || "",
    minRating: params.get("minRating") || "",
    maxRating: params.get("maxRating") || "",
    sort: ALLOWED_SORTS.has(sort) ? sort : DEFAULT_FILTERS.sort,
    order: order === "asc" || order === "desc" ? order : DEFAULT_FILTERS.order,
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
    if (
      filters.sort !== DEFAULT_FILTERS.sort ||
      filters.order !== DEFAULT_FILTERS.order
    ) {
      params.set("sort", filters.sort);
      params.set("order", filters.order);
    }
    if (page > 1) params.set("page", String(page));

    const next = params.toString();
    if (next === searchParams.toString()) {
      lastUrlRef.current = next;
      return;
    }
    lastUrlRef.current = next;
    setSearchParams(params, { replace: true });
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

  const handleUpdate = useCallback((key, value) => {
    setFilters((current) => {
      const next = { ...current, [key]: value };
      if (key === "minRating" && value === "") next.maxRating = "";
      return next;
    });
    setPage(1);
  }, []);

  const handleSearchChange = useCallback((value) => {
    setSearch(value);
    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setSearch("");
    setFilters({ ...DEFAULT_FILTERS });
    setPage(1);
  }, []);

  const categoryLabel = useMemo(() => {
    if (!filters.category) return "";
    const match = (meta?.categories || []).find(
      (category) => category.title === filters.category,
    );
    return match?.label || filters.category;
  }, [filters.category, meta?.categories]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (search.trim()) {
      chips.push({
        key: "search",
        label: t("public.services.searchChip", "Search: “{query}”", {
          query: search.trim(),
        }),
        onRemove: () => {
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
          setFilters((current) => ({
            ...current,
            minRating: "",
            maxRating: "",
          }));
          setPage(1);
        },
      });
    }
    return chips;
  }, [search, filters, categoryLabel, handleUpdate, t]);

  const hasActiveFilters = activeChips.length > 0;
  const showSkeleton = loading || (isSearching && services.length === 0);
  const showError = !showSkeleton && Boolean(error);
  const showEmpty = !showSkeleton && !error && services.length === 0;
  const resultLabel = showSkeleton
    ? t("public.services.loading", "Loading services…")
    : error
      ? t("public.services.unavailable", "Services are unavailable")
      : hasActiveFilters
        ? t(
            resultMeta.total === 1
              ? "public.services.resultMatchOne"
              : "public.services.resultMatchMany",
            resultMeta.total === 1
              ? "{count} service matches your filters"
              : "{count} services match your filters",
            { count: resultMeta.total },
          )
        : t(
            resultMeta.total === 1
              ? "public.services.resultAvailableOne"
              : "public.services.resultAvailableMany",
            resultMeta.total === 1
              ? "{count} service available"
              : "{count} services available",
            { count: resultMeta.total },
          );

  return (
    <div className="min-h-screen bg-paper text-left">
      <NavigationBar />

      <main
        id="main-content"
        className="mx-auto max-w-[1240px] scroll-mt-16 px-4 pb-20 pt-12 sm:px-6 sm:pt-16 lg:scroll-mt-20"
      >
        <header className="border-b border-paper-line pb-10">
          <p className="eyebrow">
            {t("public.services.eyebrow", "Service catalogue")}
            <span className="text-ink-300" aria-hidden="true">
              /
            </span>
            <span className="text-ink-500">
              {t("public.services.eyebrowMeta", "01 — Browse")}
            </span>
          </p>
          <h1 className="display-lg mt-5 max-w-[18ch]">
            {t("public.services.title", "Find a service for your move")}
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-500">
            {t(
              "public.services.subtitle",
              "Search approved services from verified providers. Filter by category or rating, then open a service to see the full offer and its prices in euros.",
            )}
          </p>
        </header>

        <div className="mt-8">
          <ServicesPageHUD
            search={search}
            setSearch={handleSearchChange}
            filters={filters}
            onUpdate={handleUpdate}
            isSearching={isSearching}
            categories={meta?.categories}
          />

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p role="status" aria-live="polite" className="meta">
              {resultLabel}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex min-h-10 items-center justify-center rounded-full border border-paper-line bg-white px-4 text-sm text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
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
                    className="inline-flex min-h-10 items-center gap-2 rounded-full border border-paper-line bg-white px-3 text-sm text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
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

          <div className="mt-8">
            {showSkeleton ? (
              <>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-[340px] w-full animate-pulse overflow-hidden rounded-2xl border border-paper-line bg-white"
                    >
                      <div className="h-36 w-full border-b border-paper-line bg-ink-50" />
                      <div className="space-y-3 p-4">
                        <div className="h-4 w-3/4 rounded bg-ink-100" />
                        <div className="h-3 w-full rounded bg-ink-100" />
                        <div className="h-3 w-5/6 rounded bg-ink-100" />
                        <div className="mt-6 h-8 w-1/2 rounded bg-ink-100" />
                      </div>
                    </div>
                  ))}
                </div>
              </>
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
                  className="btn-secondary mt-5 border-red-200 text-red-800 hover:border-red-300 hover:bg-red-100"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  {t("common.retry")}
                </button>
              </div>
            ) : showEmpty ? (
              <div className="rounded-2xl border border-paper-line bg-paper-subtle p-10 text-center">
                <h2 className="text-lg font-medium text-ink-900">
                  {hasActiveFilters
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
                  {hasActiveFilters
                    ? t(
                        "public.services.emptyFilteredBody",
                        "Try a different search term or remove one of the active filters to see more of the catalogue.",
                      )
                    : t(
                        "public.services.emptyBody",
                        "Approved services will appear here as soon as providers publish them.",
                      )}
                </p>
                {hasActiveFilters && (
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
                    setPage={setPage}
                    totalPages={resultMeta.totalPages}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </main>

      <FooterSection />
    </div>
  );
};

export default ServicesPage;
