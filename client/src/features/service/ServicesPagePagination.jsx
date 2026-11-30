import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useT } from "../../i18n/index.jsx";

const ServicesPagePagination = ({ page, setPage, totalPages = 1 }) => {
  const t = useT();
  const safeTotalPages = Math.max(1, Number(totalPages) || 1);
  const currentPage = Math.min(Math.max(1, page), safeTotalPages);

  const navButtonClass =
    "inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:disabled:hover:bg-slate-900";

  return (
    <nav
      aria-label={t("service.pagination.aria")}
      className="mt-12 flex flex-wrap items-center justify-center gap-3 pb-4"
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

      <span
        className="inline-flex min-h-11 min-w-[7rem] items-center justify-center rounded-xl bg-sky-700 px-3 text-sm font-semibold text-white"
        aria-current="page"
        aria-label={t("service.pagination.page", "Page {current} of {total}", {
          current: currentPage,
          total: safeTotalPages,
        })}
      >
        {t("service.pagination.page", "Page {current} of {total}", {
          current: currentPage,
          total: safeTotalPages,
        })}
      </span>

      <button
        type="button"
        disabled={currentPage >= safeTotalPages}
        onClick={() => setPage((current) => Math.min(safeTotalPages, current + 1))}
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
