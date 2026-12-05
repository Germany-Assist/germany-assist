import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import NavigationBar from "../components/ui/NavigationBar";
import FooterSection from "../components/ui/FooterSection";
import { useT } from "../i18n";

function MaintenancePage({ nav = true, eyebrow, title, description }) {
  const t = useT();
  const resolvedEyebrow =
    eyebrow ?? t("public.maintenance.eyebrow", "Coming soon");
  const resolvedTitle =
    title ?? t("public.maintenance.title", "This area is coming soon");
  const resolvedDescription =
    description ??
    t(
      "public.maintenance.description",
      "We're still building this part of Germany Assist. Check back soon for updates.",
    );
  const Shell = nav ? "main" : "section";

  return (
    <div className={`${nav ? "min-h-screen" : ""} bg-paper text-left`}>
      {nav && <NavigationBar />}

      <Shell
        id={nav ? "main-content" : undefined}
        className="mx-auto flex min-h-[62vh] max-w-2xl scroll-mt-16 flex-col justify-center px-4 py-20 sm:px-6 lg:scroll-mt-20"
      >
        <p className="eyebrow">{resolvedEyebrow}</p>
        <h1 className="display-lg mt-5">{resolvedTitle}</h1>
        <p className="mt-5 max-w-md text-[15px] leading-relaxed text-ink-500">
          {resolvedDescription}
        </p>

        {nav && (
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link to="/services" className="btn-primary min-h-12 px-6">
              <Search className="h-4 w-4" aria-hidden="true" />
              {t("home.browseServices")}
            </Link>
            <Link to="/events" className="btn-secondary min-h-12 px-6">
              {t("public.maintenance.seeEvents", "See free events")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </Shell>

      {nav && <FooterSection />}
    </div>
  );
}

export default MaintenancePage;
