import React from "react";
import { CalendarCheck, LockKeyhole, ShieldCheck } from "lucide-react";

const TRUST_ITEMS = [
  {
    icon: ShieldCheck,
    title: "Reviewed services",
    description:
      "Every listed service is reviewed before it goes live.",
  },
  {
    icon: LockKeyhole,
    title: "Escrow-protected orders",
    description:
      "Your payment is held until the agreed work is delivered.",
  },
  {
    icon: CalendarCheck,
    title: "Free live events",
    description:
      "Join free webinars and Q&A sessions, and find past events in your library.",
  },
];

export default function PartnerMarquee() {
  return (
    <section
      aria-labelledby="trust-strip-title"
      className="border-y border-slate-200 bg-slate-50 px-4 py-10 sm:px-6 dark:border-slate-800 dark:bg-slate-900/60"
    >
      <div className="mx-auto max-w-7xl">
        <h2 id="trust-strip-title" className="sr-only">
          Why people trust Germany Assist
        </h2>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {TRUST_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.title}
                className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.description}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
