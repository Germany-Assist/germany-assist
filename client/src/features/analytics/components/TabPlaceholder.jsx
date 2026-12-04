import React from "react";
import { useT } from "../../../i18n";

export default function TabPlaceholder({ titleKey, title, from, to }) {
  const t = useT();
  return (
    <section className="rounded-2xl border border-dashed border-paper-line bg-white p-8 text-center">
      <h2 className="text-lg font-semibold text-ink-950">
        {t(titleKey, title)}
      </h2>
      <p className="mt-2 text-sm text-ink-500">
        {t("analytics.common.placeholder", "This panel is being connected to live data.")}
      </p>
      <p className="mt-1 text-xs text-ink-400">
        {from} → {to}
      </p>
    </section>
  );
}
