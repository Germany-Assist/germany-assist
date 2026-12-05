import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import { useT } from "../i18n";

function NotFoundPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-paper text-left">
      <NavigationBar />

      <main
        id="main-content"
        className="mx-auto flex min-h-[62vh] max-w-2xl scroll-mt-16 flex-col justify-center px-4 py-20 sm:px-6 lg:scroll-mt-20"
      >
        <p className="eyebrow">{t("public.notFound.error", "Error 404")}</p>
        <h1 className="display-xl mt-5">
          {t("public.notFound.title", "Page not found")}
        </h1>
        <p className="mt-6 max-w-md text-[15px] leading-relaxed text-ink-500">
          {t(
            "public.notFound.body",
            "The page you were looking for doesn't exist or has moved. You can head back home or browse the service catalogue.",
          )}
        </p>

        <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link to="/" className="btn-primary min-h-12 px-6">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("legal.backHome")}
          </Link>
          <Link to="/services" className="btn-secondary min-h-12 px-6">
            <Search className="h-4 w-4" aria-hidden="true" />
            {t("home.browseServices")}
          </Link>
        </div>
      </main>

      <FooterSection />
    </div>
  );
}

export default NotFoundPage;
