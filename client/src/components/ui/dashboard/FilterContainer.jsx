import React from "react";
import { Search } from "lucide-react";
import { useT } from "../../../i18n/index.jsx";

export const FilterContainer = ({
  children,
  searchValue,
  onSearchChange,
  placeholder,
}) => {
  const t = useT();
  return (
    <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-4">
      <div className="relative col-span-1 md:col-span-2">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400"
          size={15}
          aria-hidden="true"
        />
        <input
          placeholder={placeholder || t("client.table.search")}
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          className="field pl-10"
        />
      </div>
      {children}
    </div>
  );
};

export const FilterToggle = ({ label, active, onClick, variant = "blue" }) => {
  const activeTone = {
    emerald: "border-emerald-700 bg-emerald-700 text-white",
    blue: "border-ink-900 bg-ink-900 text-white",
    red: "border-red-600 bg-red-600 text-white",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={Boolean(active)}
      className={`inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-[12.5px] font-medium transition-colors ${
        active
          ? activeTone[variant] || activeTone.blue
          : "border-paper-line bg-white text-ink-600 hover:border-ink-300 hover:text-ink-950"
      }`}
    >
      {label}
    </button>
  );
};

export default FilterContainer;
