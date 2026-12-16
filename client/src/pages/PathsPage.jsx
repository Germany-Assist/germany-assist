import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, ShieldCheck } from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import PathSpotlight from "../features/paths/components/PathSpotlight";
import { getBadgeIcon } from "../features/paths/components/icons";
import { BADGES } from "../features/paths/gamification";
import { buildPath } from "../features/paths/pathEngine";
import { useLanguage, useT } from "../i18n";

const EXAMPLES = [
  { professionId: "software-engineer", countryCode: "EG", goal: "work" },
  { professionId: "nurse", countryCode: "SY", goal: "work" },
  { professionId: "doctor", countryCode: "MA", goal: "work" },
  { professionId: "general", countryCode: "TN", goal: "study" },
  { professionId: "chef", countryCode: "DZ", goal: "jobseeker" },
  { professionId: "electrician", countryCode: "LB", goal: "vocational" },
];

export default function PathsPage() {
  const t = useT();
  const { language } = useLanguage();

  const examples = useMemo(
    () =>
      EXAMPLES.map((input) =>
        buildPath({ ...input, t, language }),
      ),
    [t, language],
  );

  return (
    <div className="min-h-screen bg-paper text-left">
      <NavigationBar />
      <main id="main-content" className="scroll-mt-16 lg:scroll-mt-20">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 sm:py-24">
          <header className="max-w-3xl">
            <p className="eyebrow inline-flex items-center gap-2">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              {t("service.paths.page.eyebrow")}
            </p>
            <h1 className="display-xl mt-5 max-w-[20ch]">
              {t("service.paths.page.title")}
            </h1>
            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-600">
              {t("service.paths.page.body")}
            </p>
          </header>

          <div className="mt-10">
            <PathSpotlight />
          </div>

          <section aria-labelledby="path-examples-title" className="mt-12">
            <div className="border-b border-paper-line pb-6">
              <h2 id="path-examples-title" className="display-lg">
                {t("service.paths.examples.title")}
              </h2>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-600">
                {t("service.paths.examples.body")}
              </p>
            </div>

            <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {examples.map((path) => (
                <li key={path.id}>
                  <Link
                    to={`/paths/${path.profession.id}/${path.country.code}?goal=${path.goal.id}`}
                    className="flex h-full flex-col rounded-2xl border border-paper-line bg-white p-5 transition-colors hover:border-ink-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                  >
                    <p className="font-sans text-xs font-semibold tracking-[0.01em] text-brand-800">
                      {path.country.label}
                    </p>
                    <h3 className="mt-2 text-base font-semibold text-ink-950">
                      {path.profession.label}
                    </h3>
                    <p className="mt-1 text-sm text-ink-500">{path.subtitle}</p>
                    <p className="mt-4 font-sans text-xs font-medium tracking-[0.01em] text-ink-500">
                      {t("service.paths.page.stepCount", "{count} steps", {
                        count: path.steps.length,
                      })}
                      <span aria-hidden="true"> · </span>
                      {t("service.paths.page.totalXp", "{xp} XP total", {
                        xp: path.totalXp,
                      })}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-950">
                      {t("service.paths.examples.cta", "Open this plan")}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="path-badges-title"
            className="mt-14 border-t border-paper-line pt-10"
          >
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-1 h-5 w-5 shrink-0 text-brand-800"
                aria-hidden="true"
              />
              <div>
                <h2 id="path-badges-title" className="display-lg">
                  {t("service.paths.badges.title")}
                </h2>
                <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-600">
                  {t("service.paths.badges.body")}
                </p>
              </div>
            </div>

            <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {BADGES.map((badge) => {
                const Icon = getBadgeIcon(badge.iconKey);
                return (
                  <li
                    key={badge.id}
                    className="flex items-start gap-3 rounded-xl border border-paper-line bg-white p-4"
                  >
                    <span
                      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-900"
                      aria-hidden="true"
                    >
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink-950">
                        {t(badge.labelKey, badge.label)}
                      </span>
                      <span className="mt-1 block text-[13px] leading-snug text-ink-500">
                        {t(badge.descriptionKey, badge.description)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <p className="mt-12 max-w-3xl rounded-2xl border border-blue-200 bg-accent-soft p-5 text-sm leading-relaxed text-accent dark:bg-blue-50 dark:text-blue-700">
            {t("service.paths.disclaimer")}
          </p>
        </div>
      </main>
      <FooterSection />
    </div>
  );
}
