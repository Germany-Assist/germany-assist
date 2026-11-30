import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import { useT } from "../i18n";

export default function ForbiddenPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-light-950 dark:bg-dark-950">
      <NavigationBar />
      <main className="max-w-xl mx-auto px-6 py-24 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-6">
          <ShieldAlert size={30} aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          {t("public.forbidden.title", "You don’t have access to this page")}
        </h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400 leading-relaxed">
          {t(
            "public.forbidden.body",
            "Your account is signed in, but this area belongs to a different role. If you think this is a mistake, contact support.",
          )}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/dashboard"
            className="inline-flex min-h-11 items-center rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
          >
            {t("public.forbidden.dashboard", "Go to my dashboard")}
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:border-sky-600 hover:text-sky-700"
          >
            {t("legal.backHome")}
          </Link>
        </div>
      </main>
    </div>
  );
}
