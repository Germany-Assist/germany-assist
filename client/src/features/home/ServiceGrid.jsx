import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, RefreshCw } from "lucide-react";
import ServiceCard from "../service/ServiceCard";
import { useProfile } from "../../contexts/ProfileContext";
import { fetchServicesApi } from "../../api/publicApis";
import { useT } from "../../i18n";

const HOME_SERVICE_LIMIT = 6;

function ServiceSkeleton() {
  return (
    <div className="h-[430px] animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="h-44 w-full bg-slate-200 dark:bg-slate-800" />
      <div className="space-y-4 p-5">
        <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-10 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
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
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="home-services-title"
            className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
          >
            {signedIn
              ? t("home.recommendedServices", "Recommended services")
              : t("home.servicesForMove", "Services for your move")}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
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
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-sky-700 transition-colors hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:text-sky-300 dark:hover:bg-sky-500/10"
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
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: HOME_SERVICE_LIMIT }).map((_, index) => (
                <ServiceSkeleton key={index} />
              ))}
            </div>
          </>
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-6 text-left dark:border-red-500/30 dark:bg-red-500/10"
          >
            <p className="text-sm font-semibold text-red-800 dark:text-red-300">
              {t("public.serviceGrid.loadError", "We couldn't load services right now.")}
            </p>
            <p className="mt-1 text-sm text-red-700 dark:text-red-300/80">
              {t("public.serviceGrid.checkConnection", "Check your connection and try again.")}
            </p>
            <button
              type="button"
              onClick={loadServices}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-red-800 shadow-sm ring-1 ring-red-200 transition-colors hover:bg-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:bg-red-500/10 dark:text-red-200 dark:ring-red-500/30 dark:hover:bg-red-500/20"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {t("common.retry")}
            </button>
          </div>
        ) : services.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              {t("public.serviceGrid.emptyTitle", "No services are published yet.")}
            </p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {t(
                "public.serviceGrid.emptyBody",
                "New services appear here as soon as providers are approved.",
              )}
            </p>
            <Link
              to="/services"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              {t("home.browseServices")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
    </section>
  );
}
