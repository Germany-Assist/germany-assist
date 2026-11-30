import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, Search } from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import { useT } from "../i18n";

function MaintenancePage({ nav = true, eyebrow, title, description }) {
  const t = useT();
  const resolvedEyebrow = eyebrow ?? t("public.maintenance.eyebrow", "Coming soon");
  const resolvedTitle = title ?? t("public.maintenance.title", "This area is coming soon");
  const resolvedDescription =
    description ??
    t(
      "public.maintenance.description",
      "We're still building this part of Germany Assist. Check back soon for updates.",
    );
  const Shell = nav ? "main" : "section";

  return (
    <div
      className={`${
        nav ? "min-h-screen" : ""
      } bg-white text-left transition-colors dark:bg-slate-950`}
    >
      {nav && <NavigationBar />}

      <Shell
        id={nav ? "main-content" : undefined}
        className="mx-auto flex min-h-[60vh] max-w-3xl scroll-mt-16 flex-col items-center justify-center px-4 py-16 text-center sm:px-6 lg:scroll-mt-20"
      >
        <span
          className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300"
          aria-hidden="true"
        >
          <Clock className="h-8 w-8" />
        </span>

        <p className="mt-6 text-xs font-bold uppercase tracking-[0.3em] text-sky-800 dark:text-sky-300">
          {resolvedEyebrow}
        </p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
          {resolvedTitle}
        </h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-slate-600 dark:text-slate-400">
          {resolvedDescription}
        </p>

        {nav && (
          <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Link
              to="/services"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-sky-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              {t("home.browseServices")}
            </Link>
            <Link
              to="/events"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {t("public.maintenance.seeEvents", "See free events")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </Shell>

      {nav && <FooterSection />}
    </div>
  );
}

export default MaintenancePage;
