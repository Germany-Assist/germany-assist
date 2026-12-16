import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Circle, ShieldCheck } from "lucide-react";
import { useT } from "../../i18n";

const EXAMPLE_STEPS = [
  {
    id: "find",
    labelKey: "public.hero.stepFind",
    labelFallback: "Find a verified specialist",
    stateKey: "public.hero.stateDone",
    stateFallback: "Done",
    state: "done",
  },
  {
    id: "choose",
    labelKey: "public.hero.stepChoose",
    labelFallback: "Choose and book a service",
    stateKey: "public.hero.stateInProgress",
    stateFallback: "In progress",
    state: "current",
  },
  {
    id: "track",
    labelKey: "public.hero.stepTrack",
    labelFallback: "Track your order to completion",
    stateKey: "public.hero.stateNext",
    stateFallback: "Next",
    state: "upcoming",
  },
];

export default function Hero() {
  const t = useT();

  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden border-b border-paper-line bg-paper"
    >
      {/* Quiet dot grid, the only decoration in the hero. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.55]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgb(var(--ink-200)) 1px, transparent 0)",
          backgroundSize: "22px 22px",
          maskImage:
            "radial-gradient(ellipse 75% 65% at 50% 45%, rgb(var(--ink-950)) 35%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 75% 65% at 50% 45%, rgb(var(--ink-950)) 35%, transparent 100%)",
        }}
      />

      <div className="relative mx-auto grid max-w-[1240px] items-center gap-8 px-4 pb-8 pt-6 sm:gap-10 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
        <div className="animate-fade-up">
          <p className="inline-flex items-center gap-2.5 rounded-full border border-brand-200 bg-brand-50 py-1.5 pl-2 pr-4 text-[11px] font-medium uppercase tracking-[0.14em] text-brand-800">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-solid">
              <span
                className="h-1.5 w-1.5 rounded-full bg-white"
                aria-hidden="true"
              />
            </span>
            {t("public.hero.eyebrow", "Relocation marketplace")}
          </p>

          <h1
            id="hero-title"
            className="display-xl mt-4 max-w-[15ch] text-balance [font-size:clamp(2.35rem,7vw,2.9rem)] sm:mt-6 sm:[font-size:clamp(2.9rem,5.8vw,4.9rem)]"
          >
            {t("public.hero.titleLead", "Find the right specialist for your")}{" "}
            <span className="italic text-brand-700">
              {t("public.hero.titleAccent", "move to Germany.")}
            </span>
          </h1>

          <p className="mt-4 max-w-lg text-base leading-[1.65] text-ink-500 sm:mt-7 sm:text-[17px]">
            {t(
              "public.hero.subtitle",
              "Compare verified providers for visas, housing, jobs, and the paperwork in between. Clear services, prices in euros, and support at every step.",
            )}
          </p>

          <div className="mt-6 flex flex-col items-start gap-3 sm:mt-9 sm:flex-row sm:items-center">
            <Link
              to="/services"
              className="btn-primary min-h-12 px-6 text-[15px]"
            >
              {t("public.hero.explore", "Explore services")}
              <ArrowRight
                className="h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              />
            </Link>
            <Link
              to="/signup"
              className="inline-flex min-h-11 items-center px-1 text-[15px] font-medium text-brand-800 underline decoration-brand-300 underline-offset-[6px] transition-colors hover:decoration-brand-700"
            >
              {t("public.hero.getStarted", "Get started free")}
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-paper-line pt-5 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-500 sm:mt-10">
            <span>
              {t("public.hero.proofVerified", "Verified specialists")}
            </span>
            <span
              className="hidden h-3 w-px bg-paper-line sm:block"
              aria-hidden="true"
            />
            <span>{t("public.hero.proofCurrency", "Prices in EUR")}</span>
            <span
              className="hidden h-3 w-px bg-paper-line sm:block"
              aria-hidden="true"
            />
            <span>{t("public.hero.proofTracking", "Tracked orders")}</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md animate-fade-in lg:max-w-[460px]">
          <div className="relative overflow-hidden rounded-2xl border border-paper-line bg-white shadow-soft">
            <div className="flex items-center justify-between border-b border-paper-line px-4 py-3 sm:px-5 sm:py-3.5">
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full bg-ink-200"
                  aria-hidden="true"
                />
                <span
                  className="h-2 w-2 rounded-full bg-ink-200"
                  aria-hidden="true"
                />
                <span
                  className="h-2 w-2 rounded-full bg-ink-200"
                  aria-hidden="true"
                />
                <span className="ml-2 font-mono text-[11px] tracking-[0.06em] text-brand-700">
                  relocation.plan
                </span>
              </div>
              <span className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.1em] text-brand-800 sm:py-1">
                {t("public.hero.onTrack", "On track")}
              </span>
            </div>

            <div className="px-4 pb-4 pt-4 sm:px-5 sm:pb-5 sm:pt-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow">
                    {t("public.hero.examplePlan", "Example plan")}
                  </p>
                  <p className="mt-1.5 font-display text-[24px] leading-none tracking-[-0.01em] text-ink-900 sm:mt-2 sm:text-[28px]">
                    {t("public.hero.planTitle", "Your relocation plan")}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-paper-line sm:h-10 sm:w-10">
                  <ShieldCheck
                    className="h-4 w-4 text-brand-700"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div
                className="mt-4 h-1 w-full overflow-hidden rounded-full bg-ink-100 sm:mt-5"
                aria-hidden="true"
              >
                <div className="h-full w-[62%] rounded-full bg-solid" />
              </div>

              <ul className="mt-3 sm:mt-5">
                {EXAMPLE_STEPS.map((step, index) => (
                  <li
                    key={step.id}
                    className={`flex items-center gap-3 py-2.5 sm:py-3.5 ${
                      index < EXAMPLE_STEPS.length - 1
                        ? "border-b border-paper-line"
                        : ""
                    }`}
                  >
                    {step.state === "done" ? (
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-solid text-white">
                        <Check
                          className="h-3.5 w-3.5"
                          strokeWidth={2.5}
                          aria-hidden="true"
                        />
                      </span>
                    ) : (
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          step.state === "current"
                            ? "border-brand-700"
                            : "border-paper-line"
                        }`}
                      >
                        <Circle
                          className={`h-2 w-2 ${
                            step.state === "current"
                              ? "fill-brand-700 text-brand-700"
                              : "text-ink-200"
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    )}
                    <span
                      className={`flex-1 text-[13px] sm:text-sm ${
                        step.state === "upcoming"
                          ? "text-ink-500"
                          : "text-ink-800"
                      }`}
                    >
                      {t(step.labelKey, step.labelFallback)}
                    </span>
                    <span
                      className={`font-mono text-[11px] uppercase tracking-[0.1em] ${
                        step.state === "current"
                          ? "text-ink-900"
                          : "text-ink-500"
                      }`}
                    >
                      {t(step.stateKey, step.stateFallback)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 hidden items-center rounded-lg bg-paper-subtle px-3.5 py-2.5 sm:flex">
                <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-500">
                  {t(
                    "public.hero.paymentProtectedShort",
                    "Payment protected",
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-5 -left-4 hidden items-center gap-2 rounded-full border border-paper-line bg-white px-3.5 py-2 shadow-soft sm:flex">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-solid">
              <Check
                className="h-3 w-3 text-white"
                strokeWidth={3}
                aria-hidden="true"
              />
            </span>
            <span className="text-xs font-medium text-ink-800">
              {t("public.hero.verifiedBadge", "Verified specialist")}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
