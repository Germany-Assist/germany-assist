import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Users } from "lucide-react";
import { useT } from "../i18n";

/**
 * Legacy `/join/:code` client-referral links were retired. The page stays
 * honest for anyone following an old link instead of pretending the invite
 * still works or silently creating a client account.
 */
export default function JoinPage() {
  const t = useT();

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper-subtle px-4 py-10 font-sans text-ink-900">
      <div className="w-full max-w-[460px] rounded-2xl border border-paper-line bg-white p-7 sm:p-9">
        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-500">
          Germany Assist
        </div>
        <div className="mt-6 inline-flex h-11 w-11 items-center justify-center rounded-full bg-paper-subtle text-ink-700">
          <Users size={19} aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-[34px] leading-[1.04] tracking-[-0.01em] text-ink-950">
          {t("public.join.retiredTitle")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-600">
          {t("public.join.retiredBody")}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/services" className="btn-primary">
            {t("public.join.browseServices")}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link to="/signin" className="btn-secondary">
            {t("public.join.signIn")}
          </Link>
        </div>
      </div>
    </main>
  );
}
