import { Loader2 } from "lucide-react";
import React from "react";
import { useT } from "../../../i18n/index.jsx";

const VARIANTS = {
  primary: "border-solid bg-solid text-white hover:bg-solid-hover",
  secondary:
    "border-ink-300 bg-white text-ink-600 hover:border-brand-600 hover:text-ink-950",
  success:
    "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
  info: "border-ink-300 bg-white text-ink-700 hover:border-brand-600 hover:bg-paper-subtle",
  rose: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
  danger: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
  alert: "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
  ghost:
    "border-transparent bg-transparent text-ink-500 hover:bg-paper-subtle hover:text-ink-950",
};

const BASE_STYLES =
  "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const ActionGroup = ({ actions }) => {
  const t = useT();
  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {actions.map((action, index) => {
        if (action.show === false) return null;

        const variantClass = VARIANTS[action.variant] || VARIANTS.secondary;

        return (
          <button
            key={action.label || index}
            type="button"
            disabled={action.loading || action.disabled}
            onClick={action.onClick}
            className={`${BASE_STYLES} ${variantClass} ${action.className || ""}`}
          >
            {action.loading ? (
              <>
                <Loader2 size={12} className="animate-spin" />
                <span>{t("client.table.processing")}</span>
              </>
            ) : (
              <>
                {action.icon && <span aria-hidden="true">{action.icon}</span>}
                {action.label}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default ActionGroup;
