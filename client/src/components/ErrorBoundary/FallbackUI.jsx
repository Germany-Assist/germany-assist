import React from "react";
import { RotateCcw, AlertOctagon, X, Home } from "lucide-react";
import { useT } from "../../i18n";

function FallbackUI({ error, onRetry }) {
  const t = useT();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop with heavy blur to isolate the error */}
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" aria-hidden="true" />

      {/* Modal Container */}
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="error-boundary-title"
        aria-describedby="error-boundary-description"
        className="relative z-10 w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 shadow-2xl p-6 animate-in zoom-in-95 duration-200 border border-slate-100 dark:border-zinc-800"
      >
        {/* Decorative Close (Optional based on your logic) */}
        <button
          type="button"
          onClick={onRetry}
          aria-label={t("public.error.close", "Close error message")}
          className="absolute top-2 right-2 w-11 h-11 flex items-center justify-center rounded-full text-slate-400 hover:text-rose-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className="flex flex-col items-center justify-center text-center py-6">
          {/* Error Icon Circle */}
          <div
            className="w-20 h-20 bg-rose-500/10 text-rose-500 rounded-full flex items-center justify-center mb-6"
            aria-hidden="true"
          >
            <AlertOctagon size={44} />
          </div>

          <h2
            id="error-boundary-title"
            className="text-2xl font-black text-slate-900 dark:text-white mb-3"
          >
            {t("public.error.title", "Something went wrong")}
          </h2>

          <p
            id="error-boundary-description"
            className="text-sm text-slate-600 dark:text-slate-300 mb-4 leading-relaxed"
          >
            {t(
              "public.error.body",
              "We couldn’t load this part of the page. Your data is safe — you can try again, or go back to the home page.",
            )}
          </p>

          {/* Error Message Box */}
          <div className="w-full bg-slate-50 dark:bg-zinc-800/50 rounded-2xl p-4 mb-6 border border-slate-100 dark:border-zinc-800">
            <p className="text-xs font-mono text-rose-600 dark:text-rose-400 break-words">
              {error?.message ||
                t("public.error.unexpected", "An unexpected system error occurred.")}
            </p>
          </div>

          {/* Action Button */}
          <button
            type="button"
            onClick={onRetry}
            className="group flex min-h-11 items-center justify-center gap-3 bg-rose-500 text-white px-8 py-3 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-rose-600 transition-all active:scale-95 shadow-lg shadow-rose-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
          >
            <RotateCcw
              size={16}
              aria-hidden="true"
              className="group-hover:rotate-180 transition-transform duration-500"
            />
            {t("common.retry")}
          </button>

          <a
            href="/"
            className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <Home size={15} aria-hidden="true" />
            {t("public.error.home", "Go to home page")}
          </a>
        </div>
      </div>
    </div>
  );
}

export default FallbackUI;
