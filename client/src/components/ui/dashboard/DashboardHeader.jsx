import React from "react";
import { Plus } from "lucide-react";
import { useT } from "../../../i18n/index.jsx";

const DashboardHeader = ({
  title,
  subtitle,
  buttonText,
  onAction,
  icon = <Plus size={16} strokeWidth={1.5} />,
}) => {
  const t = useT();
  return (
    <div className="mb-8 flex w-full flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div className="min-w-0">
        <p className="eyebrow">{t("client.dashboard.eyebrow")}</p>
        <h1 className="mt-2 break-words text-2xl font-semibold leading-tight tracking-[-0.02em] text-ink-950 sm:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-ink-500">
            {subtitle}
          </p>
        )}
      </div>

      {buttonText && (
        <button
          type="button"
          onClick={onAction}
          className="btn-primary shrink-0"
        >
          {icon} {buttonText}
        </button>
      )}
    </div>
  );
};

export default DashboardHeader;
