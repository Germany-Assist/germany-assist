import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import BrandLogo from "../ui/BrandLogo";
import { useT } from "../../i18n";

/**
 * Full-page error fallback for the app-wide ErrorBoundary.
 *
 * Deliberately minimal chrome: only the static BrandLogo header, no
 * NavigationBar/FooterSection. This fallback renders when any part of the
 * tree threw — including the nav or a context consumer — so nothing here may
 * depend on the state that failed. One statement, one explanation, one way
 * back home; no retry button (re-rendering the crashed tree just crashes
 * again) and no raw error details shown to the user.
 *
 * Both home links use `reloadDocument`: a client-side navigation would keep
 * the boundary's error state mounted (the URL would change but this page
 * would stay), so recovery must be a full document load that remounts the
 * app from a clean state.
 */
function FallbackUI() {
  const t = useT();
  return (
    <div className="min-h-screen bg-paper text-left">
      <header className="border-b border-paper-line bg-white">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center px-4 sm:px-6">
          <Link
            to="/"
            reloadDocument
            aria-label={t("common.home", "Home")}
            className="inline-flex min-h-11 items-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <BrandLogo />
          </Link>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto flex min-h-[62vh] max-w-2xl scroll-mt-16 flex-col justify-center px-4 py-20 sm:px-6 lg:scroll-mt-20"
      >
        <div role="alert">
          <p className="eyebrow">{t("public.error.eyebrow", "Error")}</p>
          <h1 className="display-lg mt-5">
            {t("public.error.title", "Something went wrong")}
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-ink-500">
            {t(
              "public.error.body",
              "We’re working on it. Please head back home and try again in a moment — your data is safe.",
            )}
          </p>
        </div>

        <div className="mt-9">
          <Link to="/" reloadDocument className="btn-primary min-h-12 px-6">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("public.error.home", "Go to home page")}
          </Link>
        </div>
      </main>
    </div>
  );
}

export default FallbackUI;
