import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  CalendarDays,
  ExternalLink,
  Eye,
  History,
  MessageSquare,
  PackageCheck,
  PauseCircle,
  Pencil,
  PlayCircle,
  RefreshCw,
  Send,
  Share2,
  Star,
  Users,
} from "lucide-react";
import {
  pauseResumeService,
  providerPrivateView,
  requestApproval as requestServiceApproval,
  serviceProviderGetAllOrders,
} from "../../../api/serviceProviderApis";
import ShareSheet from "../../../components/ui/ShareSheet";
import { useProfile } from "../../../contexts/ProfileContext";
import TimelineCreateModal from "../TimelineCreateModal";
import PLACEHOLDER from "../../../assets/placeholders/placeholder.png";
import { useLanguage, useT } from "../../../i18n";
import {
  formatHours,
  formatSessionDate,
  formatSessionTimeRange,
  sessionCountLabel,
  summarizeSessions,
} from "../../service/sessions";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  Tabs,
  StatCard,
  Avatar,
  EmptyState,
  Loading,
  ErrorBox,
  money,
  formatDate,
  useSnack,
  errorText,
  isNotFoundError,
  C,
} from "../ui";

const ORDER_TABS = [
  { value: "all", labelKey: "provider.common.all" },
  { value: "active", labelKey: "provider.status.active" },
  { value: "pending_completion", labelKey: "provider.status.delivered" },
  { value: "completed", labelKey: "provider.status.completed" },
];

const listingStatus = (service) => {
  if (service.isPaused) {
    return { labelKey: "provider.status.offline", tone: "warn" };
  }
  switch (service.status) {
    case "approved":
      return { labelKey: "provider.status.online", tone: "green" };
    case "pending":
      return { labelKey: "provider.status.underReview", tone: "warn" };
    case "rejected":
      return { labelKey: "provider.status.rejected", tone: "red" };
    case "draft":
      return { labelKey: "provider.status.draft", tone: "gray" };
    case "archived":
      return { labelKey: "provider.status.archived", tone: "gray" };
    default:
      return { labelKey: service.status, tone: "gray" };
  }
};

const orderStatus = (order) => {
  if (
    order.dispute &&
    ["open", "in_review"].includes(String(order.dispute.status || ""))
  ) {
    return { labelKey: "home.disputed", tone: "red" };
  }
  switch (order.status) {
    case "active":
      return { labelKey: "provider.status.active", tone: "blue" };
    case "pending_acceptance":
      return { labelKey: "provider.status.pending", tone: "warn" };
    case "pending_completion":
      return { labelKey: "provider.status.delivered", tone: "warn" };
    case "completed":
      return { labelKey: "provider.status.completed", tone: "green" };
    case "cancelled":
      return { labelKey: "provider.status.cancelled", tone: "gray" };
    case "refunded":
      return { labelKey: "provider.status.refunded", tone: "red" };
    default:
      return { labelKey: order.status || "—", tone: "gray" };
  }
};

