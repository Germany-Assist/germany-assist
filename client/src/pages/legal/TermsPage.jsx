import React from "react";
import { Link } from "react-router-dom";
import NavigationBar from "../../components/ui/NavigationBar";
import FooterSection from "../../components/ui/FooterSection";
import { useLanguage } from "../../i18n";

const LAST_UPDATED = "16 December 2026";

const SECTIONS = [
  ["who-we-are", "public.legal.terms.whoWeAre.title", "1. Who we are"],
  ["scope", "public.legal.terms.scope.title", "2. Scope of these Terms"],
  [
    "accounts",
    "public.legal.terms.accounts.title",
    "3. Accounts and eligibility",
  ],
  [
    "marketplace",
    "public.legal.terms.marketplace.title",
    "4. Our role in the marketplace",
  ],
  [
    "providers",
    "public.legal.terms.providers.title",
    "5. Provider obligations",
  ],
  [
    "acceptable-use",
    "public.legal.terms.acceptableUse.title",
    "6. Acceptable use",
  ],
  [
    "payments",
    "public.legal.terms.payments.title",
    "7. Payments, fees and escrow",
  ],
  [
    "content",
    "public.legal.terms.content.title",
    "8. Content and intellectual property",
  ],
  ["liability", "public.legal.terms.liability.title", "9. Liability"],
  [
    "termination",
    "public.legal.terms.termination.title",
    "10. Suspension and termination",
  ],
  ["changes", "public.legal.terms.changes.title", "11. Changes to these Terms"],
  ["law", "public.legal.terms.law.title", "12. Governing law and contact"],
];

const PLACEHOLDER_PATTERN = /(\[[^\]]+\])/g;

function withPlaceholders(text) {
  return String(text)
    .split(PLACEHOLDER_PATTERN)
    .map((part, index) =>
      /^\[[^\]]+\]$/.test(part) ? <strong key={index}>{part}</strong> : part,
    );
}

