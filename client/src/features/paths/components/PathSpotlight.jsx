import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import PathPicker from "./PathPicker.jsx";
import { buildPath, tryBuildPath, getPathHref } from "../pathEngine.js";
import { useLanguage, useT } from "../../../i18n/index.jsx";

export default function PathSpotlight() {
  const t = useT();
  const { language } = useLanguage();
  const [selection, setSelection] = useState({
    profession: "software-engineer",
    country: "EG",
    goal: "work",
  });

  const path = useMemo(() => {
    const { path: built } = tryBuildPath({
      professionId: selection.profession,
      countryCode: selection.country,
      goal: selection.goal,
      t,
      language,
    });
    return (
      built ||
      buildPath({
        professionId: "general",
        countryCode: "EG",
        t,
        language,
      })
    );
  }, [selection, t, language]);

  const handleChange = (field, value) => {
    setSelection((current) => ({ ...current, [field]: value }));
  };

  return (
    <div className="rounded-2xl border border-paper-line bg-white p-5 sm:p-6 md:p-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-end">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-accent-warm-soft px-2.5 py-1 font-sans text-xs font-semibold text-accent-warm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t("service.paths.spotlight.badge")}
          </p>
          <h2 className="mt-4 font-sans text-[20px] font-semibold leading-snug tracking-[-0.01em] text-ink-950 sm:text-[22px]">
            {t("service.paths.spotlight.title")}
          </h2>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-600">
            {t("service.paths.spotlight.body")}
          </p>
        </div>

        <div className="min-w-0">
          <PathPicker
            idPrefix="spotlight"
            profession={selection.profession}
            country={selection.country}
            goal={selection.goal}
            onChange={handleChange}
          />

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p
              data-testid="path-spotlight-meta"
              className="font-sans text-xs font-medium tracking-[0.01em] text-ink-500 text-pretty"
            >
              {t(
                "service.paths.spotlight.meta",
                "{count} steps · {xp} XP · saved on device or account",
                { count: path.steps.length, xp: path.totalXp },
              )}
            </p>
            <Link
              to={getPathHref(path)}
              className="btn-secondary min-h-11 shrink-0 gap-2 px-5"
            >
              {t("service.paths.spotlight.cta")}
              <ArrowRight
                className="h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-paper-line pt-4">
        <span className="font-sans text-xs font-semibold text-accent-warm">
          {t("service.paths.spotlight.sample")}
        </span>
        {path.steps.slice(0, 3).map((step) => (
          <span
            key={step.id}
            className="rounded-full border border-amber-200 bg-accent-warm-soft px-3 py-1 text-xs font-medium text-accent-warm"
          >
            {step.title}
          </span>
        ))}
        {Math.max(path.steps.length - 3, 0) > 0 && (
          <span className="text-xs text-ink-500">
            {t("service.paths.spotlight.more", "+{count} more", {
              count: Math.max(path.steps.length - 3, 0),
            })}
          </span>
        )}
      </div>
    </div>
  );
}
