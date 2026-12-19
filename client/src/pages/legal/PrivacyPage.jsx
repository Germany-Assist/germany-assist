import React from "react";
import { Link } from "react-router-dom";
import NavigationBar from "../../components/ui/NavigationBar";
import FooterSection from "../../components/ui/FooterSection";
import { useLanguage } from "../../i18n";

const LAST_UPDATED = "30 November 2026";

const SECTIONS = [
  [
    "controller",
    "public.legal.privacy.controller.title",
    "1. Controller and contact",
  ],
  ["data", "public.legal.privacy.data.title", "2. Data we collect"],
  [
    "purposes",
    "public.legal.privacy.purposes.title",
    "3. Purposes and legal bases",
  ],
  [
    "recipients",
    "public.legal.privacy.recipients.title",
    "4. Recipients, hosting and processors",
  ],
  [
    "transfers",
    "public.legal.privacy.transfers.title",
    "5. International transfers",
  ],
  ["retention", "public.legal.privacy.retention.title", "6. Retention"],
  ["rights", "public.legal.privacy.rights.title", "7. Your rights"],
  ["cookies", "public.legal.privacy.cookies.title", "8. Cookies and tracking"],
  ["security", "public.legal.privacy.security.title", "9. Security"],
  ["children", "public.legal.privacy.children.title", "10. Children"],
  [
    "authority",
    "public.legal.privacy.authority.title",
    "11. Supervisory authority and changes",
  ],
];

const PLACEHOLDER_PATTERN = /(\[[^\]]+\])/g;

function withPlaceholders(text) {
  return String(text)
    .split(PLACEHOLDER_PATTERN)
    .map((part, index) =>
      /^\[[^\]]+\]$/.test(part) ? <strong key={index}>{part}</strong> : part,
    );
}

function LabelBody({ label, body }) {
  return (
    <>
      <strong>{label}</strong> {body}
    </>
  );
}