export default function TermsPage() {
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
        <h1 className="display-lg mb-5">{t("legal.terms.title")}</h1>
        <p className="mb-8 text-[15px] leading-relaxed text-ink-600">
          {t("legal.terms.intro")}
        </p>

        <nav
          aria-label={t("legal.onThisPage")}
          className="mb-10 rounded-xl border border-paper-line bg-paper-subtle p-5"
        >
          <h2 className="mb-2 text-sm font-semibold text-ink-950">
            {t("legal.onThisPage")}
          </h2>
          <ul className="grid gap-1 sm:grid-cols-2">
            {SECTIONS.map(([id, key, fallback]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="flex min-h-11 items-center text-sm text-[rgb(var(--ink-900))] underline-offset-2 hover:underline "
                >
                  {t(key, fallback)}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <article className="space-y-8 text-[15px] leading-relaxed text-ink-600">
          <section id="who-we-are" aria-labelledby="who-we-are-h">
            <h2
              id="who-we-are-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t("public.legal.terms.whoWeAre.title", "1. Who we are")}
            </h2>
            <p>
              {withPlaceholders(
                t(
                  "public.legal.terms.whoWeAre.p1a",
                  "Germany Assist is operated by [Company name], [Address], [Country] (“Germany Assist”, “we”, “us”). You can contact us at [Contact email] or [Phone]. Company registration and VAT details are listed in the ",
                ),
              )}
              <Link
                to="/legal/imprint"
                className="text-[rgb(var(--ink-900))] underline underline-offset-2 "
              >
                {t("footer.imprint")}
              </Link>
              {t("public.legal.terms.whoWeAre.p1b", ".")}
            </p>
          </section>

          <section id="scope" aria-labelledby="scope-h">
            <h2
              id="scope-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t("public.legal.terms.scope.title", "2. Scope of these Terms")}
            </h2>
            <p>
              {t(
                "public.legal.terms.scope.p1a",
                "These Terms apply to your use of the Germany Assist website, dashboards, messaging, marketplace listings and any related services (together, the “Platform”). By creating an account or using the Platform you agree to these Terms and to our ",
              )}
              <Link
                to="/legal/privacy"
                className="text-[rgb(var(--ink-900))] underline underline-offset-2 "
              >
                {t("footer.privacy")}
              </Link>
              {t(
                "public.legal.terms.scope.p1b",
                ". If you do not agree, please do not use the Platform.",
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.terms.scope.p2",
                "Additional terms may apply to specific services (for example escrow payments or provider verification). Where those terms conflict with these Terms, the specific terms take precedence.",
              )}
            </p>
          </section>

          <section id="accounts" aria-labelledby="accounts-h">
            <h2
              id="accounts-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.terms.accounts.title",
                "3. Accounts and eligibility",
              )}
            </h2>
            <p>
              {t(
                "public.legal.terms.accounts.p1",
                "You must be at least 18 years old and legally able to enter into contracts to create an account. You agree to provide accurate information, keep your login credentials secure, and tell us promptly about any unauthorised use. You are responsible for activity carried out through your account.",
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.terms.accounts.p2",
                "Accounts are personal. Provider accounts may only be used by the named professional or organisation and may not be sold or transferred without our written consent.",
              )}
            </p>
          </section>

          <section id="marketplace" aria-labelledby="marketplace-h">
            <h2
              id="marketplace-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.terms.marketplace.title",
                "4. Our role in the marketplace",
              )}
            </h2>
            <p>
              {t(
                "public.legal.terms.marketplace.p1",
                "Germany Assist provides a platform that helps individuals find and book relocation-related services offered by independent professionals and companies. Unless expressly stated otherwise, we are not the provider of those services and we do not act as an employment agency, law firm, tax adviser or immigration adviser.",
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.terms.marketplace.p2",
                "Contracts for services are concluded directly between the customer and the provider. Providers are solely responsible for the services they offer, for their qualifications and for compliance with the law applicable to them.",
              )}
            </p>
          </section>

          <section id="providers" aria-labelledby="providers-h">
            <h2
              id="providers-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.terms.providers.title",
                "5. Provider obligations",
              )}
            </h2>
            <p>
              {t(
                "public.legal.terms.providers.p1",
                "Providers must hold all licences, registrations and insurances required for their services, describe their services honestly, and only upload documents they are entitled to share. Verification badges indicate that we have reviewed the documents supplied to us. They are not a guarantee of quality and do not replace your own checks.",
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.terms.providers.p2",
                "Providers must not publish misleading prices, discriminate unlawfully, or offer services that are illegal in Germany or in the customer’s country of residence. We may request additional evidence and may remove listings that do not meet these requirements.",
              )}
            </p>
          </section>

          <section id="acceptable-use" aria-labelledby="acceptable-use-h">
            <h2
              id="acceptable-use-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t("public.legal.terms.acceptableUse.title", "6. Acceptable use")}
            </h2>
            <p>
              {t("public.legal.terms.acceptableUse.intro", "You agree not to:")}
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>
                {t(
                  "public.legal.terms.acceptableUse.item1",
                  "break the law or infringe the rights of others;",
                )}
              </li>
              <li>
                {t(
                  "public.legal.terms.acceptableUse.item2",
                  "harass, threaten, defraud or discriminate against other users;",
                )}
              </li>
              <li>
                {t(
                  "public.legal.terms.acceptableUse.item3",
                  "upload malware, attempt to access accounts or data you do not own, or interfere with the Platform’s operation;",
                )}
              </li>
              <li>
                {t(
                  "public.legal.terms.acceptableUse.item4",
                  "move communication or payment outside the Platform in order to avoid fees, escrow or safety checks;",
                )}
              </li>
              <li>
                {t(
                  "public.legal.terms.acceptableUse.item5",
                  "scrape, resell or misrepresent Platform content or verification badges.",
                )}
              </li>
            </ul>
            <p className="mt-3">
              {t(
                "public.legal.terms.acceptableUse.p1",
                "“Internal Communication Only” means that messages sent through the Platform must stay on the Platform so that both sides have a record and escrow protection can apply.",
              )}
            </p>
          </section>

          <section id="payments" aria-labelledby="payments-h">
            <h2
              id="payments-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.terms.payments.title",
                "7. Payments, fees and escrow",
              )}
            </h2>
            <p>
              {t(
                "public.legal.terms.payments.p1",
                "Prices, fees and payment methods are shown before you confirm an order. Where escrow is offered, the customer pays through Germany Assist's payment provider and Germany Assist holds the funds until they are released to the provider after the agreed milestone or service is confirmed, or refunded to the customer under these Terms and the dispute process. Payment processing may be carried out by regulated third-party providers.",
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.terms.payments.p2",
                "Cancellations, refunds and disputes are governed by the terms shown at checkout and by mandatory consumer law. Nothing in these Terms limits statutory rights that cannot be waived.",
              )}
            </p>
          </section>

          <section id="content" aria-labelledby="content-h">
            <h2
              id="content-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.terms.content.title",
                "8. Content and intellectual property",
              )}
            </h2>
            <p>
              {t(
                "public.legal.terms.content.p1",
                "You keep ownership of the content you upload. You grant us a non-exclusive, worldwide licence to host, display and process that content for the purpose of operating the Platform. You confirm that you have the rights needed to grant this licence.",
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.terms.content.p2",
                "The Germany Assist name, logo, design and software are protected by intellectual property rights and may not be used without our prior written permission.",
              )}
            </p>
          </section>

          <section id="liability" aria-labelledby="liability-h">
            <h2
              id="liability-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t("public.legal.terms.liability.title", "9. Liability")}
            </h2>
            <p>
              {t(
                "public.legal.terms.liability.p1",
                "We provide the Platform with reasonable care but do not guarantee that it will always be available or error-free. To the extent permitted by law, we are not liable for indirect or consequential loss, or for the acts and omissions of providers and customers.",
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.terms.liability.p2",
                "Nothing in these Terms excludes or limits liability for death or personal injury caused by negligence, for fraud, or for any other liability that cannot be excluded under applicable law.",
              )}
            </p>
          </section>

          <section id="termination" aria-labelledby="termination-h">
            <h2
              id="termination-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.terms.termination.title",
                "10. Suspension and termination",
              )}
            </h2>
            <p>
              {t(
                "public.legal.terms.termination.p1",
                "You may close your account at any time. We may suspend or terminate access if you breach these Terms, if required by law, or to protect other users. Where reasonable, we will give notice and an opportunity to respond. Provisions that by their nature should survive termination (for example payment obligations and liability rules) continue to apply.",
              )}
            </p>
          </section>

          <section id="changes" aria-labelledby="changes-h">
            <h2
              id="changes-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.terms.changes.title",
                "11. Changes to these Terms",
              )}
            </h2>
            <p>
              {t(
                "public.legal.terms.changes.p1",
                "We may update these Terms to reflect changes in the Platform or in the law. We will publish the updated version with a new “Last updated” date and, where the changes are material, notify you in advance. Continued use after the effective date means you accept the updated Terms.",
              )}
            </p>
          </section>

          <section id="law" aria-labelledby="law-h">
            <h2
              id="law-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.terms.law.title",
                "12. Governing law and contact",
              )}
            </h2>
            <p>
              {withPlaceholders(
                t(
                  "public.legal.terms.law.p1",
                  "These Terms are governed by the laws of the Federal Republic of Germany, without prejudice to mandatory consumer protections in your country of residence. The place of jurisdiction is [Place of jurisdiction], unless the law requires otherwise.",
                ),
              )}
            </p>
            <p className="mt-3">
              {withPlaceholders(
                t(
                  "public.legal.terms.law.p2",
                  "Questions about these Terms? Write to [Contact email].",
                ),
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.terms.law.p3a",
                "The European Commission provides an online dispute resolution platform for consumers: ",
              )}
              <a
                href="https://ec.europa.eu/consumers/odr"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[rgb(var(--ink-900))] underline underline-offset-2 "
              >
                ec.europa.eu/consumers/odr
              </a>
              {t(
                "public.legal.terms.law.p3b",
                ". We are not obliged and generally not willing to participate in dispute resolution proceedings before a consumer arbitration board.",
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
          <Link
            to="/"
            className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-[rgb(var(--ink-900))] underline-offset-2 hover:underline "
          >
            <span aria-hidden="true" className="mr-1.5">
              ←
            </span>
            {t("legal.backHome")}
          </Link>
        </div>
      </main>

      <FooterSection />
    </div>
  );
}
