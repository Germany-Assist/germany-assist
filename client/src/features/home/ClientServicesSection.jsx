import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Clock, Package, RefreshCw } from "lucide-react";
import { fetchClientOrders } from "../../api/clientUserApis";
import formatPrice from "../service/serviceProfile/formatPrice";
import { formatEventDate } from "./discoveryUtils";
import { useT } from "../../i18n";
import { deadlineStatus, getOrderDeadlines } from "../../utils/orderDeadline";

const ACTIVE_STATUSES = new Set([
  "pending_acceptance",
  "active",
  "pending_completion",
]);

const STATUS_META = {
  pending_acceptance: {
    key: "client.status.pendingAcceptance",
    fallback: "Awaiting provider",
    tone: "border-amber-200 bg-amber-50 text-amber-800",
  },
  active: {
    key: "client.status.active",
    fallback: "Active",
    tone: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  pending_completion: {
    key: "client.status.pendingCompletion",
    fallback: "Pending completion",
    tone: "border-brand-200 bg-brand-50 text-brand-800",
  },
};

const VISIBLE_LIMIT = 6;

function ServicesSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="h-[116px] animate-pulse rounded-2xl border border-paper-line bg-white"
        />
      ))}
    </div>
  );
}

export default function ClientServicesSection() {
  const t = useT();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const payload = await fetchClientOrders({ page: 1, limit: 50 });
      const list = Array.isArray(payload?.data) ? payload.data : [];
      setOrders(list.filter((order) => ACTIVE_STATUSES.has(order.status)));
    } catch (err) {
      console.error(err);
      setOrders([]);
      setError(
        t(
          "public.clientServices.error",
          "We couldn't load your current services.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const visibleOrders = useMemo(
    () =>
      [...orders]
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime(),
        )
        .slice(0, VISIBLE_LIMIT),
    [orders],
  );

  return (
    <section
      aria-labelledby="client-services-title"
      className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-6 sm:pt-12"
    >
      <div className="flex flex-col gap-4 border-b border-paper-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">
            {t("public.clientServices.eyebrow", "Your services")}
          </p>
          <h1
            id="client-services-title"
            className="mt-3 font-display text-3xl leading-none tracking-[-0.01em] text-ink-950"
          >
            {t("public.clientServices.title", "Your current services")}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-500">
            {t(
              "public.clientServices.subtitle",
              "Courses and packages you have booked. Open one to follow its progress.",
            )}
          </p>
        </div>
        <Link
          to="/dashboard/orders"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-medium text-ink-900 underline decoration-ink-300 underline-offset-[6px] transition-colors hover:decoration-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          {t("public.clientServices.viewAll", "View all orders")}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-5" aria-busy={loading}>
        {loading ? (
          <>
            <p className="sr-only" role="status" aria-live="polite">
              {t(
                "public.clientServices.loading",
                "Loading your current services…",
              )}
            </p>
            <ServicesSkeleton />
          </>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm text-red-800">{error}</p>
            <button
              type="button"
              onClick={load}
              className="btn-secondary min-h-11 shrink-0 border-red-200 text-red-800 hover:border-red-300 hover:bg-red-100"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {t("common.retry")}
            </button>
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-paper-line bg-paper-subtle p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink-900">
                {t(
                  "public.clientServices.emptyTitle",
                  "No active services yet",
                )}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink-500">
                {t(
                  "public.clientServices.emptyBody",
                  "Browse the categories below and book your first service.",
                )}
              </p>
            </div>
            <a
              href="#home-services-title"
              className="btn-secondary min-h-11 shrink-0"
            >
              {t("public.clientServices.browse", "Browse services")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibleOrders.map((order) => {
              const status = STATUS_META[order.status] || STATUS_META.active;
              const title =
                order.serviceTitle ||
                t("public.clientServices.untitled", "Service");
              const deadlines = getOrderDeadlines(order);
              return (
                <Link
                  key={order.orderId}
                  to={`/dashboard/orders/${order.orderId}`}
                  aria-label={t(
                    "public.clientServices.openAria",
                    "Open {title} order",
                    { title },
                  )}
                  className="group flex min-h-[116px] items-start gap-3 rounded-2xl border border-paper-line bg-white p-4 transition-colors hover:border-brand-300 hover:bg-paper-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-paper-line bg-paper-subtle text-brand-800">
                    <Package
                      className="h-[18px] w-[18px]"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-medium leading-snug text-ink-950">
                      {title}
                    </span>
                    <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.1em] ${status.tone}`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-current"
                          aria-hidden="true"
                        />
                        {t(status.key, status.fallback)}
                      </span>
                      <span className="font-mono text-[10.5px] text-ink-500">
                        {formatPrice(
                          order.amount,
                          t("public.discover.free", "Free"),
                        )}
                      </span>
                      {order.createdAt && (
                        <span className="font-mono text-[10.5px] text-ink-500">
                          {t(
                            "public.clientServices.booked",
                            "Booked {date}",
                            { date: formatEventDate(order.createdAt) },
                          )}
                        </span>
                      )}
                    </span>
                    {deadlines.length > 0 && (
                      <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        {deadlines.map((deadline) => {
                          const state = deadlineStatus(deadline.date);
                          return (
                            <span
                              key={deadline.kind}
                              className={`inline-flex items-center gap-1 font-mono text-[10px] ${
                                state === "overdue"
                                  ? "font-semibold text-rose-700"
                                  : state === "soon"
                                    ? "font-semibold text-amber-700"
                                    : "text-ink-500"
                              }`}
                            >
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {t(deadline.labelKey, {
                                date: formatEventDate(deadline.date),
                              })}
                            </span>
                          );
                        })}
                      </span>
                    )}
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-ink-300 transition-colors group-hover:text-ink-900"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
