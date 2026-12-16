import { useMemo } from "react";
import countryList from "react-select-country-list";
import { PROFESSIONS, localizeProfession } from "../data/professions.js";
import { GOALS, localizeGoal } from "../data/goals.js";
import { useLanguage, useT } from "../../../i18n/index.jsx";

const selectClass =
  "w-full min-h-11 rounded-xl border border-ink-300 bg-white px-3 text-sm text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

const labelClass =
  "block text-[11px] font-semibold uppercase tracking-widest text-ink-500 mb-1.5";

export default function PathPicker({
  profession,
  country,
  goal,
  onChange,
  idPrefix = "path",
  showGoal = true,
  className = "",
}) {
  const t = useT();
  const { language } = useLanguage();
  const countries = useMemo(() => {
    let displayNames = null;
    try {
      displayNames = new Intl.DisplayNames([language], { type: "region" });
    } catch {
      displayNames = null;
    }
    return countryList()
      .getData()
      .map((country) => ({
        ...country,
        label: displayNames?.of(country.value) || country.label,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [language]);

  const selectedGoal = showGoal
    ? localizeGoal(GOALS.find((item) => item.id === goal) || null, t)
    : null;
  const goalDescriptionId = selectedGoal
    ? `${idPrefix}-goal-description`
    : undefined;

  return (
    <div className={className}>
      <div
        className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${
          showGoal ? "lg:grid-cols-3" : ""
        }`}
      >
        <div>
          <label htmlFor={`${idPrefix}-profession`} className={labelClass}>
            {t("service.paths.picker.profession")}
          </label>
          <select
            id={`${idPrefix}-profession`}
            className={selectClass}
            value={profession}
            onChange={(event) => onChange("profession", event.target.value)}
          >
            {PROFESSIONS.map((item) => {
              const localized = localizeProfession(item, t);
              return (
                <option key={item.id} value={item.id}>
                  {localized.shortLabel || localized.label}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor={`${idPrefix}-country`} className={labelClass}>
            {t("service.paths.picker.country")}
          </label>
          <select
            id={`${idPrefix}-country`}
            className={selectClass}
            value={country}
            onChange={(event) => onChange("country", event.target.value)}
          >
            {countries.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {showGoal && (
          <div>
            <label htmlFor={`${idPrefix}-goal`} className={labelClass}>
              {t("service.paths.picker.goal")}
            </label>
            <select
              id={`${idPrefix}-goal`}
              className={selectClass}
              value={goal}
              aria-describedby={goalDescriptionId}
              onChange={(event) => onChange("goal", event.target.value)}
            >
              {GOALS.map((item) => {
                const localized = localizeGoal(item, t);
                return (
                  <option key={item.id} value={item.id}>
                    {localized.shortLabel || localized.label}
                  </option>
                );
              })}
            </select>
          </div>
        )}
      </div>

      {selectedGoal && (
        <p
          id={goalDescriptionId}
          className="mt-2 text-[13px] leading-relaxed text-ink-500 text-pretty"
        >
          {selectedGoal.description}
        </p>
      )}
    </div>
  );
}
