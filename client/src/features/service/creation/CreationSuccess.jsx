import React from "react";
import {
  CalendarDays,
  Check,
  ArrowRight,
  FileText,
  Clock,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useT } from "../../../i18n/index.jsx";
import { formatHours, sessionCountLabel } from "../sessions";

const CreationSuccess = ({ serviceId, isEditMode, status, schedule = null }) => {
  const t = useT();
  const navigate = useNavigate();

  const getStatusContent = () => {
    if (status === "review") {
      return {
        title: t("service.create.success.review"),
        desc: t("service.create.success.reviewHint"),
        Icon: Clock,
      };
    }
    if (isEditMode) {
      return {
        title: t("service.create.success.changesSaved"),
        desc: t("service.create.success.changesSavedHint"),
        Icon: Check,
      };
    }
    if (status === "draft") {
      return {
        title: t("service.create.success.draft"),
        desc: t("service.create.success.draftHint"),
        Icon: FileText,
      };
    }
    return {
      title: t("service.create.success.allSet"),
      desc: t("service.create.success.allSetHint"),
      Icon: Sparkles,
    };
  };

  const content = getStatusContent();
  const Icon = content.Icon;

  return (
    <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
      <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-full bg-solid text-white">
        <Icon size={26} strokeWidth={1.5} aria-hidden="true" />
      </div>

      <p className="eyebrow">
        {t("service.create.success.eyebrow", "Complete")}
      </p>
      <h2 className="mt-4 max-w-[18ch] font-display text-4xl leading-[1.02] tracking-[-0.01em] text-ink-950">
        {content.title}
      </h2>
      <p className="mx-auto mt-4 max-w-sm text-[13.5px] leading-relaxed text-ink-500">
        {content.desc}
      </p>

      {schedule?.sessionCount > 0 && (
        <div className="mt-7 w-full max-w-sm rounded-xl border border-paper-line bg-paper-subtle p-4 text-left">
          <p className="m-0 flex items-center gap-1.5 font-sans text-[12px] font-medium text-ink-500">
            <CalendarDays size={12} strokeWidth={1.5} aria-hidden="true" />
            {t("service.create.review.courseSessionsRow")}
          </p>
          <div className="mt-2 flex items-baseline justify-between gap-3">
            <p className="m-0 text-[13.5px] font-medium text-ink-950">
              {sessionCountLabel(schedule.sessionCount, t)}
            </p>
            <p className="m-0 font-sans text-[12px] tabular-nums text-ink-600">
              {t("service.schedule.hoursTotal", {
                hours: formatHours(schedule.totalMinutes),
              })}
            </p>
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
            {t("service.create.success.scheduleHint")}
          </p>
        </div>
      )}

      <div className="mt-9 flex w-full max-w-sm flex-col gap-2">
        <button
          type="button"
          onClick={() => navigate(`/dashboard/services/${serviceId}`)}
          className="btn-primary"
        >
          {t("service.create.success.preview")}
          <ArrowRight size={16} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-ink-300 bg-white px-5 text-[13px] font-medium text-ink-700 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-ink-950"
        >
          {t("service.create.success.dashboard")}
        </button>
      </div>
    </div>
  );
};

export default CreationSuccess;
