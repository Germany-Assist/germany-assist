import React from "react";
import { Link } from "react-router-dom";
import { useT } from "../../i18n";
import BrandLogo from "./BrandLogo";

const FOOTER_LINKS = [
  {
    key: "footer.company",
    links: [
      { key: "public.footer.aboutUs", fallback: "About us", to: "/about" },
      { key: "nav.services", to: "/services" },
      { key: "nav.events", to: "/events" },
      { key: "nav.jobs", to: "/jobs", noteKey: "public.nav.soon" },
    ],
  },
  {
    key: "footer.legal",
    links: [
      { key: "footer.terms", to: "/legal/terms" },
      { key: "footer.privacy", to: "/legal/privacy" },
      { key: "footer.imprint", to: "/legal/imprint" },
    ],
  },
];

function FooterSection() {
  const t = useT();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-slate-200 bg-slate-50 px-4 py-12 text-slate-700 sm:px-6 md:px-8 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link
              to="/"
              className="inline-flex items-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-700"
              aria-label={t("public.nav.homeAria", "Germany Assist home")}
            >
              <BrandLogo size="lg" />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t(
                "public.footer.tagline",
                "A relocation marketplace connecting you with verified specialists for visas, housing, jobs, and everyday life in Germany.",
              )}
            </p>
            <p className="mt-3 text-xs font-medium uppercase tracking-widest text-slate-500 dark:text-slate-500">
              {t("public.footer.prices", "All prices in EUR (€)")}
            </p>
          </div>

          {FOOTER_LINKS.map((group) => (
            <div key={group.key}>
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 dark:text-white">
                {t(group.key)}
              </h2>
              <ul className="mt-4 space-y-1">
                {group.links.map((link) => (
                  <li key={link.key}>
                    <Link
                      to={link.to}
                      className="inline-flex min-h-11 items-center gap-2 rounded text-sm text-slate-600 transition-colors hover:text-sky-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:text-slate-400 dark:hover:text-sky-300"
                    >
                      {t(link.key, link.fallback)}
                      {link.noteKey && (
                        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                          {t(link.noteKey)}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-400">
          <p>
            {t("public.footer.rights", "© {year} Germany Assist. All rights reserved.", {
              year: currentYear,
            })}
          </p>
          <p>{t("public.footer.madeFor", "Made for people moving to Germany.")}</p>
        </div>
      </div>
    </footer>
  );
}

export default FooterSection;