export default function ServiceWorkspace() {
  const t = useT();
  const { profile } = useProfile();
  const { language } = useLanguage();
  const { serviceId } = useParams();
  const { snack, showSnack } = useSnack();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [timelineCreateOpen, setTimelineCreateOpen] = useState(false);

  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const serviceRequestRef = useRef(0);
  const ordersRequestRef = useRef(0);

  const loadService = useCallback(async () => {
    const requestId = ++serviceRequestRef.current;
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const data = await providerPrivateView(serviceId);
      if (requestId !== serviceRequestRef.current) return;
      setService(data);
    } catch (err) {
      if (requestId !== serviceRequestRef.current) return;
      if (isNotFoundError(err)) {
        setNotFound(true);
      } else {
        setError(errorText(err, t));
      }
    } finally {
      if (requestId === serviceRequestRef.current) setLoading(false);
    }
  }, [serviceId, t]);

  useEffect(() => {
    loadService();
  }, [loadService]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      350,
    );
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadOrders = useCallback(
    async (page = 1) => {
      const requestId = ++ordersRequestRef.current;
      setOrdersLoading(true);
      setOrdersError("");
      try {
        const params = { serviceId, page, limit: 8 };
        if (tab !== "all") params.status = tab;
        if (debouncedSearch) params.search = debouncedSearch;
        const data = await serviceProviderGetAllOrders(params);
        if (requestId !== ordersRequestRef.current) return;
        setOrders(data.data || []);
        setMeta(data.meta || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        if (requestId !== ordersRequestRef.current) return;
        setOrdersError(errorText(err, t));
      } finally {
        if (requestId === ordersRequestRef.current) setOrdersLoading(false);
      }
    },
    [serviceId, tab, debouncedSearch, t],
  );

  useEffect(() => {
    loadOrders(1);
  }, [loadOrders]);

  const options = useMemo(() => {
    if (!service) return [];
    const list =
      service.type === "timeline" ? service.timelines : service.variants;
    return Array.isArray(list) ? list : [];
  }, [service]);

  const schedule = useMemo(() => {
    const summary = summarizeSessions(service?.sessions || []);
    return {
      ...summary,
      sessions: [...summary.sessions].sort(
        (a, b) =>
          String(a.date).localeCompare(String(b.date)) ||
          String(a.start).localeCompare(String(b.start)),
      ),
    };
  }, [service?.sessions]);

  const optionLabel = useCallback(
    (relatedId) => {
      const match = options.find(
        (option) => String(option.id) === String(relatedId),
      );
      return match?.label || t("provider.workspace.noOption");
    },
    [options, t],
  );

  const timelineBuckets = useMemo(() => {
    if (service?.type !== "timeline") {
      return { current: [], previous: [] };
    }
    const now = Date.now();
    const current = [];
    const previous = [];
    options.forEach((timeline) => {
      const endDate = timeline.endDate ? new Date(timeline.endDate) : null;
      const end =
        endDate && !Number.isNaN(endDate.getTime())
          ? Date.UTC(
              endDate.getUTCFullYear(),
              endDate.getUTCMonth(),
              endDate.getUTCDate(),
              23,
              59,
              59,
              999,
            )
          : 0;
      if (timeline.isArchived || (end && end < now)) previous.push(timeline);
      else current.push(timeline);
    });
    return { current, previous };
  }, [options, service]);

  const currentOptions =
    service?.type === "timeline" ? timelineBuckets.current : options;

  const publicUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/service/${service?.id || serviceId}`;
  }, [service, serviceId]);

  const togglePause = async () => {
    if (!service) return;
    setBusy("pause");
    try {
      await pauseResumeService(
        service.id,
        service.isPaused ? "resume" : "pause",
      );
      setService((current) => ({ ...current, isPaused: !current.isPaused }));
      showSnack(
        service.isPaused
          ? t("provider.workspace.resumedToast")
          : t("provider.workspace.pausedToast"),
      );
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setBusy("");
    }
  };

  const submitForReview = async () => {
    if (!service) return;
    setBusy("submit");
    try {
      await requestServiceApproval(service.id);
      setService((current) => ({ ...current, status: "pending" }));
      showSnack(t("provider.workspace.submittedToast"));
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setBusy("");
    }
  };

  if (loading) {
    return (
      <div style={{ animation: "fadeUp 0.3s ease both" }}>
        <Loading label={t("provider.workspace.loading")} />
      </div>
    );
  }

  if (notFound) {
    return (
      <Card>
        <EmptyState
          title={t("provider.workspace.notFoundTitle")}
          text={t("provider.workspace.notFoundText")}
          action={
            <Link to="/dashboard/services">
              <Button variant="secondary" icon={ArrowLeft}>
                {t("provider.workspace.backToServices")}
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  if (error || !service) {
    return (
      <div style={{ animation: "fadeUp 0.3s ease both" }}>
        <ErrorBox>{error || t("provider.workspace.loadError")}</ErrorBox>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <Link
            to="/dashboard/services"
            className="ga-btn ga-btn-secondary"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            {t("provider.workspace.backToServices")}
          </Link>
          <Button variant="secondary" icon={RefreshCw} onClick={loadService}>
            {t("provider.common.refresh")}
          </Button>
        </div>
      </div>
    );
  }

  const st = listingStatus(service);
  const editable = ["draft", "rejected", "approved"].includes(service.status);
  const canSubmit = ["draft", "rejected"].includes(service.status);
  const images = (service.assets || []).filter(
    (asset) =>
      !asset.thumb && asset.mediaType !== "video" && Boolean(asset.url),
  );
  const heroImage =
    images.find((asset) => asset.isHighlighted)?.url ||
    images[0]?.url ||
    PLACEHOLDER;
  const typeLabel =
    service.type === "timeline"
      ? t("provider.type.timeline")
      : t("provider.type.oneTime");
  const providerName =
    service.serviceProvider?.name || t("provider.common.service");
  const categoryLabel = service.category?.label || service.category?.title;
  const rating = Number(service.rating) || 0;
  const reviewCount = Number(service.totalReviews) || 0;
  const enrollments = Number(service.purchaseCount) || 0;
  const activeCount = Number(service.activeStudents) || 0;
  const completedCount = Number(service.completedCount) || 0;
  const revenue = Number(service.revenue) || 0;
  const views = Number(service.views) || 0;

  return (
    <div
      style={{ animation: "fadeUp 0.3s ease both" }}
      className="flex flex-col gap-3 text-start"
    >
      {snack}

      <Link
        to="/dashboard/services"
        className="inline-flex min-h-9 w-fit items-center gap-1.5 text-[12.5px] font-semibold text-ink-600 no-underline hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        {t("provider.workspace.back")}
      </Link>

      <PageHeader
        title={service.title}
        subtitle={[providerName, categoryLabel, typeLabel]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <>
            {editable && (
              <Link to={`/dashboard/services/${service.id}/edit`}>
                <Button variant="primary" icon={Pencil}>
                  {t("provider.workspace.edit")}
                </Button>
              </Link>
            )}
            {canSubmit && (
              <Button
                variant="secondary"
                icon={Send}
                loading={busy === "submit"}
                onClick={submitForReview}
              >
                {t("provider.workspace.submit")}
              </Button>
            )}
            <Button
              variant="secondary"
              icon={Share2}
              onClick={() => setShareOpen(true)}
            >
              {t("provider.workspace.share")}
            </Button>
            {service.status === "approved" && !service.isPaused && (
              <Link to={`/service/${service.id}`}>
                <Button variant="ghost" icon={ExternalLink}>
                  {t("provider.workspace.viewPublic")}
                </Button>
              </Link>
            )}
            {service.status === "approved" &&
              profile?.role === "service_provider_root" && (
                <Button
                  variant="ghost"
                  icon={service.isPaused ? PlayCircle : PauseCircle}
                  loading={busy === "pause"}
                  onClick={togglePause}
                >
                  {service.isPaused
                    ? t("provider.workspace.resume")
                    : t("provider.workspace.pause")}
                </Button>
              )}
          </>
        }
      />

      {/* Compact summary: a small thumbnail instead of a full-width gallery. */}
      <Card style={{ padding: "12px 14px" }}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="h-24 w-full shrink-0 overflow-hidden rounded-lg border border-paper-line bg-paper-muted sm:h-24 sm:w-32">
            <img
              src={heroImage}
              alt=""
              className="h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.src = PLACEHOLDER;
              }}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={st.tone}>{t(st.labelKey)}</Badge>
              <span className="text-[11px] font-medium text-ink-500">
                {typeLabel}
              </span>
              {service.priceLocked && (
                <span className="text-[11px] font-medium text-ink-500">
                  · {t("provider.myServices.priceLocked")}
                </span>
              )}
            </div>

            <p className="mt-2 mb-0 line-clamp-3 text-[12.5px] leading-relaxed text-ink-600">
              {service.description || t("provider.workspace.descriptionEmpty")}
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-500">
              <span className="inline-flex items-center gap-1">
                <Eye size={12} aria-hidden="true" />
                {t("provider.workspace.viewsCount", { count: views })}
              </span>
              <span className="inline-flex items-center gap-1">
                <Star
                  size={12}
                  color={C.warn}
                  fill={rating ? C.warn : "none"}
                  aria-hidden="true"
                />
                {rating ? rating.toFixed(1) : "—"} ({reviewCount})
              </span>
            </div>

            {service.status === "pending" && (
              <p className="mt-2.5 mb-0 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[11.5px] leading-relaxed text-amber-700">
                {t("provider.workspace.pendingNotice")}
              </p>
            )}
            {service.status === "rejected" && (
              <p
                role="alert"
                className="mt-2.5 mb-0 rounded-lg bg-rose-500/10 px-2.5 py-1.5 text-[11.5px] leading-relaxed text-rose-700"
              >
                {t("provider.workspace.rejectedNotice", {
                  reason:
                    service.rejectionReason ||
                    t("provider.workspace.rejectedFallback"),
                })}
              </p>
            )}
            {service.status === "draft" && (
              <p className="mt-2.5 mb-0 rounded-lg bg-ink-100 px-2.5 py-1.5 text-[11.5px] leading-relaxed text-ink-600">
                {t("provider.workspace.draftNotice")}
              </p>
            )}
            {service.isPaused && (
              <p className="mt-2.5 mb-0 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[11.5px] leading-relaxed text-amber-700">
                {t("provider.workspace.pausedNotice")}
              </p>
            )}
          </div>
        </div>
      </Card>

      <div
        className="grid grid-cols-2 gap-2.5 lg:grid-cols-4"
        aria-live="polite"
      >
        <StatCard
          label={t("provider.workspace.metricEnrollments")}
          value={enrollments}
          hint={t("provider.workspace.metricEnrollmentsHint", {
            active: activeCount,
            completed: completedCount,
          })}
          icon={Users}
          tone={C.blue}
        />
        <StatCard
          label={t("provider.workspace.metricActive")}
          value={activeCount}
          hint={t("provider.workspace.metricActiveHint")}
          icon={PackageCheck}
          tone={C.warn}
        />
        <StatCard
          label={t("provider.workspace.metricRevenue")}
          value={money(revenue)}
          hint={t("provider.workspace.metricRevenueHint")}
          icon={Briefcase}
          tone={C.green}
        />
        <StatCard
          label={t("provider.workspace.metricRating")}
          value={rating ? rating.toFixed(1) : "—"}
          hint={t("provider.workspace.metricRatingHint", {
            count: reviewCount,
          })}
          icon={Star}
          tone={C.sky}
        />
      </div>

      {service.type === "timeline" && (
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/dashboard/services/${service.id}/timelines?view=current`}
            className="ga-btn ga-btn-primary"
            style={{ minHeight: "40px" }}
          >
            <CalendarDays size={14} aria-hidden="true" />
            {t("provider.timeline.currentTimelines")}
            <Badge tone="gray">{timelineBuckets.current.length}</Badge>
          </Link>
          <Link
            to={`/dashboard/services/${service.id}/timelines?view=previous`}
            className="ga-btn ga-btn-secondary"
            style={{ minHeight: "40px" }}
          >
            <History size={14} aria-hidden="true" />
            {t("provider.timeline.previousTimelines")}
            <Badge tone="gray">{timelineBuckets.previous.length}</Badge>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Enrolled people — count, list, and a way to reach each client. */}
        <div className="min-w-0">
          <Tabs
            items={ORDER_TABS.map((item) => ({
              ...item,
              label: t(item.labelKey),
            }))}
            value={tab}
            onChange={(value) => {
              setTab(value);
              setMeta((current) => ({ ...current, page: 1 }));
            }}
          />

          <Card>
            <CardHeader
              title={t("provider.workspace.participantsCount", {
                count: enrollments,
              })}
              subtitle={t("provider.workspace.participantsHint")}
            />

            <div className="border-b border-paper-line px-4 py-2.5">
              <div className="max-w-md">
                <Input
                  placeholder={t("provider.workspace.searchPlaceholder")}
                  aria-label={t("provider.workspace.searchAria")}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </div>

            <ErrorBox>{ordersError}</ErrorBox>

            {ordersLoading ? (
              <div className="grid gap-2 p-4" aria-hidden="true">
                {[0, 1, 2].map((row) => (
                  <div
                    key={row}
                    className="h-12 animate-pulse rounded-lg bg-paper-subtle"
                  />
                ))}
              </div>
            ) : orders.length === 0 ? (
              debouncedSearch ? (
                <EmptyState
                  title={t("provider.workspace.emptySearch")}
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => setSearch("")}
                    >
                      {t("provider.workspace.clearSearch")}
                    </Button>
                  }
                />
              ) : tab !== "all" ? (
                <EmptyState
                  title={t("provider.workspace.emptyFilteredTitle")}
                  text={t("provider.workspace.emptyFilteredText")}
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => setTab("all")}
                    >
                      {t("provider.workspace.showAll")}
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  title={t("provider.workspace.emptyTitle")}
                  text={t("provider.workspace.emptyText")}
                  action={
                    <Button
                      variant="secondary"
                      icon={Share2}
                      onClick={() => setShareOpen(true)}
                    >
                      {t("provider.workspace.share")}
                    </Button>
                  }
                />
              )
            ) : (
              <>
                <ul className="m-0 list-none divide-y divide-ink-950/5 p-0 sm:hidden">
                  {orders.map((order) => {
                    const status = orderStatus(order);
                    const clientName =
                      order.client?.name || t("home.roleClient");
                    const chatHref = order.orderId
                      ? `/dashboard/messages?order=${encodeURIComponent(order.orderId)}`
                      : "/dashboard/messages";
                    return (
                      <li key={order.orderId} className="px-4 py-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <Avatar name={clientName} size={30} />
                            <div className="min-w-0">
                              <div className="truncate text-[12.5px] font-semibold">
                                {clientName}
                              </div>
                              <div className="truncate text-[11px] text-ink-500">
                                {order.client?.email || ""}
                              </div>
                            </div>
                          </div>
                          <Badge tone={status.tone}>
                            {t(status.labelKey)}
                          </Badge>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-500">
                          <span>
                            {optionLabel(order.relatedId)} ·{" "}
                            {formatDate(order.createdAt)}
                          </span>
                          <span className="text-[12px] font-semibold text-ink-950">
                            {money(order.amount, order.currency)}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <Link
                            to={chatHref}
                            aria-label={t("provider.workspace.messageAria", {
                              name: clientName,
                            })}
                            className="ga-btn ga-btn-secondary"
                            style={{ padding: "5px 9px", fontSize: "11px" }}
                          >
                            <MessageSquare size={14} aria-hidden="true" />
                            {t("provider.workspace.message")}
                          </Link>
                          {order.orderId && (
                            <Link
                              to={`/dashboard/orders/${order.orderId}`}
                              aria-label={t("provider.workspace.openOrderAria", {
                                order: order.orderId,
                              })}
                              className="ga-btn ga-btn-ghost"
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              <ExternalLink size={14} aria-hidden="true" />
                              {t("provider.workspace.openOrder")}
                            </Link>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="hidden overflow-x-auto ga-scroll sm:block">
                <table className="w-full border-collapse text-[12px]">
                  <thead>
                    <tr className="text-start text-ink-500">
                      {[
                        "provider.workspace.person",
                        "provider.workspace.option",
                        "provider.workspace.enrolledOn",
                        "provider.workspace.amount",
                        "provider.workspace.status",
                        "provider.workspace.actions",
                      ].map((headerKey) => (
                        <th
                          key={headerKey}
                          className="whitespace-nowrap border-b border-paper-line px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.06em]"
                        >
                          {t(headerKey)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => {
                      const status = orderStatus(order);
                      const clientName =
                        order.client?.name || t("home.roleClient");
                      const chatHref = order.orderId
                        ? `/dashboard/messages?order=${encodeURIComponent(order.orderId)}`
                        : "/dashboard/messages";
                      return (
                        <tr key={order.orderId} className="ga-row align-top">
                          <td className="border-b border-ink-950/5 px-3.5 py-2.5">
                            <div className="flex items-center gap-2">
                              <Avatar name={clientName} size={28} />
                              <div className="min-w-0">
                                <div className="font-semibold text-ink-950">
                                  {clientName}
                                </div>
                                <div className="truncate text-[10.5px] text-ink-500">
                                  {order.client?.email || ""}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="border-b border-ink-950/5 px-3.5 py-2.5">
                            <div className="font-medium">
                              {optionLabel(order.relatedId)}
                            </div>
                            <div className="text-[10.5px] text-ink-500">
                              {order.serviceType === "timeline"
                                ? t("provider.type.timeline")
                                : t("provider.type.oneTime")}
                            </div>
                          </td>
                          <td className="whitespace-nowrap border-b border-ink-950/5 px-3.5 py-2.5">
                            {formatDate(order.createdAt)}
                          </td>
                          <td className="whitespace-nowrap border-b border-ink-950/5 px-3.5 py-2.5 font-semibold">
                            {money(order.amount, order.currency)}
                          </td>
                          <td className="border-b border-ink-950/5 px-3.5 py-2.5">
                            <Badge tone={status.tone}>
                              {t(status.labelKey)}
                            </Badge>
                          </td>
                          <td className="border-b border-ink-950/5 px-3.5 py-2.5">
                            <div className="flex flex-wrap gap-1.5">
                              <Link
                                to={chatHref}
                                aria-label={t(
                                  "provider.workspace.messageAria",
                                  { name: clientName },
                                )}
                                className="ga-btn ga-btn-secondary"
                                style={{ padding: "5px 9px", fontSize: "11px" }}
                              >
                                <MessageSquare size={14} aria-hidden="true" />
                                {t("provider.workspace.message")}
                              </Link>
                              {order.orderId && (
                                <Link
                                  to={`/dashboard/orders/${order.orderId}`}
                                  aria-label={t(
                                    "provider.workspace.openOrderAria",
                                    { order: order.orderId },
                                  )}
                                  className="ga-btn ga-btn-ghost"
                                  style={{
                                    padding: "5px 9px",
                                    fontSize: "11px",
                                  }}
                                >
                                  <ExternalLink size={14} aria-hidden="true" />
                                  {t("provider.workspace.openOrder")}
                                </Link>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </>
            )}

            {meta.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-paper-line px-3.5 py-2.5 text-[11.5px] text-ink-500">
                <span>
                  {t("provider.common.pageOf", {
                    page: meta.page,
                    pages: meta.totalPages,
                  })}
                </span>
                <div className="flex gap-1.5">
                  <Button
                    variant="secondary"
                    disabled={meta.page <= 1}
                    onClick={() => loadOrders(meta.page - 1)}
                  >
                    {t("provider.common.previous")}
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={meta.page >= meta.totalPages}
                    onClick={() => loadOrders(meta.page + 1)}
                  >
                    {t("provider.common.next")}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        <aside className="flex min-w-0 flex-col gap-3">
          <Card>
            <CardHeader
              title={
                service.type === "timeline"
                  ? t("provider.workspace.timelines")
                  : t("provider.workspace.offering")
              }
              subtitle={
                service.type === "timeline"
                  ? t("provider.workspace.timelinesHint")
                  : t("provider.workspace.offeringHint")
              }
              actions={
                service.type === "timeline" ? (
                  <Button
                    variant="ghost"
                    onClick={() => setTimelineCreateOpen(true)}
                    style={{ padding: "4px 8px", fontSize: "11px" }}
                  >
                    {t("provider.workspace.createTimeline")}
                  </Button>
                ) : undefined
              }
            />
            {currentOptions.length === 0 ? (
              <EmptyState
                title={
                  service.type === "timeline"
                    ? options.length > 0
                      ? t("provider.timeline.noCurrentTitle")
                      : t("provider.workspace.noTimelinesTitle")
                    : t("provider.workspace.noOptionsTitle")
                }
                text={
                  service.type === "timeline"
                    ? options.length > 0
                      ? t("provider.timeline.noCurrentText")
                      : t("provider.workspace.noTimelinesText")
                    : t("provider.workspace.noOptionsText")
                }
                action={
                  service.type === "timeline" ? (
                    options.length > 0 ? (
                      <Link
                        to={`/dashboard/services/${service.id}/timelines?view=previous`}
                      >
                        <Button variant="secondary" icon={History}>
                          {t("provider.timeline.previousTimelines")}
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        variant="secondary"
                        icon={CalendarDays}
                        onClick={() => setTimelineCreateOpen(true)}
                      >
                        {t("provider.workspace.createTimeline")}
                      </Button>
                    )
                  ) : undefined
                }
              />
            ) : (
              <div>
                {currentOptions.map((option) => {
                  const enrolled = Number(option.participantCount) || 0;
                  const capacity = Number(option.maxParticipants) || 0;
                  const fill = capacity
                    ? Math.min(Math.round((enrolled / capacity) * 100), 100)
                    : 0;
                  return (
                    <div
                      key={option.id}
                      className="border-b border-ink-950/5 px-4 py-3 last:border-b-0"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[12.5px] font-semibold leading-tight">
                          {option.label}
                        </span>
                        <span className="whitespace-nowrap text-[12px] font-semibold text-ink-950">
                          {money(option.price)}
                        </span>
                      </div>

                      {service.type === "timeline" && (
                        <>
                          <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-500">
                            <CalendarDays size={11} aria-hidden="true" />
                            {t("provider.workspace.timelineDates", {
                              start: formatDate(option.startDate),
                              end: formatDate(option.endDate),
                            })}
                          </div>
                          {capacity > 0 && (
                            <div
                              className="mt-2 h-1 w-full overflow-hidden rounded-full bg-ink-100"
                              role="progressbar"
                              aria-valuemin={0}
                              aria-valuemax={capacity}
                              aria-valuenow={Math.min(enrolled, capacity)}
                              aria-label={t("provider.workspace.capacityAria", {
                                enrolled,
                                capacity,
                              })}
                            >
                              <span
                                className="block h-full rounded-full bg-solid"
                                style={{ width: `${fill}%` }}
                              />
                            </div>
                          )}
                        </>
                      )}

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                        <span className="text-[11px] font-medium text-ink-500">
                          {capacity
                            ? t("provider.workspace.enrolledOf", {
                                count: enrolled,
                                capacity,
                              })
                            : t("provider.workspace.enrolled", {
                                count: enrolled,
                              })}
                        </span>
                        {service.type === "timeline" && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              to={`/dashboard/services/${service.id}/timelines/${option.id}`}
                              className="ga-btn ga-btn-secondary"
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              {t("provider.workspace.openTimeline")}
                              <ExternalLink size={12} aria-hidden="true" />
                            </Link>
                            <Link
                              to={`/dashboard/services/${service.id}/timelines/${option.id}?compose=1`}
                              className="ga-btn ga-btn-ghost"
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              <Send size={12} aria-hidden="true" />
                              {t("provider.workspace.newUpdate")}
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {service.type !== "timeline" && schedule.sessionCount > 0 && (
              <div className="border-t border-ink-950/5 px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-500">
                    <CalendarDays size={11} aria-hidden="true" />
                    {t("service.schedule.label")}
                  </span>
                  <span className="font-mono text-[10.5px] font-semibold text-ink-700">
                    {t("service.schedule.total", {
                      sessions: sessionCountLabel(schedule.sessionCount, t),
                      hours: formatHours(schedule.totalMinutes),
                    })}
                  </span>
                </div>
                <ul className="m-0 mt-2 max-h-40 list-none space-y-1 overflow-y-auto p-0 pr-1 custom-scrollbar">
                  {schedule.sessions.map((session, index) => (
                    <li
                      key={`${session.date}-${session.start}-${index}`}
                      className="flex items-center justify-between gap-2 text-[11px] text-ink-600"
                    >
                      <span>{formatSessionDate(session.date, language)}</span>
                      <span className="font-mono">
                        {formatSessionTimeRange(session)}
                      </span>
                    </li>
                  ))}
                </ul>
                {service.meetingLink && (
                  <a
                    href={service.meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-[11px] font-semibold text-ink-700 no-underline hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                  >
                    <ExternalLink size={12} aria-hidden="true" />
                    {t("service.schedule.meetingLinkOpen")}
                  </a>
                )}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title={t("provider.workspace.reviews")}
              subtitle={
                (service.reviews || []).length
                  ? t("provider.workspace.reviewsHint", {
                      count: reviewCount,
                    })
                  : undefined
              }
            />
            {(service.reviews || []).length === 0 ? (
              <EmptyState
                title={t("provider.workspace.noReviewsTitle")}
                text={t("provider.workspace.noReviewsText")}
              />
            ) : (
              <div>
                {service.reviews.map((review, index) => (
                  <div
                    key={`${review.user?.id || "review"}-${index}`}
                    className="border-b border-ink-950/5 px-4 py-3 last:border-b-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold">
                        {review.user?.name || t("home.roleClient")}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-600">
                        {Number(review.rating) || 0}
                        <Star
                          size={11}
                          fill={C.warn}
                          color={C.warn}
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                    <p className="mt-1 mb-0 text-[11.5px] leading-relaxed text-ink-600">
                      {review.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </aside>
      </div>

      <TimelineCreateModal
        open={timelineCreateOpen}
        onClose={() => setTimelineCreateOpen(false)}
        serviceId={service.id}
        onCreated={async () => {
          await loadService();
          showSnack(
            t("provider.timeline.createdToast", "Timeline created."),
          );
        }}
      />

      <ShareSheet
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        url={publicUrl}
        title={service.title}
        description={service.description || ""}
      />
    </div>
  );
}
