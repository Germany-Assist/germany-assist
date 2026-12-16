import React from "react";
import { CalendarCheck, LockKeyhole, ShieldCheck } from "lucide-react";
import { useT } from "../../i18n";

const TRUST_ITEMS = [
  {
    id: "reviewed",
    icon: ShieldCheck,
    number: "01",
    titleKey: "public.trust.reviewedTitle",
    titleFallback: "Reviewed services",
    descriptionKey: "public.trust.reviewedBody",
    descriptionFallback:
      "Every listed service is reviewed before it goes live.",
  },
  {
    id: "protected",
    icon: LockKeyhole,
    number: "02",
    titleKey: "public.trust.protectedTitle",
    titleFallback: "Protected payments",
    descriptionKey: "public.trust.protectedBody",
    descriptionFallback:
      "Your payment is protected until you confirm the work is delivered. If no dispute is raised, it is released after the 14-day review window.",
  },
  {
    id: "events",
    icon: CalendarCheck,
    number: "03",
    titleKey: "public.trust.eventsTitle",
    titleFallback: "Free live events",
    descriptionKey: "public.trust.eventsBody",
    descriptionFallback:
      "Join free webinars and Q&A sessions, and browse upcoming and past sessions.",
  },
];

export default function PartnerMarquee() {
  const t = useT();
  return (
    <section
      aria-labelledby="trust-strip-title"
      className="border-y border-paper-line bg-paper-subtle px-4 sm:px-6"
    >
      <div className="mx-auto max-w-[1240px]">
        <h2 id="trust-strip-title" className="sr-only">
          {t("public.trust.title", "Why people trust Germany Assist")}
        </h2>
        <ul className="grid grid-cols-1 divide-y divide-paper-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {TRUST_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.id}
                className="flex items-start gap-4 py-7 sm:px-7 sm:first:pl-0 sm:last:pr-0"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-200 bg-brand-50 text-brand-700">
                  <Icon
                    className="h-4 w-4"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>
                <span className="min-w-0">
                  <span className="flex items-baseline gap-2">
                    <span className="font-sans text-xs font-semibold tabular-nums text-brand-800">
                      {item.number}
                    </span>
                    <span className="block text-[15px] font-semibold text-ink-950">
                      {t(item.titleKey, item.titleFallback)}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-ink-600">
                    {t(item.descriptionKey, item.descriptionFallback)}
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