export default function PrivacyPage() {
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
        <h1 className="display-lg mb-5">{t("legal.privacy.title")}</h1>
        <p className="mb-8 text-[15px] leading-relaxed text-ink-600">
          {t("legal.privacy.intro")}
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
          <section id="controller" aria-labelledby="controller-h">
            <h2
              id="controller-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.privacy.controller.title",
                "1. Controller and contact",
              )}
            </h2>
            <p>
              {withPlaceholders(
                t(
                  "public.legal.privacy.controller.p1",
                  "The controller responsible for processing your personal data under the EU General Data Protection Regulation (GDPR) is [Company name], [Address], [Country]. You can reach us at [Contact email] or [Phone].",
                ),
              )}
            </p>
            <p className="mt-3">
              {withPlaceholders(
                t(
                  "public.legal.privacy.controller.p2",
                  "Data protection officer (if appointed): [DPO name], [DPO email]. Postal address as above.",
                ),
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.privacy.controller.p3",
                "This policy explains how we process personal data when you visit the Platform, create an account, contact a provider, book a service, or act as a provider.",
              )}
            </p>
          </section>

          <section id="data" aria-labelledby="data-h">
            <h2
              id="data-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t("public.legal.privacy.data.title", "2. Data we collect")}
            </h2>
            <ul className="list-disc space-y-1 pl-6">
              <li>
                <LabelBody
                  label={t(
                    "public.legal.privacy.data.accountLabel",
                    "Account data:",
                  )}
                  body={t(
                    "public.legal.privacy.data.accountBody",
                    "name, email address, phone number, password (stored only as a salted hash), preferred language, role and login timestamps.",
                  )}
                />
              </li>
              <li>
                <LabelBody
                  label={t(
                    "public.legal.privacy.data.profileLabel",
                    "Profile data:",
                  )}
                  body={t(
                    "public.legal.privacy.data.profileBody",
                    "nationality, country of residence, profile photo, biography and service categories.",
                  )}
                />
              </li>
              <li>
                <LabelBody
                  label={t(
                    "public.legal.privacy.data.verificationLabel",
                    "Verification data:",
                  )}
                  body={t(
                    "public.legal.privacy.data.verificationBody",
                    "identity documents, business registration documents, proof of residence, and the review outcome. These documents may contain special-category data (for example a photograph or nationality); we process them only for identity and trust verification.",
                  )}
                />
              </li>
              <li>
                <LabelBody
                  label={t(
                    "public.legal.privacy.data.communicationsLabel",
                    "Communications:",
                  )}
                  body={t(
                    "public.legal.privacy.data.communicationsBody",
                    "messages sent through the Platform, support requests and reports. Messages are stored so that both parties have a record and abuse can be investigated.",
                  )}
                />
              </li>
              <li>
                <LabelBody
                  label={t(
                    "public.legal.privacy.data.transactionLabel",
                    "Transaction data:",
                  )}
                  body={t(
                    "public.legal.privacy.data.transactionBody",
                    "services booked, order amounts, payment status and payout details. Card data is handled by the payment provider and not stored by us.",
                  )}
                />
              </li>
              <li>
                <LabelBody
                  label={t(
                    "public.legal.privacy.data.technicalLabel",
                    "Technical data:",
                  )}
                  body={t(
                    "public.legal.privacy.data.technicalBody",
                    "IP address, device and browser information, log files, approximate location derived from IP, and cookie identifiers.",
                  )}
                />
              </li>
            </ul>

            <h3
              id="employer-access-h"
              className="mt-5 mb-2 font-sans text-[16px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.privacy.data.employerTitle",
                "Employer access to opted-in profiles",
              )}
            </h3>
            <p>
              {t(
                "public.legal.privacy.data.employerP1",
                "If you turn on the \"Open to work\" setting in your profile, verified employers on the Platform can find your profile in candidate search and send you contact requests. This is always opt-in and is off by default.",
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.privacy.data.employerP2",
                "When you opt in, employers can see your name, profile photo, professional background, language levels, city, nationality, readiness and objective. Your email address and phone number are never shown to employers — all contact happens through Platform messaging, and contact details in messages are filtered automatically.",
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.privacy.data.employerP3",
                "You can turn \"Open to work\" off at any time in your profile settings; your profile is then immediately hidden from candidate search. Employers only receive your profile data on the basis of your consent, which you can withdraw at any time.",
              )}
            </p>
          </section>

          <section id="purposes" aria-labelledby="purposes-h">
            <h2
              id="purposes-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.privacy.purposes.title",
                "3. Purposes and legal bases",
              )}
            </h2>
            <p>
              {t(
                "public.legal.privacy.purposes.intro",
                "We process personal data for the following purposes and legal bases:",
              )}
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>
                <LabelBody
                  label={t(
                    "public.legal.privacy.purposes.contractLabel",
                    "Providing the Platform and our contract",
                  )}
                  body={t(
                    "public.legal.privacy.purposes.contractBody",
                    "Art. 6(1)(b) GDPR (performance of a contract or steps prior to entering into one).",
                  )}
                />
              </li>
              <li>
                <LabelBody
                  label={t(
                    "public.legal.privacy.purposes.verificationLabel",
                    "Identity and provider verification, fraud prevention and platform security",
                  )}
                  body={t(
                    "public.legal.privacy.purposes.verificationBody",
                    "Art. 6(1)(f) GDPR (legitimate interests in a safe marketplace) and, where required by law, Art. 6(1)(c) GDPR.",
                  )}
                />
              </li>
              <li>
                <LabelBody
                  label={t(
                    "public.legal.privacy.purposes.paymentsLabel",
                    "Payments, accounting and tax records",
                  )}
                  body={t(
                    "public.legal.privacy.purposes.paymentsBody",
                    "Art. 6(1)(b) and Art. 6(1)(c) GDPR (legal obligations).",
                  )}
                />
              </li>
              <li>
                <LabelBody
                  label={t(
                    "public.legal.privacy.purposes.emailsLabel",
                    "Service emails and essential notifications",
                  )}
                  body={t(
                    "public.legal.privacy.purposes.emailsBody",
                    "Art. 6(1)(b) GDPR. Marketing emails are only sent with your consent under Art. 6(1)(a) GDPR or where permitted by law, and you can opt out at any time.",
                  )}
                />
              </li>
              <li>
                <LabelBody
                  label={t(
                    "public.legal.privacy.purposes.analyticsLabel",
                    "Product analytics and improvement",
                  )}
                  body={t(
                    "public.legal.privacy.purposes.analyticsBody",
                    "Art. 6(1)(f) GDPR, or Art. 6(1)(a) GDPR where consent is required (for example non-essential cookies).",
                  )}
                />
              </li>
              <li>
                <LabelBody
                  label={t(
                    "public.legal.privacy.purposes.claimsLabel",
                    "Legal claims and compliance",
                  )}
                  body={t(
                    "public.legal.privacy.purposes.claimsBody",
                    "Art. 6(1)(f) and Art. 6(1)(c) GDPR.",
                  )}
                />
              </li>
            </ul>
            <p className="mt-3">
              {t(
                "public.legal.privacy.purposes.p1",
                "Where processing is based on consent, you may withdraw it at any time with effect for the future. Withdrawal does not affect the lawfulness of processing before withdrawal.",
              )}
            </p>
          </section>

          <section id="recipients" aria-labelledby="recipients-h">
            <h2
              id="recipients-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.privacy.recipients.title",
                "4. Recipients, hosting and processors",
              )}
            </h2>
            <p>
              {t(
                "public.legal.privacy.recipients.intro",
                "We share personal data only where necessary. Recipients may include:",
              )}
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>
                {t(
                  "public.legal.privacy.recipients.item1",
                  "the provider or customer you choose to interact with (for example your name, booking details and messages);",
                )}
              </li>
              <li>
                {withPlaceholders(
                  t(
                    "public.legal.privacy.recipients.item2",
                    "hosting and infrastructure providers: [Hosting provider, location];",
                  ),
                )}
              </li>
              <li>
                {withPlaceholders(
                  t(
                    "public.legal.privacy.recipients.item3",
                    "email delivery, analytics and customer support processors: [Processor names and purposes];",
                  ),
                )}
              </li>
              <li>
                {withPlaceholders(
                  t(
                    "public.legal.privacy.recipients.item4",
                    "payment and escrow providers: [Payment provider, location];",
                  ),
                )}
              </li>
              <li>
                {t(
                  "public.legal.privacy.recipients.item5",
                  "professional advisers, auditors, courts and authorities where required by law.",
                )}
              </li>
              <li>
                {t(
                  "public.legal.privacy.recipients.item6",
                  "error monitoring: Sentry (United States), used to diagnose and fix technical errors; request data, credentials and IP addresses are scrubbed before events are sent;",
                )}
              </li>
            </ul>
            <p className="mt-3">
              {t(
                "public.legal.privacy.recipients.p1",
                "Processors act on our documented instructions under Art. 28 GDPR and are bound by confidentiality and security obligations. We do not sell personal data.",
              )}
            </p>
          </section>

          <section id="transfers" aria-labelledby="transfers-h">
            <h2
              id="transfers-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.privacy.transfers.title",
                "5. International transfers",
              )}
            </h2>
            <p>
              {t(
                "public.legal.privacy.transfers.p1",
                "Some processors may be located outside the European Economic Area. Where that happens, we rely on an adequacy decision of the European Commission or on appropriate safeguards such as the EU Standard Contractual Clauses (Art. 46 GDPR). You can request a copy of the safeguards by contacting us.",
              )}
            </p>
          </section>

          <section id="retention" aria-labelledby="retention-h">
            <h2
              id="retention-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t("public.legal.privacy.retention.title", "6. Retention")}
            </h2>
            <p>
              {t(
                "public.legal.privacy.retention.intro",
                "We keep personal data only as long as necessary for the purposes above or as required by law:",
              )}
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>
                {withPlaceholders(
                  t(
                    "public.legal.privacy.retention.item1",
                    "account and profile data: for the life of the account and up to [X months] after closure, unless a longer statutory period applies;",
                  ),
                )}
              </li>
              <li>
                {withPlaceholders(
                  t(
                    "public.legal.privacy.retention.item2",
                    "identity and verification documents: [X months] after the verification decision, or longer where required for legal defence;",
                  ),
                )}
              </li>
              <li>
                {t(
                  "public.legal.privacy.retention.item3",
                  "invoices, accounting and tax records: generally 10 years under German commercial and tax law;",
                )}
              </li>
              <li>
                {withPlaceholders(
                  t(
                    "public.legal.privacy.retention.item4",
                    "messages and support records: [X months] after the last activity, unless needed for an open dispute;",
                  ),
                )}
              </li>
              <li>
                {withPlaceholders(
                  t(
                    "public.legal.privacy.retention.item5",
                    "server logs: generally [X days], unless needed to investigate a security incident.",
                  ),
                )}
              </li>
              <li>
                {t(
                  "public.legal.privacy.retention.item6",
                  "error-monitoring events: up to 90 days depending on the Sentry plan, and earlier when no longer needed; backup copies are deleted within 14 days after the applicable event-retention period;",
                )}
              </li>
            </ul>
            <p className="mt-3">
              {t(
                "public.legal.privacy.retention.p1",
                "When data is no longer needed it is deleted or irreversibly anonymised.",
              )}
            </p>
          </section>

          <section id="rights" aria-labelledby="rights-h">
            <h2
              id="rights-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t("public.legal.privacy.rights.title", "7. Your rights")}
            </h2>
            <p>
              {t(
                "public.legal.privacy.rights.intro",
                "Under the GDPR you have the right to:",
              )}
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              <li>
                {t(
                  "public.legal.privacy.rights.item1",
                  "access your personal data (Art. 15 GDPR);",
                )}
              </li>
              <li>
                {t(
                  "public.legal.privacy.rights.item2",
                  "rectify inaccurate or incomplete data (Art. 16 GDPR);",
                )}
              </li>
              <li>
                {t(
                  "public.legal.privacy.rights.item3",
                  "erase data (Art. 17 GDPR), subject to legal retention duties;",
                )}
              </li>
              <li>
                {t(
                  "public.legal.privacy.rights.item4",
                  "restrict processing (Art. 18 GDPR);",
                )}
              </li>
              <li>
                {t(
                  "public.legal.privacy.rights.item5",
                  "data portability (Art. 20 GDPR);",
                )}
              </li>
              <li>
                {t(
                  "public.legal.privacy.rights.item6",
                  "object to processing based on legitimate interests (Art. 21 GDPR);",
                )}
              </li>
              <li>
                {t(
                  "public.legal.privacy.rights.item7",
                  "withdraw consent at any time (Art. 7(3) GDPR), without affecting prior processing.",
                )}
              </li>
            </ul>
            <p className="mt-3">
              {withPlaceholders(
                t(
                  "public.legal.privacy.rights.p1",
                  "To exercise a right, email [Contact email]. We may ask you to verify your identity. You also have the right to lodge a complaint with a data protection supervisory authority, in particular in the EU member state where you live or work or where the alleged infringement occurred.",
                ),
              )}
            </p>
          </section>

          <section id="cookies" aria-labelledby="cookies-h">
            <h2
              id="cookies-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.privacy.cookies.title",
                "8. Cookies and tracking",
              )}
            </h2>
            <p>
              {t(
                "public.legal.privacy.cookies.p1",
                "We use strictly necessary cookies and local storage to keep you signed in, remember your language choice and protect forms against abuse. These do not require consent.",
              )}
            </p>
            <p className="mt-3">
              {withPlaceholders(
                t(
                  "public.legal.privacy.cookies.p2",
                  "Any non-essential cookies (for example analytics or marketing) are only set with your consent, which you can give or refuse in the cookie banner and change later in the cookie settings. Where a consent tool is used, it is provided by [Consent management provider].",
                ),
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.privacy.cookies.p3",
                "Your browser lets you block or delete cookies. Blocking strictly necessary cookies may prevent sign-in from working.",
              )}
            </p>
          </section>

          <section id="security" aria-labelledby="security-h">
            <h2
              id="security-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t("public.legal.privacy.security.title", "9. Security")}
            </h2>
            <p>
              {t(
                "public.legal.privacy.security.p1",
                "We use appropriate technical and organisational measures under Art. 32 GDPR, including encryption in transit, access controls, audit logging, restricted document access and staff confidentiality obligations. No system is completely secure; if a data breach is likely to result in a high risk to your rights, we will inform you and the competent authority as required by Art. 33 and 34 GDPR.",
              )}
            </p>
          </section>

          <section id="children" aria-labelledby="children-h">
            <h2
              id="children-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t("public.legal.privacy.children.title", "10. Children")}
            </h2>
            <p>
              {t(
                "public.legal.privacy.children.p1",
                "The Platform is intended for adults. We do not knowingly collect personal data from children under 18. If you believe a child has created an account, contact us and we will delete the data.",
              )}
            </p>
          </section>

          <section id="authority" aria-labelledby="authority-h">
            <h2
              id="authority-h"
              className="mb-2 font-sans text-[18px] sm:text-[20px] font-semibold tracking-[-0.01em] text-ink-950"
            >
              {t(
                "public.legal.privacy.authority.title",
                "11. Supervisory authority and changes",
              )}
            </h2>
            <p>
              {withPlaceholders(
                t(
                  "public.legal.privacy.authority.p1",
                  "Our competent supervisory authority is [Supervisory authority, address]. You may also complain to the authority in your own EU member state.",
                ),
              )}
            </p>
            <p className="mt-3">
              {t(
                "public.legal.privacy.authority.p2",
                "We may update this Privacy Policy to reflect changes in our processing or in the law. The current version and its “Last updated” date are always available here. Where changes are material, we will notify you in advance.",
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
              to="/legal/imprint"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[rgb(var(--ink-900))] underline-offset-2 hover:underline "
            >
              {t("footer.imprint")}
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
