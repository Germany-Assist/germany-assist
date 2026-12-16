import React, { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, CalendarCheck, Compass } from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import PathPicker from "../features/paths/components/PathPicker";
import PathStep from "../features/paths/components/PathStep";
import PathProgressPanel from "../features/paths/components/PathProgressPanel";
import { tryBuildPath } from "../features/paths/pathEngine";
import { usePathProgress } from "../features/paths/pathProgress";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage, useT } from "../i18n";

function formatReviewDate(value, language) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat(language, {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return value;
  }
}

function PathNotFound() {
  const t = useT();
  return (
    <div className="min-h-screen bg-paper">
      <NavigationBar />
      <main
        id="main-content"
        className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="max-w-2xl rounded-2xl border border-paper-line bg-white p-6 sm:p-8">
          <p className="eyebrow">{t("service.paths.page.eyebrow")}</p>
          <h1 className="display-lg mt-4">
            {t("service.paths.page.notFoundTitle", "This plan is not available")}
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-600">
            {t(
              "service.paths.page.notFoundBody",
              "Check the profession, nationality and goal, or build a new plan from the plan index.",
            )}
          </p>
          <Link to="/paths" className="btn-primary mt-6">
            {t("service.paths.page.browse", "Browse plans")}
          </Link>
        </div>
      </main>
      <FooterSection />
    </div>
  );
}

function PathDetail({ path }) {
  const t = useT();
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { progress, summary, toggle, reset } = usePathProgress(path, user?.id);

  const [selection, setSelection] = useState({
    profession: path.profession.id,
    country: path.country.code,
    goal: path.goal.id,
  });

  const handleChange = (field, value) => {
    const next = { ...selection, [field]: value };
    setSelection(next);
    navigate(
      `/paths/${next.profession}/${next.country}?goal=${encodeURIComponent(next.goal)}`,
    );
  };

  return (
    <div className="min-h-screen bg-paper text-left">
      <NavigationBar />
      <main id="main-content" className="scroll-mt-16 lg:scroll-mt-20">
        <div className="mx-auto max-w-[1240px] px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-12">
          <Link
            to="/paths"
            className="inline-flex min-h-9 items-center gap-2 text-sm font-medium text-ink-600 transition-colors hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("service.paths.page.allPaths", "All relocation plans")}
          </Link>

          <header className="mt-6 border-b border-paper-line pb-8">
            <p className="eyebrow inline-flex items-center gap-2">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              {t("service.paths.page.eyebrow")}
            </p>
            <h1 className="display-lg mt-4 max-w-[22ch]">{path.title}</h1>
            <p className="mt-2 text-sm font-medium text-brand-800">
              {path.subtitle}
            </p>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-600">
              {path.summary}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 font-sans text-xs font-medium tracking-[0.01em] text-ink-500">
              <span>
                {t("service.paths.page.stepCount", "{count} steps", {
                  count: path.steps.length,
                })}
              </span>
              <span>
                {t("service.paths.page.totalXp", "{xp} XP total", {
                  xp: path.totalXp,
                })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t("service.paths.page.reviewed", "Last reviewed {date}", {
                  date: formatReviewDate(path.lastReviewed, language),
                })}
              </span>
            </div>
          </header>

          <div className="mt-8 rounded-2xl border border-paper-line bg-white p-4 sm:p-5">
            <PathPicker
              idPrefix="path-detail"
              profession={selection.profession}
              country={selection.country}
              goal={selection.goal}
              onChange={handleChange}
            />
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
            <div className="min-w-0 space-y-8">
              {path.phases.map((phase) => (
                <section
                  key={phase.id}
                  aria-labelledby={`path-phase-${phase.id}`}
                >
                  <div className="flex items-baseline justify-between gap-4 border-b border-paper-line pb-2">
                    <h2
                      id={`path-phase-${phase.id}`}
                      className="font-sans text-[22px] font-semibold leading-snug tracking-[-0.01em] text-ink-950"
                    >
                      {t(phase.labelKey, phase.label)}
                    </h2>
                    <span className="whitespace-nowrap font-sans text-xs font-medium text-ink-500">
                      {t(
                        "service.paths.page.phaseCount",
                        "{count} steps",
                        { count: phase.steps.length },
                      )}
                    </span>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {phase.steps.map((step) => (
                      <PathStep
                        key={step.id}
                        step={step}
                        done={Boolean(progress.completed[step.id])}
                        onToggle={toggle}
                      />
                    ))}
                  </ul>
                </section>
              ))}

              <div className="rounded-2xl border border-blue-200 bg-accent-soft p-5 dark:bg-blue-50">
                <p className="text-sm font-semibold text-accent dark:text-blue-700">
                  {t("service.paths.page.disclaimerTitle", "Before you pay")}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-accent dark:text-blue-700">
                  {path.disclaimer}
                </p>
              </div>
            </div>

            <aside className="lg:sticky lg:top-24">
              <PathProgressPanel
                path={path}
                summary={summary}
                onReset={reset}
              />
            </aside>
          </div>
        </div>
      </main>
      <FooterSection />
    </div>
  );
}

export default function PathDetailPage() {
  const t = useT();
  const { language } = useLanguage();
  const { professionId, countryCode } = useParams();
  const [searchParams] = useSearchParams();
  const goal = searchParams.get("goal") || "work";

  const { path } = useMemo(
    () =>
      tryBuildPath({
        professionId,
        countryCode,
        goal,
        t,
        language,
      }),
    [professionId, countryCode, goal, t, language],
  );

  if (!path) return <PathNotFound />;

  return <PathDetail key={path.id} path={path} />;
}
