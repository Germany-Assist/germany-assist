import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useT } from "../../i18n/index.jsx";

const ServicesPagePagination = ({ page, setPage, totalPages = 1 }) => {
  const t = useT();
  const safeTotalPages = Math.max(1, Number(totalPages) || 1);
  const currentPage = Math.min(Math.max(1, page), safeTotalPages);

  const navButtonClass =
    "inline-flex min-h-11 items-center gap-2 rounded-full border border-paper-line bg-white px-4 text-sm text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-paper-line disabled:hover:text-ink-600";

  return (
    <nav
      aria-label={t("service.pagination.aria")}
      className="mt-14 flex flex-wrap items-center justify-center gap-2 border-t border-paper-line pt-8"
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
        className="inline-flex min-h-11 min-w-[7rem] items-center justify-center rounded-full bg-ink-900 px-4 font-mono text-[11px] uppercase tracking-[0.08em] text-white"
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
