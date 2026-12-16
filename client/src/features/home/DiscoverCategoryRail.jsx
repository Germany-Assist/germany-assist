import React, {
  createElement,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
} from "lucide-react";
import { useT } from "../../i18n";
import {
  getCategoryIcon,
  localizeCategoryLabel,
} from "../service/serviceCategories";

const EVENTS_FILTER = "events";

function CategoryButton({ active, label, icon: Icon, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-controls="discover-results"
      onClick={onClick}
      className={`group inline-flex min-h-[84px] w-[100px] shrink-0 flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-2.5 text-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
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
      <span className="break-words text-[12px] font-medium leading-tight">
        {label}
      </span>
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
  const scrollerRef = useRef(null);
  const [scrollState, setScrollState] = useState({
    canPrev: false,
    canNext: false,
  });

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const offset = Math.abs(el.scrollLeft);
    const canPrev = offset > 2;
    const canNext = max > 2 && offset < max - 2;
    setScrollState((current) =>
      current.canPrev === canPrev && current.canNext === canNext
        ? current
        : { canPrev, canNext },
    );
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;
    let cancelled = false;
    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateScrollState);
      observer.observe(el);
    }
    if (document.fonts?.ready?.then) {
      document.fonts.ready.then(() => {
        if (!cancelled) updateScrollState();
      });
    }
    return () => {
      cancelled = true;
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
      observer?.disconnect();
    };
  }, [updateScrollState, visibleCategories.length]);

  const scrollByPage = (direction) => {
    const el = scrollerRef.current;
    if (!el) return;
    const rtl = document.documentElement.dir === "rtl";
    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: direction * 240 * (rtl ? -1 : 1),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <div className="relative mt-8">
      <div
        ref={scrollerRef}
        id="discover-category-rail"
        className="-mx-1 overflow-x-auto scroll-px-2 p-1 no-scrollbar"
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

          {visibleCategories.map((category) => (
            <CategoryButton
              key={category.title || category.id}
              active={activeFilter === category.title}
              label={localizeCategoryLabel(t, category)}
              icon={getCategoryIcon(category.title)}
              onClick={() => onSelect(category.title)}
            />
          ))}
        </div>
      </div>

      {scrollState.canPrev && (
        <button
          type="button"
          onClick={() => scrollByPage(-1)}
          aria-label={t("public.discover.railPrev", "Scroll categories back")}
          aria-controls="discover-category-rail"
          className="absolute left-0 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-paper-line bg-white text-ink-700 shadow-soft transition-colors hover:border-ink-300 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </button>
      )}
      {scrollState.canNext && (
        <button
          type="button"
          onClick={() => scrollByPage(1)}
          aria-label={t("public.discover.railNext", "Scroll categories forward")}
          aria-controls="discover-category-rail"
          className="absolute right-0 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-paper-line bg-white text-ink-700 shadow-soft transition-colors hover:border-ink-300 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
