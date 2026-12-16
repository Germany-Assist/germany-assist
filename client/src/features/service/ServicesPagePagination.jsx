import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useT } from "../../i18n/index.jsx";

const getPageItems = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages = new Set([1, totalPages, currentPage]);
  if (currentPage <= 3) {
    [2, 3, 4].forEach((page) => pages.add(page));
  }
  if (currentPage >= totalPages - 2) {
    [totalPages - 3, totalPages - 2, totalPages - 1].forEach((page) =>
      pages.add(page),
    );
  }
  if (currentPage > 3) {
    pages.add(currentPage - 1);
    pages.add(currentPage + 1);
  }
  const sorted = [...pages]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);
  const items = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) {
      items.push(`ellipsis-${page}`);
    }
    items.push(page);
  });
  return items;
};

const ServicesPagePagination = ({ page, setPage, totalPages = 1 }) => {
  const t = useT();
  const safeTotalPages = Math.max(1, Number(totalPages) || 1);
  const currentPage = Math.min(Math.max(1, page), safeTotalPages);
  const pageItems = getPageItems(currentPage, safeTotalPages);

  const navButtonClass =
    "inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-300 bg-white px-4 text-sm text-ink-600 transition-colors hover:border-brand-600 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-ink-300 disabled:hover:text-ink-600";
  const pageButtonClass =
    "inline-flex h-11 min-w-11 items-center justify-center rounded-full border px-3 font-sans text-[12px] tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

  return (
    <nav
      aria-label={t("service.pagination.aria")}
      className="mt-12 flex flex-wrap items-center justify-center gap-2 border-t border-paper-line pt-8 sm:mt-14"
    >
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => setPage((current) => Math.max(1, current - 1))}
        aria-label={t("service.pagination.previousAria")}
        className={navButtonClass}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        {t("service.pagination.previous")}
      </button>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {pageItems.map((item) =>
          typeof item === "number" ? (
            <button
              key={item}
              type="button"
              onClick={() => setPage(item)}
              aria-label={t(
                "service.pagination.page",
                "Page {current} of {total}",
                { current: item, total: safeTotalPages },
              )}
              aria-current={item === currentPage ? "page" : undefined}
              className={`${pageButtonClass} ${
                item === currentPage
                  ? "border-solid bg-solid text-white"
                  : "border-ink-300 bg-white text-ink-600 hover:border-brand-600 hover:text-ink-900"
              }`}
            >
              {item}
            </button>
          ) : (
            <span
              key={item}
              className="inline-flex h-11 min-w-8 items-center justify-center text-ink-400"
              aria-hidden="true"
            >
              …
            </span>
          ),
        )}
      </div>

      <button
        type="button"
        disabled={currentPage >= safeTotalPages}
        onClick={() =>
          setPage((current) => Math.min(safeTotalPages, current + 1))
        }
        aria-label={t("service.pagination.nextAria")}
        className={navButtonClass}
      >
        {t("service.pagination.next")}
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
};

export default ServicesPagePagination;
