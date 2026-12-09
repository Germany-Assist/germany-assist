import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, RefreshCw } from "lucide-react";
import ServiceCard from "../service/ServiceCard";
import PathSpotlight from "../paths/components/PathSpotlight";
import { useProfile } from "../../contexts/ProfileContext";
import { fetchServicesApi } from "../../api/publicApis";
import { useT } from "../../i18n";

const HOME_SERVICE_LIMIT = 6;

function ServiceSkeleton() {
  return (
    <div className="h-[430px] animate-pulse overflow-hidden rounded-2xl border border-paper-line bg-white">
      <div className="h-48 w-full border-b border-paper-line bg-ink-50" />
      <div className="space-y-4 p-5">
        <div className="h-5 w-3/4 rounded bg-ink-100" />
        <div className="h-3 w-full rounded bg-ink-100" />
        <div className="h-3 w-5/6 rounded bg-ink-100" />
        <div className="mt-8 h-10 w-1/2 rounded bg-ink-100" />
      </div>
    </div>
  );
}

export default function ServiceGrid({ signedIn = false }) {
  const { isInFavorite, toggleFavorite } = useProfile();
  const t = useT();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({
        page: "1",
        limit: String(HOME_SERVICE_LIMIT),
        orderBy: "createdAt",
        order: "desc",
      });
      const payload = await fetchServicesApi(query);
      const list = Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload)
          ? payload
          : [];
      setServices(list.slice(0, HOME_SERVICE_LIMIT));
    } catch (err) {
      console.error(err);
      setServices([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  return (
    <section
      aria-labelledby="home-services-title"
      className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="flex flex-col gap-6 border-b border-paper-line pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">
            {t("public.serviceGrid.eyebrow", "Catalogue")}{" "}
            <span className="text-ink-300" aria-hidden="true">
              /
            </span>{" "}
            {t("public.serviceGrid.label", "Verified providers")}
          </p>
          <h2 id="home-services-title" className="display-lg mt-4 max-w-[16ch]">
            {signedIn
              ? t("home.recommendedServices", "Recommended services")
              : t("home.servicesForMove", "Services for your move")}
          </h2>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-500">
            {signedIn
              ? t(
                  "home.recommendedSubtitle",
                  "Approved services from verified providers, ready to book when you need them.",
                )
              : t(
                  "home.servicesSubtitle",
                  "A sample of approved services from verified providers. Browse the full catalogue to compare categories, prices, and ratings.",
                )}
          </p>
        </div>
        <Link
          to="/services"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-medium text-ink-900 underline decoration-ink-300 underline-offset-[6px] transition-colors hover:decoration-ink-900"
        >
          {t("public.serviceGrid.viewAll", "View all services")}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-8" aria-busy={loading}>
        {loading ? (
          <>
            <p className="sr-only" role="status" aria-live="polite">
              {t("public.serviceGrid.loading", "Loading services…")}
            </p>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: HOME_SERVICE_LIMIT }).map((_, index) => (
                <ServiceSkeleton key={index} />
              ))}
            </div>
          </>
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-6 text-left"
          >
            <p className="text-sm font-medium text-red-800">
              {t(
                "public.serviceGrid.loadError",
                "We couldn't load services right now.",
              )}
            </p>
            <p className="mt-1 text-sm text-red-700">
              {t(
                "public.serviceGrid.checkConnection",
                "Check your connection and try again.",
              )}
            </p>
            <button
              type="button"
              onClick={loadServices}
              className="btn-secondary mt-4 border-red-200 text-red-800 hover:border-red-300 hover:bg-red-100"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {t("common.retry")}
            </button>
          </div>
        ) : services.length === 0 ? (
          <div className="rounded-2xl border border-paper-line bg-paper-subtle p-10 text-center">
            <p className="text-base font-medium text-ink-900">
              {t(
                "public.serviceGrid.emptyTitle",
                "No services are published yet.",
              )}
            </p>
            <p className="mt-2 text-sm text-ink-500">
              {t(
                "public.serviceGrid.emptyBody",
                "New services appear here as soon as providers are approved.",
              )}
            </p>
            <Link to="/services" className="btn-primary mt-6">
              {t("home.browseServices")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <ServiceCard
                key={service.id}
                data={service}
                favorite={isInFavorite(service.id)}
                onFavoriteClick={() =>
                  toggleFavorite({
                    id: service.id,
                    title: service.title,
                    description: service.description,
                  })
                }
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-14 border-t border-paper-line pt-10">
        <PathSpotlight />
      </div>
    </section>
  );
}
