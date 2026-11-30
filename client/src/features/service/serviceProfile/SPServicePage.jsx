import React, { useEffect, useState } from "react";
import {
  Star,
  Globe,
  ShieldCheck,
  ChevronRight,
  CheckCircle,
  Eye,
  Loader2,
  Calendar,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import ImageGallery from "../../../components/ui/ImageGallery";
import ReviewsSection from "./ReviewComponent";
import { serviceProfilePageSP } from "../../../api/serviceProviderApis";
import { useAuth } from "../../../contexts/AuthContext";
import { formatPrice } from "./formatPrice";

const SPServicePage = () => {
  const { serviceId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    let cancelled = false;
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        if (isAuthenticated) {
          const res = await serviceProfilePageSP(serviceId);
          if (!cancelled) setData(res);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              "We could not load this service. Please try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadData();
    return () => {
      cancelled = true;
    };
  }, [serviceId, isAuthenticated]);

  if (loading)
    return (
      <div
        role="status"
        className="min-h-screen flex items-center justify-center flex-col gap-4"
      >
        <Loader2
          size={40}
          className="animate-spin motion-reduce:animate-none text-accent"
          aria-hidden="true"
        />
        <span className="text-slate-500 font-medium tracking-wide">
          Fetching details…
        </span>
      </div>
    );

  if (error)
    return (
      <div role="alert" className="text-center py-20 px-6">
        <p className="text-rose-600 font-semibold">{error}</p>
      </div>
    );

  if (!data)
    return (
      <div className="text-center py-20 text-slate-500">Service not found.</div>
    );

  const options =
    data.type === "oneTime"
      ? data.variants || data.Variants || []
      : data.timelines || data.Timelines || [];
  const provider = data.ServiceProvider || data.serviceProvider;
  const rawCategory =
    typeof data.category === "string" ? data.category : data.category?.label;
  const categoryLabel = (rawCategory || "General").replace("-", " ");

  return (
    <div className="min-h-screen bg-light-950 dark:bg-dark-950 text-slate-900 dark:text-slate-100 pb-20">
      <nav
        aria-label="Breadcrumb"
        className="border-b border-light-700 dark:border-white/5"
      >
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2 text-sm text-slate-500">
            <Link to="/services" className="hover:text-accent transition-colors">
              Services
            </Link>{" "}
            <ChevronRight size={14} aria-hidden="true" />
            <span className="text-accent font-medium capitalize">
              {categoryLabel}
            </span>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold capitalize mb-4">
            {data.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
            <div
              className="flex items-center font-bold text-slate-900 dark:text-white"
              aria-label={`Rating: ${
                data.rating > 0 ? `${data.rating} out of 5` : "no ratings yet"
              }`}
            >
              <Star
                size={16}
                className="text-accent fill-current mr-1"
                aria-hidden="true"
              />
              <span>{data.rating > 0 ? data.rating : "New"}</span>
              <span className="mx-1 font-normal text-slate-500">
                ({data.totalReviews || 0} reviews)
              </span>
            </div>
            {provider?.isVerified && (
              <div className="flex items-center font-medium">
                <CheckCircle
                  size={16}
                  className="text-emerald-600 mr-1"
                  aria-hidden="true"
                />
                Identity verified
              </div>
            )}
            <div className="flex items-center italic">
              <Eye size={16} className="mr-1" aria-hidden="true" />
              {data.views || 0} recent views
            </div>
          </div>
        </div>

        <ImageGallery assets={data.assets || data.Assets || []} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 mt-12">
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between pb-8 border-b border-light-700 dark:border-white/5 mb-8">
              <div>
                <h2 className="text-2xl font-semibold mb-1">
                  Service by{" "}
                  {provider?.id ? (
                    <Link
                      to={`/service-provider/${provider.id}`}
                      className="underline underline-offset-4 hover:text-accent"
                    >
                      {provider.name || "Authorized provider"}
                    </Link>
                  ) : (
                    provider?.name || "Authorized provider"
                  )}
                </h2>
                <p className="text-slate-500 capitalize">
                  {data.type} session · {categoryLabel}
                </p>
              </div>
              <div
                className="h-14 w-14 bg-slate-900 dark:bg-white rounded-full flex items-center justify-center text-white dark:text-black text-xl font-bold"
                aria-hidden="true"
              >
                {(provider?.name || "S").charAt(0).toUpperCase()}
              </div>
            </div>

            <div className="space-y-6 mb-8">
              <div className="flex items-start space-x-4">
                <ShieldCheck
                  size={24}
                  className="mt-1 text-accent"
                  aria-hidden="true"
                />
                <div>
                  <h4 className="font-semibold text-lg">Secure process</h4>
                  <p className="text-slate-500 text-sm">
                    Encrypted handling of your documents.
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-4">
                <Globe size={24} className="mt-1 text-accent" aria-hidden="true" />
                <div>
                  <h4 className="font-semibold text-lg">100% online</h4>
                  <p className="text-slate-500 text-sm">
                    Managed digitally for global access.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-light-700 dark:border-white/5 pt-8">
              <h3 className="text-2xl font-semibold mb-4">About this service</h3>
              <p className="text-slate-600 dark:text-slate-400 leading-loose text-lg whitespace-pre-line">
                {data.description || "No description provided."}
              </p>
            </div>
          </div>

          <aside className="lg:col-span-1">
            <div className="sticky top-24 bg-white dark:bg-dark-900 border border-light-700 dark:border-white/5 rounded-[2.5rem] p-8 shadow-xl">
              <div className="mb-6">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent mb-2">
                  Price configurations
                </p>
                <h2 className="text-2xl font-black uppercase">
                  {data.type === "oneTime" ? "Fixed variants" : "Timeline based"}
                </h2>
              </div>

              {options.length === 0 ? (
                <p className="text-sm text-slate-500" role="status">
                  No booking options configured yet.
                </p>
              ) : (
                <ul className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {options.map((option) => (
                    <li
                      key={option.id}
                      className="p-4 rounded-2xl border border-light-200 dark:border-white/10 bg-light-50 dark:bg-black/20"
                    >
                      <div className="flex justify-between items-start gap-3">
                        <span className="text-sm font-bold leading-tight">
                          {option.label || "Session"}
                        </span>
                        <span className="text-base font-black text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {formatPrice(option.price)}
                        </span>
                      </div>
                      {data.type === "timeline" && option.startDate && (
                        <p className="mt-2 text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                          <Calendar size={10} aria-hidden="true" />
                          {new Date(option.startDate).toLocaleDateString()} —{" "}
                          {new Date(option.endDate).toLocaleDateString()}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>

        <div className="mt-16">
          <ReviewsSection
            reviews={data.reviews || []}
            totalReviews={data.totalReviews || 0}
            rating={data.rating || 0}
            serviceId={data.id || serviceId}
            canReview={false}
          />
        </div>
      </main>
    </div>
  );
};

export default SPServicePage;
