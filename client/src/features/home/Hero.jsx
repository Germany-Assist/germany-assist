import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Circle, LockKeyhole } from "lucide-react";

const EXAMPLE_STEPS = [
  {
    label: "Find a verified specialist",
    state: "Done",
    tone: "text-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400",
    icon: "done",
  },
  {
    label: "Choose and book a service",
    state: "In progress",
    tone: "text-sky-800 bg-sky-100 dark:bg-sky-500/20 dark:text-sky-300",
    icon: "current",
  },
  {
    label: "Track your order to completion",
    state: "Next",
    tone: "text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300",
    icon: "upcoming",
  },
];

export default function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-gradient-to-b from-sky-50 via-white to-white dark:from-slate-900 dark:via-slate-950 dark:to-slate-950"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:py-24">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-widest text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
            <span
              className="h-1.5 w-1.5 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            Relocation marketplace
          </p>

          <h1
            id="hero-title"
            className="mt-6 max-w-xl text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white"
          >
            Find the right specialist for your{" "}
            <span className="bg-gradient-to-r from-sky-700 to-sky-500 bg-clip-text text-transparent dark:from-sky-400 dark:to-sky-300">
              move to Germany.
            </span>
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            Compare verified providers for visas, housing, jobs, and the
            paperwork in between. Clear services, prices in euros, and support
            at every step.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/services"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-sky-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              Explore services
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/signup"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Get started free
            </Link>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md lg:max-w-lg" aria-hidden="true">
          <div className="absolute -inset-6 rounded-[2rem] bg-sky-100/60 blur-2xl dark:bg-sky-500/10" />
          <div className="relative glass-card p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  Example plan
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                  Your relocation plan
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                On track
              </span>
            </div>

            <ul className="mt-6 space-y-3">
              {EXAMPLE_STEPS.map((step) => (
                <li
                  key={step.label}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/80"
                >
                  {step.icon === "done" ? (
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className={`h-5 w-5 shrink-0 ${
                        step.icon === "current"
                          ? "text-sky-700 dark:text-sky-400"
                          : "text-slate-300 dark:text-slate-600"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span className="flex-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                    {step.label}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${step.tone}`}
                  >
                    {step.state}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex items-center gap-2 border-t border-slate-200 pt-4 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-400">
              <LockKeyhole className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Escrow-protected payments
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
