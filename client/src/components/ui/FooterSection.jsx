import React from "react";
import { Link } from "react-router-dom";
import { useProfile } from "../../contexts/ProfileContext";
import { useT } from "../../i18n";
import { openPrivacySettings } from "../../features/analytics/components/consentSettingsBus";
import BrandLogo from "./BrandLogo";

const FOOTER_LINKS = [
  {
    key: "footer.company",
    links: [
      { key: "public.footer.aboutUs", fallback: "About us", to: "/about" },
      { key: "nav.services", to: "/services" },
      { key: "nav.paths", to: "/paths" },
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
      {
        key: "analytics.consent.settingsEntry",
        fallback: "Privacy settings",
        action: "privacy-settings",
      },
    ],
  },
];

function FooterSection() {
  const { profile } = useProfile();
  const t = useT();
  const currentYear = new Date().getFullYear();
  const canSeePlans = !profile || profile.role === "client";

  return (
    <footer className="w-full border-t border-ink-200 bg-paper-subtle px-4 pb-10 pt-16 text-ink-700 sm:px-6 md:px-8">
      <div className="mx-auto max-w-[1240px]">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-6">
            <Link
              to="/"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink-900 sm:min-w-0 sm:justify-start"
              aria-label={t("public.nav.homeAria", "Germany Assist home")}
            >
              <BrandLogo size="lg" />
            </Link>
            <p className="mt-5 max-w-sm text-pretty text-sm leading-relaxed text-ink-500">
              {t(
                "public.footer.tagline",
                "A relocation marketplace connecting you with verified specialists for visas, housing, jobs, and everyday life in Germany.",
              )}
            </p>
            <p className="eyebrow mt-6">
              {t("public.footer.prices", "All prices in EUR (€)")}
            </p>
          </div>

          {FOOTER_LINKS.map((group) => (
            <div key={group.key} className="md:col-span-3">
              <h2 className="meta">{t(group.key)}</h2>
              <ul className="mt-4 space-y-0.5">
                {group.links
                  .filter((link) => link.to !== "/paths" || canSeePlans)
                  .map((link) => (
                    <li key={link.key}>
                      {link.action === "privacy-settings" ? (
                        <button
                          type="button"
                          onClick={openPrivacySettings}
                          className="inline-flex min-h-11 items-center gap-2 rounded text-start text-sm text-ink-600 transition-colors hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                        >
                          {t(link.key, link.fallback)}
                        </button>
                      ) : (
                        <Link
                          to={link.to}
                          className="inline-flex min-h-11 items-center gap-2 rounded text-sm text-ink-600 transition-colors hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                        >
                          {t(link.key, link.fallback)}
                          {link.noteKey && (
                            <span className="font-sans text-xs font-medium text-ink-500">
                              {t(link.noteKey)}
                            </span>
                          )}
                        </Link>
                      )}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-paper-line pt-6 font-sans text-xs font-medium text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {t(
              "public.footer.rights",
              "© {year} Germany Assist. All rights reserved.",
              {
                year: currentYear,
              },
            )}
          </p>
          <p>
            {t("public.footer.madeFor", "Made for people moving to Germany.")}
          </p>
        </div>
      </div>
    </footer>
  );
}

export default FooterSection;
