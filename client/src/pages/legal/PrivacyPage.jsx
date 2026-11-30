import React from "react";
import { Link } from "react-router-dom";
import NavigationBar from "../../components/ui/NavigationBar";
import FooterSection from "../../components/ui/FooterSection";
import { useLanguage } from "../../i18n";

const LAST_UPDATED = "30 November 2026";

const SECTIONS = [
  ["controller", "1. Controller and contact"],
  ["data", "2. Data we collect"],
  ["purposes", "3. Purposes and legal bases"],
  ["recipients", "4. Recipients, hosting and processors"],
  ["transfers", "5. International transfers"],
  ["retention", "6. Retention"],
  ["rights", "7. Your rights"],
  ["cookies", "8. Cookies and tracking"],
  ["security", "9. Security"],
  ["children", "10. Children"],
  ["authority", "11. Supervisory authority and changes"],
];

export default function PrivacyPage() {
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
          {t("legal.privacy.title")}
        </h1>
        <p className="mb-8 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {t("legal.privacy.intro")}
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
          <section id="controller" aria-labelledby="controller-h">
            <h2 id="controller-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              1. Controller and contact
            </h2>
            <p>
              The controller responsible for processing your personal data under
              the EU General Data Protection Regulation (GDPR) is{" "}
              <strong>[Company name]</strong>, <strong>[Address]</strong>,{" "}
              <strong>[Country]</strong>. You can reach us at{" "}
              <strong>[Contact email]</strong> or <strong>[Phone]</strong>.
            </p>
            <p className="mt-3">
              Data protection officer (if appointed): <strong>[DPO name]</strong>,{" "}
              <strong>[DPO email]</strong>. Postal address as above.
            </p>
            <p className="mt-3">
              This policy explains how we process personal data when you visit
              the Platform, create an account, contact a provider, book a
              service, or act as a provider.
            </p>
          </section>

          <section id="data" aria-labelledby="data-h">
            <h2 id="data-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              2. Data we collect
            </h2>
            <ul className="list-disc space-y-1 pl-6">
              <li>
                <strong>Account data:</strong> name, email address, phone
                number, password (stored only as a salted hash), preferred
                language, role and login timestamps.
              </li>
              <li>
                <strong>Profile data:</strong> nationality, country of residence,
                profile photo, biography and service categories.
              </li>
              <li>
                <strong>Verification data:</strong> identity documents,
                business registration documents, proof of residence, and the
                review outcome. These documents may contain special-category
                data (for example a photograph or nationality); we process them
                only for identity and trust verification.
              </li>
              <li>
                <strong>Communications:</strong> messages sent through the
                Platform, support requests and reports. Messages are stored so
                that both parties have a record and abuse can be investigated.
              </li>
              <li>
                <strong>Transaction data:</strong> services booked, order
                amounts, payment status and payout details. Card data is handled
                by the payment provider and not stored by us.
              </li>
              <li>
                <strong>Technical data:</strong> IP address, device and browser
                information, log files, approximate location derived from IP,
                and cookie identifiers.
              </li>
            </ul>
          </section>

          <section id="purposes" aria-labelledby="purposes-h">
            <h2 id="purposes-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              3. Purposes and legal bases
            </h2>
            <p>We process personal data for the following purposes and legal bases:</p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>
                <strong>Providing the Platform and our contract</strong> —
                Art. 6(1)(b) GDPR (performance of a contract or steps prior to
                entering into one).
              </li>
              <li>
                <strong>Identity and provider verification, fraud prevention
                and platform security</strong> — Art. 6(1)(f) GDPR (legitimate
                interests in a safe marketplace) and, where required by law,
                Art. 6(1)(c) GDPR.
              </li>
              <li>
                <strong>Payments, accounting and tax records</strong> — Art.
                6(1)(b) and Art. 6(1)(c) GDPR (legal obligations).
              </li>
              <li>
                <strong>Service emails and essential notifications</strong> —
                Art. 6(1)(b) GDPR. Marketing emails are only sent with your
                consent under Art. 6(1)(a) GDPR or where permitted by law, and
                you can opt out at any time.
              </li>
              <li>
                <strong>Product analytics and improvement</strong> — Art.
                6(1)(f) GDPR, or Art. 6(1)(a) GDPR where consent is required
                (for example non-essential cookies).
              </li>
              <li>
                <strong>Legal claims and compliance</strong> — Art. 6(1)(f) and
                Art. 6(1)(c) GDPR.
              </li>
            </ul>
            <p className="mt-3">
              Where processing is based on consent, you may withdraw it at any
              time with effect for the future. Withdrawal does not affect the
              lawfulness of processing before withdrawal.
            </p>
          </section>

          <section id="recipients" aria-labelledby="recipients-h">
            <h2 id="recipients-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              4. Recipients, hosting and processors
            </h2>
            <p>
              We share personal data only where necessary. Recipients may
              include:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>
                the provider or customer you choose to interact with (for
                example your name, booking details and messages);
              </li>
              <li>
                hosting and infrastructure providers:{" "}
                <strong>[Hosting provider, location]</strong>;
              </li>
              <li>
                email delivery, analytics, error monitoring and customer support
                processors: <strong>[Processor names and purposes]</strong>;
              </li>
              <li>
                payment and escrow providers:{" "}
                <strong>[Payment provider, location]</strong>;
              </li>
              <li>
                professional advisers, auditors, courts and authorities where
                required by law.
              </li>
            </ul>
            <p className="mt-3">
              Processors act on our documented instructions under Art. 28 GDPR
              and are bound by confidentiality and security obligations. We do
              not sell personal data.
            </p>
          </section>

          <section id="transfers" aria-labelledby="transfers-h">
            <h2 id="transfers-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              5. International transfers
            </h2>
            <p>
              Some processors may be located outside the European Economic Area.
              Where that happens, we rely on an adequacy decision of the
              European Commission or on appropriate safeguards such as the EU
              Standard Contractual Clauses (Art. 46 GDPR). You can request a copy
              of the safeguards by contacting us.
            </p>
          </section>

          <section id="retention" aria-labelledby="retention-h">
            <h2 id="retention-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              6. Retention
            </h2>
            <p>
              We keep personal data only as long as necessary for the purposes
              above or as required by law:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>
                account and profile data: for the life of the account and up to{" "}
                <strong>[X months]</strong> after closure, unless a longer
                statutory period applies;
              </li>
              <li>
                identity and verification documents: <strong>[X months]</strong>{" "}
                after the verification decision, or longer where required for
                legal defence;
              </li>
              <li>
                invoices, accounting and tax records: generally 10 years under
                German commercial and tax law;
              </li>
              <li>
                messages and support records: <strong>[X months]</strong> after
                the last activity, unless needed for an open dispute;
              </li>
              <li>
                server logs: generally <strong>[X days]</strong>, unless needed
                to investigate a security incident.
              </li>
            </ul>
            <p className="mt-3">
              When data is no longer needed it is deleted or irreversibly
              anonymised.
            </p>
          </section>

          <section id="rights" aria-labelledby="rights-h">
            <h2 id="rights-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              7. Your rights
            </h2>
            <p>Under the GDPR you have the right to:</p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>access your personal data (Art. 15 GDPR);</li>
              <li>rectify inaccurate or incomplete data (Art. 16 GDPR);</li>
              <li>erase data (Art. 17 GDPR), subject to legal retention duties;</li>
              <li>restrict processing (Art. 18 GDPR);</li>
              <li>data portability (Art. 20 GDPR);</li>
              <li>object to processing based on legitimate interests (Art. 21 GDPR);</li>
              <li>
                withdraw consent at any time (Art. 7(3) GDPR), without affecting
                prior processing.
              </li>
            </ul>
            <p className="mt-3">
              To exercise a right, email <strong>[Contact email]</strong>. We may
              ask you to verify your identity. You also have the right to lodge a
              complaint with a data protection supervisory authority, in
              particular in the EU member state where you live or work or where
              the alleged infringement occurred.
            </p>
          </section>

          <section id="cookies" aria-labelledby="cookies-h">
            <h2 id="cookies-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              8. Cookies and tracking
            </h2>
            <p>
              We use strictly necessary cookies and local storage to keep you
              signed in, remember your language choice and protect forms against
              abuse. These do not require consent.
            </p>
            <p className="mt-3">
              Any non-essential cookies (for example analytics or marketing) are
              only set with your consent, which you can give or refuse in the
              cookie banner and change later in the cookie settings. Where a
              consent tool is used, it is provided by{" "}
              <strong>[Consent management provider]</strong>.
            </p>
            <p className="mt-3">
              Your browser lets you block or delete cookies. Blocking strictly
              necessary cookies may prevent sign-in from working.
            </p>
          </section>

          <section id="security" aria-labelledby="security-h">
            <h2 id="security-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              9. Security
            </h2>
            <p>
              We use appropriate technical and organisational measures under Art.
              32 GDPR, including encryption in transit, access controls, audit
              logging, restricted document access and staff confidentiality
              obligations. No system is completely secure; if a data breach is
              likely to result in a high risk to your rights, we will inform you
              and the competent authority as required by Art. 33 and 34 GDPR.
            </p>
          </section>

          <section id="children" aria-labelledby="children-h">
            <h2 id="children-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              10. Children
            </h2>
            <p>
              The Platform is intended for adults. We do not knowingly collect
              personal data from children under 18. If you believe a child has
              created an account, contact us and we will delete the data.
            </p>
          </section>

          <section id="authority" aria-labelledby="authority-h">
            <h2 id="authority-h" className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
              11. Supervisory authority and changes
            </h2>
            <p>
              Our competent supervisory authority is{" "}
              <strong>[Supervisory authority, address]</strong>. You may also
              complain to the authority in your own EU member state.
            </p>
            <p className="mt-3">
              We may update this Privacy Policy to reflect changes in our
              processing or in the law. The current version and its{" "}
              &ldquo;Last updated&rdquo; date are always available here. Where
              changes are material, we will notify you in advance.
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
          <div className="mt-4 flex flex-wrap gap-4">
            <Link
              to="/legal/terms"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[#024CEE] underline-offset-2 hover:underline dark:text-sky-300"
            >
              {t("footer.terms")}
            </Link>
            <Link
              to="/legal/imprint"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[#024CEE] underline-offset-2 hover:underline dark:text-sky-300"
            >
              {t("footer.imprint")}
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[#024CEE] underline-offset-2 hover:underline dark:text-sky-300"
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
