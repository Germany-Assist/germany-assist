import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Compass, Search } from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import { useT } from "../i18n";

function NotFoundPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-white text-left transition-colors dark:bg-slate-950">
      <NavigationBar />

      <main
        id="main-content"
        className="mx-auto flex min-h-[60vh] max-w-3xl scroll-mt-16 flex-col items-center justify-center px-4 py-16 text-center sm:px-6 lg:scroll-mt-20"
      >
        <span
          className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300"
          aria-hidden="true"
        >
          <Compass className="h-8 w-8" />
        </span>

        <p className="mt-6 text-xs font-bold uppercase tracking-[0.3em] text-sky-800 dark:text-sky-300">
          {t("public.notFound.error", "Error 404")}
        </p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
          {t("public.notFound.title", "Page not found")}
        </h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-slate-600 dark:text-slate-400">
          {t(
            "public.notFound.body",
            "The page you were looking for doesn't exist or has moved. You can head back home or browse the service catalogue.",
          )}
        </p>

        <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <Link
            to="/"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-sky-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("legal.backHome")}
          </Link>
          <Link
            to="/services"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            {t("home.browseServices")}
          </Link>
        </div>
      </main>

      <FooterSection />
    </div>
  );
}

export default NotFoundPage;
