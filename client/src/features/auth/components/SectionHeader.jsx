import React from "react";
import { useT } from "../../../i18n";

const SectionHeader = ({ icon, title, subtitle, required = false }) => {
  const t = useT();
  return (
    <div className="mb-3 mt-5 flex items-center gap-1.5 border-b border-paper-line pb-2 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-500">
      {icon} {title}
      {required && (
        <span className="text-red-600">* {t("common.required")}</span>
      )}
      {subtitle && (
        <span className="ml-1 text-[10px] font-normal normal-case tracking-normal text-ink-500">
          — {subtitle}
        </span>
      )}
    </div>
  );
};

export default SectionHeader;
