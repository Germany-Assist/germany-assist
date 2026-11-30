import React from "react";
import { Link } from "react-router-dom";
import NavigationBar from "../../components/ui/NavigationBar";
import FooterSection from "../../components/ui/FooterSection";
import { useLanguage } from "../../i18n";

const LAST_UPDATED = "30 November 2026";

const SECTIONS = [
  ["who-we-are", "1. Who we are"],
  ["scope", "2. Scope of these Terms"],
  ["accounts", "3. Accounts and eligibility"],
  ["marketplace", "4. Our role in the marketplace"],
  ["providers", "5. Provider obligations"],
  ["acceptable-use", "6. Acceptable use"],
  ["payments", "7. Payments, fees and escrow"],
  ["content", "8. Content and intellectual property"],
  ["liability", "9. Liability"],
  ["termination", "10. Suspension and termination"],
  ["changes", "11. Changes to these Terms"],
  ["law", "12. Governing law and contact"],
];

export default function TermsPage() {
  const { language, t } = useLanguage();

  return (
    <div className="min-h-screen bg-light-950 dark:bg-dark-950 text-slate-800 dark:text-slate-200 transition-colors">
      <a
        href="#legal-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-[#024CEE] focus:shadow-lg dark:focus:bg-slate-900 dark:focus:text-sky-300"
      >
        {t("common.skipToContent")}
      </a>

      <NavigationBar />

      <main
        id="legal-main"
        className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16"
      >
        <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <p className="mb-1 font-bold uppercase tracking-wide">
            {t("legal.templateTitle")}
          </p>
          <p>{t("legal.templateNotice")}</p>
        </div>

        {language !== "en" && (
          <p className="mb-6 rounded-xl border border-slate-300 bg-white/70 p-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-white/5 dark:text-slate-300">
            {t("legal.translationPending")}
          </p>
        )}

        <p className="mb-2 text-xs font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
          {t("legal.lastUpdated")}: {LAST_UPDATED}
        </p>
        <h1 className="mb-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {t("legal.terms.title")}
        </h1>
        <p className="mb-8 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {t("legal.terms.intro")}
        </p>

        <nav
          aria-label={t("legal.onThisPage")}
          className="mb-10 rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-slate-700 dark:bg-white/5"
        >
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-900 dark:text-white">
            {t("legal.onThisPage")}
          </h2>
          <ul className="grid gap-1 sm:grid-cols-2">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="flex min-h-11 items-center text-sm text-[#024CEE] underline-offset-2 hover:underline dark:text-sky-300"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <article className="space-y-8 text-[0.95rem] leading-relaxed text-slate-700 dark:text-slate-300">
          <section id="who-we-are" aria-labelledby="who-we-are-h">
            <h2 id="who-we-are-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              1. Who we are
            </h2>
            <p>
              Germany Assist is operated by <strong>[Company name]</strong>,{" "}
              <strong>[Address]</strong>, <strong>[Country]</strong>{" "}
              (&ldquo;Germany Assist&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;).
              You can contact us at <strong>[Contact email]</strong> or{" "}
              <strong>[Phone]</strong>. Company registration and VAT details are
              listed in the{" "}
              <Link
                to="/legal/imprint"
                className="text-[#024CEE] underline underline-offset-2 dark:text-sky-300"
              >
                Imprint
              </Link>
              .
            </p>
          </section>

          <section id="scope" aria-labelledby="scope-h">
            <h2 id="scope-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              2. Scope of these Terms
            </h2>
            <p>
              These Terms apply to your use of the Germany Assist website,
              dashboards, messaging, marketplace listings and any related
              services (together, the &ldquo;Platform&rdquo;). By creating an
              account or using the Platform you agree to these Terms and to our{" "}
              <Link
                to="/legal/privacy"
                className="text-[#024CEE] underline underline-offset-2 dark:text-sky-300"
              >
                Privacy Policy
              </Link>
              . If you do not agree, please do not use the Platform.
            </p>
            <p className="mt-3">
              Additional terms may apply to specific services (for example
              escrow payments or provider verification). Where those terms
              conflict with these Terms, the specific terms take precedence.
            </p>
          </section>

          <section id="accounts" aria-labelledby="accounts-h">
            <h2 id="accounts-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              3. Accounts and eligibility
            </h2>
            <p>
              You must be at least 18 years old and legally able to enter into
              contracts to create an account. You agree to provide accurate
              information, keep your login credentials secure, and tell us
              promptly about any unauthorised use. You are responsible for
              activity carried out through your account.
            </p>
            <p className="mt-3">
              Accounts are personal. Provider accounts may only be used by the
              named professional or organisation and may not be sold or
              transferred without our written consent.
            </p>
          </section>

          <section id="marketplace" aria-labelledby="marketplace-h">
            <h2 id="marketplace-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              4. Our role in the marketplace
            </h2>
            <p>
              Germany Assist provides a platform that helps individuals find and
              book relocation-related services offered by independent
              professionals and companies. Unless expressly stated otherwise, we
              are not the provider of those services and we do not act as an
              employment agency, law firm, tax adviser or immigration adviser.
            </p>
            <p className="mt-3">
              Contracts for services are concluded directly between the customer
              and the provider. Providers are solely responsible for the
              services they offer, for their qualifications and for compliance
              with the law applicable to them.
            </p>
          </section>

          <section id="providers" aria-labelledby="providers-h">
            <h2 id="providers-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              5. Provider obligations
            </h2>
            <p>
              Providers must hold all licences, registrations and insurances
              required for their services, describe their services honestly, and
              only upload documents they are entitled to share. Verification
              badges indicate that we have reviewed the documents supplied to
              us. They are not a guarantee of quality and do not replace your
              own checks.
            </p>
            <p className="mt-3">
              Providers must not publish misleading prices, discriminate
              unlawfully, or offer services that are illegal in Germany or in
              the customer&rsquo;s country of residence. We may request
              additional evidence and may remove listings that do not meet
              these requirements.
            </p>
          </section>

          <section id="acceptable-use" aria-labelledby="acceptable-use-h">
            <h2 id="acceptable-use-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              6. Acceptable use
            </h2>
            <p>You agree not to:</p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>break the law or infringe the rights of others;</li>
              <li>
                harass, threaten, defraud or discriminate against other users;
              </li>
              <li>
                upload malware, attempt to access accounts or data you do not
                own, or interfere with the Platform&rsquo;s operation;
              </li>
              <li>
                move communication or payment outside the Platform in order to
                avoid fees, escrow or safety checks;
              </li>
              <li>
                scrape, resell or misrepresent Platform content or verification
                badges.
              </li>
            </ul>
            <p className="mt-3">
              &ldquo;Internal Communication Only&rdquo; means that messages sent
              through the Platform must stay on the Platform so that both sides
              have a record and escrow protection can apply.
            </p>
          </section>

          <section id="payments" aria-labelledby="payments-h">
            <h2 id="payments-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              7. Payments, fees and escrow
            </h2>
            <p>
              Prices, fees and payment methods are shown before you confirm an
              order. Where escrow is offered, the customer pays into a
              segregated payment account and funds are released to the provider
              after the agreed milestone or service is confirmed. Payment
              processing may be carried out by regulated third-party providers.
            </p>
            <p className="mt-3">
              Cancellations, refunds and disputes are governed by the terms
              shown at checkout and by mandatory consumer law. Nothing in these
              Terms limits statutory rights that cannot be waived.
            </p>
          </section>

          <section id="content" aria-labelledby="content-h">
            <h2 id="content-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              8. Content and intellectual property
            </h2>
            <p>
              You keep ownership of the content you upload. You grant us a
              non-exclusive, worldwide licence to host, display and process that
              content for the purpose of operating the Platform. You confirm
              that you have the rights needed to grant this licence.
            </p>
            <p className="mt-3">
              The Germany Assist name, logo, design and software are protected by
              intellectual property rights and may not be used without our prior
              written permission.
            </p>
          </section>

          <section id="liability" aria-labelledby="liability-h">
            <h2 id="liability-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              9. Liability
            </h2>
            <p>
              We provide the Platform with reasonable care but do not guarantee
              that it will always be available or error-free. To the extent
              permitted by law, we are not liable for indirect or consequential
              loss, or for the acts and omissions of providers and customers.
            </p>
            <p className="mt-3">
              Nothing in these Terms excludes or limits liability for death or
              personal injury caused by negligence, for fraud, or for any other
              liability that cannot be excluded under applicable law.
            </p>
          </section>

          <section id="termination" aria-labelledby="termination-h">
            <h2 id="termination-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              10. Suspension and termination
            </h2>
            <p>
              You may close your account at any time. We may suspend or terminate
              access if you breach these Terms, if required by law, or to protect
              other users. Where reasonable, we will give notice and an
              opportunity to respond. Provisions that by their nature should
              survive termination (for example payment obligations and liability
              rules) continue to apply.
            </p>
          </section>

          <section id="changes" aria-labelledby="changes-h">
            <h2 id="changes-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              11. Changes to these Terms
            </h2>
            <p>
              We may update these Terms to reflect changes in the Platform or in
              the law. We will publish the updated version with a new
              &ldquo;Last updated&rdquo; date and, where the changes are
              material, notify you in advance. Continued use after the effective
              date means you accept the updated Terms.
            </p>
          </section>

          <section id="law" aria-labelledby="law-h">
            <h2 id="law-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              12. Governing law and contact
            </h2>
            <p>
              These Terms are governed by the laws of the Federal Republic of
              Germany, without prejudice to mandatory consumer protections in
              your country of residence. The place of jurisdiction is{" "}
              <strong>[Place of jurisdiction]</strong>, unless the law requires
              otherwise.
            </p>
            <p className="mt-3">
              Questions about these Terms? Write to{" "}
              <strong>[Contact email]</strong>.
            </p>
            <p className="mt-3">
              The European Commission provides an online dispute resolution
              platform for consumers:{" "}
              <a
                href="https://ec.europa.eu/consumers/odr"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#024CEE] underline underline-offset-2 dark:text-sky-300"
              >
                ec.europa.eu/consumers/odr
              </a>
              . We are not obliged and generally not willing to participate in
              dispute resolution proceedings before a consumer arbitration
              board.
            </p>
          </section>
        </article>

        <div className="mt-12 rounded-2xl border border-slate-200 bg-white/70 p-5 dark:border-slate-700 dark:bg-white/5">
          <h2 className="mb-2 text-base font-bold text-slate-900 dark:text-white">
            {t("legal.questions")}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t("legal.contactPlaceholder")}
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-[#024CEE] underline-offset-2 hover:underline dark:text-sky-300"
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
