import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Link2, Loader2 } from "lucide-react";
import { validateReferralCode } from "../api/affiliatePortalApi";
import { useT } from "../i18n";

/**
 * /r/:code — referral landing (ADR 0014 D2). Validates the code against the
 * server, which sets the first-touch ga_ref cookie (30 days, first touch
 * wins), then redirects to client signup. Invalid codes get an honest error
 * page instead of a silent redirect.
 */
export default function ReferralLandingPage() {
  const t = useT();
  const { code } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, valid: false });
  const requestedRef = useRef("");

  useEffect(() => {
    if (requestedRef.current === code) return;
    requestedRef.current = code;
    let mounted = true;
    validateReferralCode(code)
      .then((result) => {
        if (!mounted) return;
        if (result?.valid) {
          // Cookie is set by the server response; continue to client signup.
          navigate("/signup/client", { replace: true });
        } else {
          setState({ loading: false, valid: false });
        }
      })
      .catch(() => {
        if (mounted) setState({ loading: false, valid: false });
      });
    return () => {
      mounted = false;
    };
  }, [code, navigate]);

  if (state.loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4 font-sans text-ink-900">
        <p className="inline-flex items-center gap-2 text-sm text-ink-600" role="status">
          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          {t("affiliate.referral.checking")}
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-10 font-sans text-ink-900">
      <div className="w-full max-w-[460px] rounded-2xl border border-paper-line bg-white p-7 sm:p-9">
        <div className="font-sans text-xs font-semibold tracking-[0.01em] text-brand-800">
          Germany Assist
        </div>
        <div className="mt-6 inline-flex h-11 w-11 items-center justify-center rounded-full bg-paper-subtle text-ink-700">
          <Link2 size={19} aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-[34px] leading-[1.04] tracking-[-0.01em] text-ink-950">
          {t("affiliate.referral.invalidTitle")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-600">
          {t("affiliate.referral.invalidBody")}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/services" className="btn-primary">
            {t("affiliate.referral.browseServices")}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link to="/signin" className="btn-secondary">
            {t("affiliate.referral.signIn")}
          </Link>
        </div>
      </div>
    </main>
  );
}
