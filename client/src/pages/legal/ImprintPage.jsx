import React from "react";
import { Link } from "react-router-dom";
import NavigationBar from "../../components/ui/NavigationBar";
import FooterSection from "../../components/ui/FooterSection";
import { useLanguage } from "../../i18n";

const LAST_UPDATED = "30 November 2026";

export default function ImprintPage() {
  const { language, t } = useLanguage();

  return (
    <div className="min-h-screen bg-paper text-ink-800">
      <a
        href="#legal-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-ink-900 focus:shadow-lift"
      >
        {t("common.skipToContent")}
      </a>

      <NavigationBar />

      <main
        id="legal-main"
        className="mx-auto max-w-2xl break-words px-5 pb-20 pt-12 [overflow-wrap:anywhere] sm:px-8 sm:pt-16 text-left"
      >
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
          <p className="mb-1 font-semibold text-amber-900">
            {t("legal.templateTitle")}
          </p>
          <p>{t("legal.templateNotice")}</p>
        </div>

        {language !== "en" && (
          <p className="mb-6 rounded-xl border border-paper-line bg-paper-subtle p-4 text-sm text-ink-600">
            {t("legal.translationPending")}
          </p>
        )}

        <p className="eyebrow mb-3">
          {t("legal.lastUpdated")}: {LAST_UPDATED}
        </p>
        <h1 className="display-lg mb-5">{t("legal.imprint.title")}</h1>
        <p className="mb-8 text-[15px] leading-relaxed text-ink-600">
          {t("legal.imprint.intro")}
        </p>

        <article className="space-y-8 text-[15px] leading-relaxed text-ink-600">
          <section aria-labelledby="provider-h">
            <h2
              id="provider-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.imprint.provider.title",
                "Provider identification (Angaben gemäß § 5 DDG)",
              )}
            </h2>
            <address className="not-italic">
              <strong>[Company name]</strong>
              <br />
              [Street and number]
              <br />
              [Postal code] [City]
              <br />
              [Country]
            </address>
            <p className="mt-3">
              {t("public.legal.imprint.legalForm", "Legal form:")}{" "}
              <strong>[e.g. GmbH / UG / sole trader]</strong>
              <br />
              {t("public.legal.imprint.representedBy", "Represented by:")}{" "}
              <strong>[Managing director(s)]</strong>
            </p>
          </section>

          <section aria-labelledby="contact-h">
            <h2
              id="contact-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t("public.legal.imprint.contact.title", "Contact")}
            </h2>
            <p>
              {t("public.legal.imprint.email", "Email:")}{" "}
              <strong>[Contact email]</strong>
              <br />
              {t("public.legal.imprint.phone", "Phone:")}{" "}
              <strong>[Phone]</strong>
              <br />
              {t("public.legal.imprint.contactForm", "Contact form:")}{" "}
              <strong>[URL]</strong>
            </p>
          </section>

          <section aria-labelledby="register-h">
            <h2
              id="register-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.imprint.register.title",
                "Register entry and VAT",
              )}
            </h2>
            <p>
              {t(
                "public.legal.imprint.commercialRegister",
                "Commercial register:",
              )}{" "}
              <strong>[Register court]</strong>
              <br />
              {t(
                "public.legal.imprint.registrationNumber",
                "Registration number:",
              )}{" "}
              <strong>[HRB / HRA number]</strong>
              <br />
              {t(
                "public.legal.imprint.vat",
                "VAT identification number pursuant to § 27a UStG:",
              )}{" "}
              <strong>[VAT ID]</strong>
              <br />
              {t(
                "public.legal.imprint.responsible",
                "Responsible for content pursuant to § 18(2) MStV:",
              )}{" "}
              <strong>[Name, address]</strong>
            </p>
          </section>

          <section aria-labelledby="dispute-h">
            <h2
              id="dispute-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.imprint.dispute.title",
                "Consumer dispute resolution",
              )}
            </h2>
            <p>
              {t(
                "public.legal.imprint.disputeP1a",
                "The European Commission provides a platform for online dispute resolution (ODR): ",
              )}
              <a
                href="https://ec.europa.eu/consumers/odr"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[rgb(var(--ink-900))] underline underline-offset-2 "
              >
                ec.europa.eu/consumers/odr
              </a>
              {t("public.legal.imprint.disputeP1b", ".")}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.imprint.disputeP2",
                "We are not obliged and generally not willing to participate in dispute resolution proceedings before a consumer arbitration board (Verbraucherschlichtungsstelle) pursuant to the Verbraucherstreitbeilegungsgesetz (VSBG).",
              )}
            </p>
          </section>

          <section aria-labelledby="liability-h">
            <h2
              id="liability-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.imprint.liability.title",
                "Liability for content and links",
              )}
            </h2>
            <p>
              {t(
                "public.legal.imprint.liability.p1",
                "As a service provider we are responsible for our own content on these pages under general law. We are not obliged to monitor transmitted or stored third-party information or to investigate circumstances that indicate illegal activity. Obligations to remove or block the use of information under general law remain unaffected.",
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.imprint.liability.p2",
                "Our website contains links to external third-party websites. We have no influence over their content and accept no liability for it. The respective provider or operator is responsible for the content of linked pages. If we become aware of unlawful content, we will remove the relevant link without delay.",
              )}
            </p>
          </section>

          <section aria-labelledby="copyright-h">
            <h2
              id="copyright-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t("public.legal.imprint.copyright.title", "Copyright")}
            </h2>
            <p>
              {t(
                "public.legal.imprint.copyright.p1",
                "Content and works created by the operator on these pages are subject to German copyright law. Reproduction, editing, distribution and any form of use outside the limits of copyright require the written consent of the respective author or creator. Downloads and copies of these pages are permitted only for private, non-commercial use.",
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.imprint.copyright.p2",
                "Where content on this site was not created by the operator, third-party copyright is respected. If you become aware of a copyright infringement, please contact us so we can remove the content.",
              )}
            </p>
          </section>

          <section aria-labelledby="notices-h">
            <h2
              id="notices-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.imprint.notices.title",
                "Other required notices",
              )}
            </h2>
            <p>
              {t(
                "public.legal.imprint.notices.p1a",
                "Responsible supervisory authority (if applicable): ",
              )}
              <strong>[Supervisory authority]</strong>
              <br />
              {t(
                "public.legal.imprint.notices.p1b",
                "Professional title and chamber (if applicable): ",
              )}
              <strong>[Professional title, chamber, state]</strong>
              <br />
              {t(
                "public.legal.imprint.notices.p1c",
                "Professional liability insurance (if applicable): ",
              )}
              <strong>[Insurer, coverage area]</strong>
            </p>
            <p className="mt-3">
              {t(
                "public.legal.imprint.notices.p2",
                "Platform content is available in English, German and Arabic. Legal texts are currently provided in English only; a professional translation is pending, as noted above.",
              )}
            </p>
          </section>
        </article>

        <div className="mt-12 rounded-xl border border-paper-line bg-paper-subtle p-5">
          <h2 className="mb-2 text-base font-semibold text-ink-950">
            {t("legal.questions")}
          </h2>
          <p className="text-sm text-ink-600 ">
            {t("legal.contactPlaceholder")}
          </p>
          <div className="mt-4 flex flex-wrap gap-4">
            <Link
              to="/legal/terms"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[rgb(var(--ink-900))] underline-offset-2 hover:underline "
            >
              {t("footer.terms")}
            </Link>
            <Link
              to="/legal/privacy"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[rgb(var(--ink-900))] underline-offset-2 hover:underline "
            >
              {t("footer.privacy")}
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[rgb(var(--ink-900))] underline-offset-2 hover:underline "
            >
              <span aria-hidden="true" className="mr-1.5">
                ←
              </span>
              {t("legal.backHome")}
            </Link>
          </div>
        </div>
      </main>

      <FooterSection />
    </div>
  );
}
