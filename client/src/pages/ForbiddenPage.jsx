import React from "react";
import { Link } from "react-router-dom";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import { useT } from "../i18n";

export default function ForbiddenPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-white">
      <NavigationBar />
      <main
        id="main-content"
        className="mx-auto flex min-h-[62vh] max-w-2xl flex-col justify-center px-4 py-20 sm:px-6"
      >
        <p className="eyebrow">
          {t("public.forbidden.eyebrow", "Access denied")}
        </p>
        <h1 className="display-lg mt-5">
          {t("public.forbidden.title", "You don’t have access to this page")}
        </h1>
        <p className="mt-5 max-w-md text-[15px] leading-relaxed text-ink-500">
          {t(
            "public.forbidden.body",
            "Your account is signed in, but this area belongs to a different role. If you think this is a mistake, contact support.",
          )}
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Link to="/dashboard" className="btn-primary min-h-12 px-6">
            {t("public.forbidden.dashboard", "Go to my dashboard")}
          </Link>
          <Link to="/" className="btn-secondary min-h-12 px-6">
            {t("legal.backHome")}
          </Link>
        </div>
      </main>
      <FooterSection />
    </div>
  );
}
