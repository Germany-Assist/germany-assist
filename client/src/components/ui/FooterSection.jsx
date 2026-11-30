import React from "react";
import { Link } from "react-router-dom";
import { useT } from "../../i18n";
import logo from "../../assets/brand/logo.png";

const FOOTER_LINKS = [
  {
    key: "footer.company",
    links: [
      { name: "About us", to: "/about" },
      { name: "Services", to: "/services" },
      { name: "Events", to: "/events" },
      { name: "Jobs", to: "/jobs", note: "Soon" },
    ],
  },
  {
    key: "footer.legal",
    links: [
      { name: "Terms of Service", to: "/legal/terms" },
      { name: "Privacy Policy", to: "/legal/privacy" },
      { name: "Imprint", to: "/legal/imprint" },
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
              aria-label="Germany Assist home"
            >
              <img
                src={logo}
                alt="Germany Assist"
                className="h-9 w-auto max-w-[140px] object-contain dark:brightness-0 dark:invert"
              />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              A relocation marketplace connecting you with verified specialists
              for visas, housing, jobs, and everyday life in Germany.
            </p>
            <p className="mt-3 text-xs font-medium uppercase tracking-widest text-slate-500 dark:text-slate-500">
              All prices in EUR (€)
            </p>
          </div>

          {FOOTER_LINKS.map((group) => (
            <div key={group.key}>
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-900 dark:text-white">
                {t(group.key)}
              </h2>
              <ul className="mt-4 space-y-1">
                {group.links.map((link) => (
                  <li key={link.name}>
                    <Link
                      to={link.to}
                      className="inline-flex min-h-11 items-center gap-2 rounded text-sm text-slate-600 transition-colors hover:text-sky-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:text-slate-400 dark:hover:text-sky-300"
                    >
                      {link.name}
                      {link.note && (
                        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                          {link.note}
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
          <p>© {currentYear} Germany Assist. All rights reserved.</p>
          <p>Made for people moving to Germany.</p>
        </div>
      </div>
    </footer>
  );
}

export default FooterSection;
