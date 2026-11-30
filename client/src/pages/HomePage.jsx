import React from "react";
import { Link } from "react-router-dom";
import Hero from "../features/home/Hero";
import SignedInHome from "../features/home/SignedInHome";
import ServiceGrid from "../features/home/ServiceGrid";
import PartnerMarquee from "../components/ui/PartnerMarquee";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import { useProfile } from "../contexts/ProfileContext";
import { useAuth } from "../contexts/AuthContext";
import { useT } from "../i18n";

function MemberHomeFallback({ error, onRetry }) {
  const t = useT();
  return (
    <section
      aria-labelledby="member-home-fallback-title"
      className="border-b border-slate-200 bg-gradient-to-br from-sky-50 via-white to-white"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        {error ? (
          <div role="alert" className="max-w-xl rounded-2xl border border-red-200 bg-red-50 p-5">
            <h1 id="member-home-fallback-title" className="text-lg font-bold text-red-900">
              {t("public.home.loadErrorTitle", "We couldn't load your account overview")}
            </h1>
            <p className="mt-1 text-sm text-red-800">
              {t(
                "public.home.loadErrorBody",
                "Your session is active. Retry the overview, or open your dashboard directly.",
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex min-h-11 items-center rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800"
              >
                {t("common.retry")}
              </button>
              <Link
                to="/dashboard"
                className="inline-flex min-h-11 items-center rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100"
              >
                {t("home.openDashboard")}
              </Link>
            </div>
          </div>
        ) : (
          <div role="status" aria-live="polite" className="max-w-3xl">
            <span className="sr-only">
              {t("public.home.loadingOverview", "Loading your account overview…")}
            </span>
            <div className="h-6 w-40 animate-pulse rounded bg-slate-200" />
            <div className="mt-4 h-10 w-2/3 animate-pulse rounded bg-slate-200" />
            <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-slate-200" />
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="h-20 animate-pulse rounded-2xl bg-slate-100" />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const HomePage = () => {
  const { profile, error, fetchProfile } = useProfile();
  const { isAuthenticated } = useAuth();
  const memberView = Boolean(profile) || isAuthenticated;

  return (
    <div className="min-h-screen bg-white text-left selection:bg-sky-200/60">
      <NavigationBar />
      <main id="main-content" className="scroll-mt-16 lg:scroll-mt-20">
        {memberView ? (
          profile ? (
            <SignedInHome />
          ) : (
            <MemberHomeFallback error={error} onRetry={fetchProfile} />
          )
        ) : (
          <>
            <Hero />
            <PartnerMarquee />
          </>
        )}
        <ServiceGrid signedIn={memberView} />
      </main>
      <FooterSection />
    </div>
  );
};

export default HomePage;
