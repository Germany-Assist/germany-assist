import React from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Hero from "../features/home/Hero";
import SignedInHome from "../features/home/SignedInHome";
import ClientServicesSection from "../features/home/ClientServicesSection";
import DiscoverSection from "../features/home/DiscoverSection";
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
      className="border-b border-paper-line bg-paper-subtle"
    >
      <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 sm:py-16">
        {error ? (
          <div
            role="alert"
            className="max-w-xl rounded-xl border border-red-200 bg-red-50 p-5"
          >
            <h1
              id="member-home-fallback-title"
              className="text-lg font-medium text-red-900"
            >
              {t(
                "public.home.loadErrorTitle",
                "We couldn't load your account overview",
              )}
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
                className="btn bg-red-700 px-4 text-white hover:bg-red-800"
              >
                {t("common.retry")}
              </button>
              <Link
                to="/dashboard"
                className="btn border border-red-200 bg-white px-4 text-red-800 hover:bg-red-100"
              >
                {t("home.openDashboard")}
              </Link>
            </div>
          </div>
        ) : (
          <div role="status" aria-live="polite" className="max-w-3xl">
            <span className="sr-only">
              {t(
                "public.home.loadingOverview",
                "Loading your account overview…",
              )}
            </span>
            <div className="h-6 w-40 animate-pulse rounded bg-ink-100" />
            <div className="mt-4 h-10 w-2/3 animate-pulse rounded bg-ink-100" />
            <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-ink-100" />
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-20 animate-pulse rounded-xl border border-paper-line bg-white"
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];
const ADMIN_ROLES = ["admin", "super_admin"];

const HomePage = () => {
  const { profile, error, fetchProfile } = useProfile();
  const { isAuthenticated } = useAuth();
  const t = useT();
  const location = useLocation();
  const rawFrom = location.pathname === "/" ? location.state?.from : null;
  const backTarget =
    typeof rawFrom === "string" && rawFrom.startsWith("/dashboard")
      ? rawFrom
      : null;
  const backLabel = backTarget?.startsWith("/dashboard/profile")
    ? t("home.backToProfile", "Back to profile")
    : t("home.backToDashboard", "Back to dashboard");
  const memberView = Boolean(profile) || isAuthenticated;
  const isClient = profile?.role === "client";
  // Providers and admins work from their own listings; the public catalogue
  // is for guests and clients who are still choosing a service.
  const hideCatalogue =
    PROVIDER_ROLES.includes(profile?.role) ||
    ADMIN_ROLES.includes(profile?.role);
  const showCatalogue = memberView ? Boolean(profile) && !hideCatalogue : true;

  return (
    <div className="min-h-screen bg-paper text-left selection:bg-ink-200/60">
      <NavigationBar />
      <main id="main-content" className="scroll-mt-16 lg:scroll-mt-20">
        {backTarget && (
          <div className="border-b border-paper-line bg-paper-subtle">
            <div className="mx-auto flex max-w-[1240px] items-center px-4 sm:px-6">
              <Link
                to={backTarget}
                className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-700 transition-colors hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                <ArrowLeft
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{backLabel}</span>
              </Link>
            </div>
          </div>
        )}
        {memberView ? (
          profile ? (
            isClient ? (
              <ClientServicesSection />
            ) : (
              <SignedInHome />
            )
          ) : (
            <MemberHomeFallback error={error} onRetry={fetchProfile} />
          )
        ) : (
          <>
            <Hero />
            <PartnerMarquee />
          </>
        )}
        {showCatalogue && <DiscoverSection signedIn={memberView} />}
      </main>
      <FooterSection />
    </div>
  );
};

export default HomePage;
