import React from "react";
import { AlertCircle, ClipboardList } from "lucide-react";
import { useT } from "../../../i18n";

const SkipPage = ({
  onBack,
  onAddDetails,
  onSkip,
  isSubmitting = false,
  error = "",
}) => {
  const t = useT();
  return (
    <div className="w-full max-w-[560px] px-4 text-left sm:px-0">
      {error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-[13px] text-red-800 animate-shake">
          <AlertCircle className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        onClick={onBack}
        disabled={isSubmitting}
        className="mb-5 inline-flex min-h-11 items-center gap-1.5 text-[13px] text-ink-500 transition-colors hover:text-ink-950 disabled:cursor-not-allowed disabled:opacity-50"
      >
        ← {t("common.back")}
      </button>

      <p className="eyebrow">{t("auth.progress.eyebrow", "Sign up")}</p>
      <h1 className="mt-3 font-display text-[40px] leading-[1.02] tracking-[-0.01em] text-ink-950">
        {t("auth.skip.title")}
      </h1>
      <p className="mb-6 mt-3 text-[13.5px] leading-relaxed text-ink-500">
        {t("auth.skip.subtitle")}
      </p>

      <div className="mb-5 rounded-xl border border-paper-line bg-paper-subtle p-6 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-paper-line bg-white">
          <ClipboardList
            className="h-5 w-5 text-ink-800"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        </div>
        <h3 className="mb-1 text-[15px] font-medium text-ink-950">
          {t("auth.signup.addDetails")}
        </h3>
        <p className="mb-5 text-[13px] leading-relaxed text-ink-500">
          {t("auth.skip.addDetailsBody")}
        </p>
        {isSubmitting && (
          <div
            role="status"
            className="mb-4 flex flex-col items-center justify-center gap-2 rounded-lg border border-paper-line bg-white p-4"
          >
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-ink-900 border-t-transparent" />
            <span className="text-[13px] font-medium text-ink-700">
              {t("auth.skip.processing")}
            </span>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onAddDetails}
            disabled={isSubmitting}
            className="btn-primary w-full disabled:opacity-60"
          >
            {isSubmitting
              ? t("auth.skip.processingShort")
              : `${t("auth.signup.addDetailsCta")} →`}
          </button>
          <button
            type="button"
            onClick={onSkip}
            disabled={isSubmitting}
            className="btn-secondary w-full disabled:opacity-60"
          >
            {isSubmitting
              ? t("auth.skip.processingShort")
              : t("auth.signup.skip")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SkipPage;
