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
    titleKey: "public.about.valueVerifiedTitle",
    titleFallback: "Verified specialists",
    descriptionKey: "public.about.valueVerifiedBody",
    descriptionFallback:
      "Providers are reviewed before their services go live, so you can compare offers with confidence.",
  },
  {
    id: "pricing",
    icon: Euro,
    titleKey: "public.about.valuePricingTitle",
    titleFallback: "Clear EUR pricing",
    descriptionKey: "public.about.valuePricingBody",
    descriptionFallback:
      "Prices are shown in euros, with variants and timelines priced up front when a service offers them.",
  },
  {
    id: "support",
    icon: LifeBuoy,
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
    <div className="min-h-screen bg-white text-left transition-colors selection:bg-sky-200/60 dark:bg-slate-950 dark:selection:bg-sky-500/30">
      <NavigationBar />

      <main id="main-content" className="scroll-mt-16 lg:scroll-mt-20">
        <section className="bg-gradient-to-b from-sky-50 via-white to-white px-4 py-14 sm:px-6 sm:py-20 dark:from-slate-900 dark:via-slate-950 dark:to-slate-950">
          <div className="mx-auto max-w-4xl text-center">
            <p className="inline-flex items-center rounded-full border border-sky-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-widest text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
              {t("public.about.mission", "Our mission")}
            </p>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              {t("public.about.titleLead", "Your bridge to")}{" "}
              <span className="bg-gradient-to-r from-sky-700 to-sky-500 bg-clip-text text-transparent dark:from-sky-400 dark:to-sky-300">
                {t("public.about.titleAccent", "Germany")}
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              {t(
                "public.about.intro",
                "Germany Assist was founded by Amr, Amer, and Hadi around a simple idea: moving to Germany shouldn't feel like a maze. We bring verified providers and clear offers together so you can plan each step with confidence.",
              )}
            </p>
          </div>
        </section>

        <section
          aria-labelledby="about-values-title"
          className="border-y border-slate-200 bg-slate-50 px-4 py-14 sm:px-6 dark:border-slate-800 dark:bg-slate-900/60"
        >
          <div className="mx-auto max-w-7xl">
            <h2
              id="about-values-title"
              className="text-center text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
            >
              {t("public.about.valuesTitle", "What we focus on")}
            </h2>
            <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              {VALUES.map((value) => {
                const Icon = value.icon;
                return (
                  <li
                    key={value.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                      {t(value.titleKey, value.titleFallback)}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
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
          className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20"
        >
          <h2
            id="about-founders-title"
            className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
          >
            {t("public.about.foundersTitle", "The founders")}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {t("public.about.foundersSubtitle", "The people behind the platform.")}
          </p>

          <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {FOUNDERS.map((founder) => (
              <li
                key={founder.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <span
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-sky-100 text-sm font-bold text-sky-800 dark:bg-sky-500/20 dark:text-sky-200"
                  aria-hidden="true"
                >
                  {founder.name.charAt(0)}
                </span>
                <h3 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
                  {founder.name}
                </h3>
                <p className="mt-1 text-xs font-bold uppercase tracking-widest text-sky-800 dark:text-sky-300">
                  {t(founder.roleKey, founder.roleFallback)}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {t(founder.bioKey, founder.bioFallback)}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="px-4 pb-16 sm:px-6 sm:pb-20">
          <div className="mx-auto max-w-4xl rounded-2xl border border-sky-200 bg-sky-50 p-8 text-center sm:p-10 dark:border-sky-500/30 dark:bg-sky-500/10">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {t("public.about.startTitle", "Start your journey")}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t(
                "public.about.startBody",
                "Browse approved services from verified providers, or create a free account to save services and register for live events.",
              )}
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/services"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-sky-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
              >
                {t("home.browseServices")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/signup"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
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
