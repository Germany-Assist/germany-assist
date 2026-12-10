import React, { createElement } from "react";
import {
  BadgeCheck,
  Briefcase,
  CalendarDays,
  Compass,
  FileText,
  GraduationCap,
  Home,
  Languages,
  Plane,
  Sparkles,
  Users,
} from "lucide-react";
import { useT } from "../../i18n";

const CATEGORY_ICONS = {
  "career-coaching": Briefcase,
  "certificate-recognition": BadgeCheck,
  "german-language": Languages,
  "translation-services": FileText,
  "visa-immigration": Plane,
  "recruitment-services": Users,
  "relocation-services": Home,
  "university-student-services": GraduationCap,
};

const EVENTS_FILTER = "events";

function CategoryButton({ active, label, icon: Icon, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-controls="discover-results"
      onClick={onClick}
      className={`group inline-flex min-h-[82px] min-w-[92px] shrink-0 flex-col items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
        active
          ? "border-brand-300 bg-brand-50 text-brand-900"
          : "border-transparent text-ink-600 hover:border-paper-line hover:bg-white hover:text-ink-950"
      }`}
    >
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
          active
            ? "border-brand-300 bg-white text-brand-800"
            : "border-paper-line bg-white text-ink-700 group-hover:border-ink-300"
        }`}
      >
        {createElement(Icon, {
          className: "h-[18px] w-[18px]",
          strokeWidth: 1.5,
          "aria-hidden": "true",
        })}
      </span>
      <span className="text-[12px] font-medium leading-tight">{label}</span>
      <span
        className={`h-0.5 w-6 rounded-full ${
          active ? "bg-brand-700" : "bg-transparent"
        }`}
        aria-hidden="true"
      />
    </button>
  );
}

export default function DiscoverCategoryRail({
  categories = [],
  activeFilter = "",
  onSelect,
}) {
  const t = useT();
  const visibleCategories = Array.isArray(categories) ? categories : [];

  return (
    <div
      className="mt-8 overflow-x-auto pb-1 no-scrollbar"
      role="group"
      aria-label={t("public.discover.railAria", "Filter by category")}
    >
      <div className="flex min-w-max items-stretch gap-1">
        <CategoryButton
          active={!activeFilter}
          label={t("public.discover.all", "All")}
          icon={Compass}
          onClick={() => onSelect("")}
        />

        <span
          className="mx-1 my-3 w-px shrink-0 bg-paper-line"
          aria-hidden="true"
        />

        <CategoryButton
          active={activeFilter === EVENTS_FILTER}
          label={t("public.discover.events", "Events")}
          icon={CalendarDays}
          onClick={() => onSelect(EVENTS_FILTER)}
        />

        {visibleCategories.length > 0 && (
          <span
            className="mx-1 my-3 w-px shrink-0 bg-paper-line"
            aria-hidden="true"
          />
        )}

        {visibleCategories.map((category) => {
          const Icon = CATEGORY_ICONS[category.title] || Sparkles;
          return (
            <CategoryButton
              key={category.title || category.id}
              active={activeFilter === category.title}
              label={category.label || category.title}
              icon={Icon}
              onClick={() => onSelect(category.title)}
            />
          );
        })}
      </div>
    </div>
  );
}
