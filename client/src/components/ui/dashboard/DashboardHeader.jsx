import React from "react";
import { Plus } from "lucide-react";

const DashboardHeader = ({
  title,
  subtitle,
  buttonText,
  onAction,
  icon = <Plus size={16} />,
}) => {
  return (
    <div className="flex w-full flex-col justify-between gap-6 mb-10 md:flex-row md:items-end">
      <div className="min-w-0">
        <h1 className="break-words text-3xl font-black italic uppercase leading-none tracking-tighter text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.2em] mt-2">
            {subtitle}
          </p>
        )}
      </div>

      {buttonText && (
        <button
          onClick={onAction}
          className="flex items-center gap-2 bg-zinc-900 dark:bg-white dark:text-black text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-zinc-200 dark:shadow-none"
        >
          {icon} {buttonText}
        </button>
      )}
    </div>
  );
};

export default DashboardHeader;
