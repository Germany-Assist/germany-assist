import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Euro, LifeBuoy, ShieldCheck } from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import { useT } from "../i18n";

const VALUES = [
  {
    id: "verified",
    icon: ShieldCheck,
    number: "01",
    titleKey: "public.about.valueVerifiedTitle",
    titleFallback: "Verified specialists",
    descriptionKey: "public.about.valueVerifiedBody",
    descriptionFallback:
      "Providers are reviewed before their services go live, so you can compare offers with confidence.",
  },
  {
    id: "pricing",
    icon: Euro,
    number: "02",
    titleKey: "public.about.valuePricingTitle",
    titleFallback: "Clear EUR pricing",
    descriptionKey: "public.about.valuePricingBody",
    descriptionFallback:
      "Prices are shown in euros, with variants and timelines priced up front when a service offers them.",
  },
  {
    id: "support",
    icon: LifeBuoy,
    number: "03",
    titleKey: "public.about.valueSupportTitle",
    titleFallback: "Support along the way",
    descriptionKey: "public.about.valueSupportBody",
    descriptionFallback:
      "From visa paperwork to housing and integration, the catalogue covers the steps around your move.",
  },
];

const FOUNDERS = [
  {
    id: "amr",
    name: "Amr",
    roleKey: "public.about.founderAmrRole",
    roleFallback: "Co-founder · Operations",
    bioKey: "public.about.founderAmrBio",
    bioFallback:
      "Bridges the gap between Middle Eastern talent and German professional standards.",
  },
  {
    id: "amer",
    name: "Amer",
    roleKey: "public.about.founderAmerRole",
    roleFallback: "Co-founder · Strategy",
    bioKey: "public.about.founderAmerBio",
    bioFallback:
      "Focuses on German labour law and the immigration frameworks around it.",
  },
  {
    id: "hadi",
    name: "Hadi",
    roleKey: "public.about.founderHadiRole",
    roleFallback: "Co-founder · Technology",
    bioKey: "public.about.founderHadiBio",
    bioFallback:
      "Builds the platform that connects people with the right providers.",
  },
];

const AboutPage = () => {
  const t = useT();
  return (
    <div className="min-h-screen bg-white text-left">
      <NavigationBar />

      <main id="main-content" className="scroll-mt-16 lg:scroll-mt-20">
        <section className="border-b border-paper-line px-4 pb-16 pt-16 sm:px-6 sm:pb-24 sm:pt-24">
          <div className="mx-auto grid max-w-[1240px] gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <p className="eyebrow">
                {t("public.about.mission", "Our mission")}
                <span className="text-ink-300" aria-hidden="true">
                  /
                </span>
                <span className="text-ink-500">Germany Assist</span>
              </p>
              <h1 className="display-xl mt-6 max-w-[12ch]">
                {t("public.about.titleLead", "Your bridge to")}{" "}
                <span className="italic text-ink-500">
                  {t("public.about.titleAccent", "Germany")}
                </span>
              </h1>
            </div>
            <p className="max-w-lg text-[16px] leading-[1.7] text-ink-500 lg:pb-2">
              {t(
                "public.about.intro",
                "Germany Assist was founded by Amr, Amer, and Hadi around a simple idea: moving to Germany shouldn't feel like a maze. We bring verified providers and clear offers together so you can plan each step with confidence.",
              )}
            </p>
          </div>
        </section>

        <section
          aria-labelledby="about-values-title"
          className="border-b border-paper-line bg-paper-subtle px-4 py-16 sm:px-6 sm:py-24"
        >
          <div className="mx-auto max-w-[1240px]">
            <div className="max-w-2xl">
              <p className="eyebrow">
                {t("public.about.valuesEyebrow", "Principles")}
                <span className="text-ink-300" aria-hidden="true">
                  /
                </span>
                <span className="text-ink-500">01 — 03</span>
              </p>
              <h2 id="about-values-title" className="display-lg mt-4">
                {t("public.about.valuesTitle", "What we focus on")}
              </h2>
            </div>

            <ul className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-paper-line bg-paper-line md:grid-cols-3">
              {VALUES.map((value) => {
                const Icon = value.icon;
                return (
                  <li key={value.id} className="bg-white p-7 sm:p-9">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-paper-line text-ink-800">
                        <Icon
                          className="h-4 w-4"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      </span>
                      <span className="font-mono text-[10px] tracking-[0.12em] text-ink-300">
                        {value.number}
                      </span>
                    </div>
                    <h3 className="mt-8 text-[17px] font-medium tracking-[-0.01em] text-ink-900">
                      {t(value.titleKey, value.titleFallback)}
                    </h3>
                    <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-500">
                      {t(value.descriptionKey, value.descriptionFallback)}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="about-founders-title"
          className="mx-auto max-w-[1240px] border-b border-paper-line px-4 py-16 sm:px-6 sm:py-24"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">
                {t("public.about.teamEyebrow", "Team")}
                <span className="text-ink-300" aria-hidden="true">
                  /
                </span>
                <span className="text-ink-500">Founders</span>
              </p>
              <h2 id="about-founders-title" className="display-lg mt-4">
                {t("public.about.foundersTitle", "The founders")}
              </h2>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-ink-500">
              {t(
                "public.about.foundersSubtitle",
                "The people behind the platform.",
              )}
            </p>
          </div>

          <ul className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6">
            {FOUNDERS.map((founder) => (
              <li key={founder.id} className="border-t border-paper-line pt-6">
                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-paper-line bg-white font-mono text-xs font-medium text-ink-700"
                    aria-hidden="true"
                  >
                    {founder.name.charAt(0)}
                  </span>
                  <div>
                    <h3 className="text-base font-medium text-ink-900">
                      {founder.name}
                    </h3>
                    <p className="meta mt-0.5 normal-case tracking-[0.08em]">
                      {t(founder.roleKey, founder.roleFallback)}
                    </p>
                  </div>
                </div>
                <p className="mt-5 text-[13.5px] leading-relaxed text-ink-500">
                  {t(founder.bioKey, founder.bioFallback)}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-[1240px] overflow-hidden rounded-2xl bg-fixed-brand px-7 py-14 text-center sm:px-12 sm:py-20">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-fixed-white/60">
              {t("public.about.startEyebrow", "Next step")}
            </p>
            <h2 className="mx-auto mt-5 max-w-[18ch] font-display text-4xl leading-[0.98] tracking-[-0.01em] text-fixed-white sm:text-6xl">
              {t("public.about.startTitle", "Start your journey")}
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-fixed-white/75">
              {t(
                "public.about.startBody",
                "Browse approved services from verified providers, or create a free account to save services and register for live events.",
              )}
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/services"
                className="btn min-h-12 bg-fixed-white px-6 text-[15px] text-fixed-brand hover:bg-fixed-white/90"
              >
                {t("home.browseServices")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/signup"
                className="inline-flex min-h-11 items-center px-1 text-[15px] font-medium text-fixed-white underline decoration-fixed-white/30 underline-offset-[6px] hover:decoration-fixed-white"
              >
                {t("public.about.getStarted", "Get started free")}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <FooterSection />
    </div>
  );
};

export default AboutPage;
