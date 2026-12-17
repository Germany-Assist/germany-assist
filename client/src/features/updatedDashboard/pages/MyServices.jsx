import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation, useMatch } from "react-router-dom";
import {
  Briefcase,
  Plus,
  Search,
  RefreshCw,
  PauseCircle,
  PlayCircle,
  Send,
  ExternalLink,
  Star,
  Pencil,
  Share2,
  ShieldAlert,
} from "lucide-react";
import {
  getAllServices,
  pauseResumeService,
  requestApproval as requestServiceApproval,
} from "../../../api/serviceProviderApis";
import {
  getMyProviderProfile,
  getVerificationProfile,
} from "../../../api/providerPortalApi";
import ShareSheet from "../../../components/ui/ShareSheet";
import { useProfile } from "../../../contexts/ProfileContext";
import { useT } from "../../../i18n";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  StatCard,
  EmptyState,
  Loading,
  ErrorBox,
  Pagination,
  money,
  useSnack,
  errorText,
  C,
} from "../ui";
import { FilterBar, StatusTabs } from "../providerControls";
import { isCourseService } from "../providerServiceType";
import {
  deriveProviderEligibility,
  normalizeVerificationRequests,
} from "../providerOnboarding";

const TABS = [
  { value: "all", labelKey: "provider.common.all" },
  { value: "approved", labelKey: "provider.status.online" },
  { value: "paused", labelKey: "provider.status.offline" },
  { value: "draft", labelKey: "provider.status.draft" },
  { value: "pending", labelKey: "provider.status.underReview" },
  { value: "rejected", labelKey: "provider.status.rejected" },
  { value: "archived", labelKey: "provider.status.archived" },
];

function serviceStatus(service) {
  if (service.isPaused)
    return { labelKey: "provider.status.offline", tone: "warn" };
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
}

function priceOf(service) {
  const variants = Array.isArray(service.variants)
    ? service.variants
    : service.variants?.variants || [];
  const timelines = Array.isArray(service.timelines)
    ? service.timelines
    : service.timelines?.timelines || [];
  const prices = [
    ...variants.map((variant) => Number(variant.price)),
    ...timelines.map((timeline) => Number(timeline.price)),
  ].filter((price) => Number.isFinite(price));
  if (prices.length === 0) return null;
  return Math.min(...prices);
}

export default function MyServices() {
  const t = useT();
  const { profile } = useProfile();
  const { snack, showSnack } = useSnack();
  const newMatch = useMatch("/dashboard/services/new");
  const editMatch = useMatch("/dashboard/services/:serviceId/edit");
  const detailMatch = useMatch("/dashboard/services/:serviceId");
  const timelineMatch = useMatch(
    "/dashboard/services/:serviceId/timelines/:timelineId",
  );
  const { pathname } = useLocation();
  const isChildRoute =
    Boolean(newMatch || editMatch || detailMatch || timelineMatch) ||
    (pathname.startsWith("/dashboard/services/") &&
      pathname !== "/dashboard/services");
  const [services, setServices] = useState([]);
  const [provider, setProvider] = useState(null);
  const [verificationRequests, setVerificationRequests] = useState([]);
  const [verificationLoaded, setVerificationLoaded] = useState(false);
  const [shareService, setShareService] = useState(null);
  const [meta, setMeta] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
    counts: null,
  });
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const loadRequestRef = useRef(0);

  const load = useCallback(
    async (targetPage = 1, status = "all", title = "") => {
      const requestId = ++loadRequestRef.current;
      setLoading(true);
      setError("");
      try {
        const params = { page: targetPage, limit: 10 };
        if (status === "approved") {
          params.status = "approved";
          params.isPaused = "false";
        } else if (status === "paused") {
          params.isPaused = "true";
        } else if (status !== "all") {
          params.status = status;
        }
        if (title) params.title = title;
        const [data, providerResult, verificationResult] = await Promise.all([
          getAllServices(params),
          getMyProviderProfile()
            .then((value) => ({ ok: true, value }))
            .catch(() => ({ ok: false, value: null })),
          getVerificationProfile()
            .then((value) => ({ ok: true, value }))
            .catch(() => ({ ok: false, value: null })),
        ]);
        if (requestId !== loadRequestRef.current) return;
        setServices(data.data || []);
        setProvider(providerResult.ok ? providerResult.value : null);
        if (verificationResult.ok) {
          setVerificationRequests(
            normalizeVerificationRequests(verificationResult.value),
          );
          setVerificationLoaded(true);
        } else {
          setVerificationRequests([]);
          setVerificationLoaded(false);
        }
        setMeta({
          page: data.page || targetPage,
          totalPages: data.totalPages || 1,
          total: data.total ?? (data.data || []).length,
          counts: data.counts || null,
        });
      } catch (err) {
        if (requestId !== loadRequestRef.current) return;
        setError(errorText(err, t));
      } finally {
        if (requestId === loadRequestRef.current) setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (isChildRoute) return;
    load(page, tab, debouncedSearch);
  }, [load, page, tab, debouncedSearch, isChildRoute]);

  const counts = meta.counts || {
    all: services.length,
    approved: services.filter((s) => s.status === "approved" && !s.isPaused)
      .length,
    paused: services.filter((s) => s.isPaused).length,
    draft: services.filter((s) => s.status === "draft").length,
    pending: services.filter((s) => s.status === "pending").length,
    rejected: services.filter((s) => s.status === "rejected").length,
    archived: services.filter((s) => s.status === "archived").length,
  };

  const filtered = useMemo(() => {
    let rows = services;
    if (tab === "approved")
      rows = rows.filter((s) => s.status === "approved" && !s.isPaused);
    else if (tab === "paused") rows = rows.filter((s) => s.isPaused);
    else if (tab !== "all") rows = rows.filter((s) => s.status === tab);
    if (debouncedSearch) {
      const needle = debouncedSearch.toLowerCase();
      rows = rows.filter((s) =>
        `${s.title} ${s.description || ""}`.toLowerCase().includes(needle),
      );
    }
    return rows;
  }, [services, tab, debouncedSearch]);

  const eligibility = useMemo(
    () => deriveProviderEligibility({ provider, verificationRequests }),
    [provider, verificationRequests],
  );
  const canCreate = Boolean(verificationLoaded && eligibility.canCreateService);
  const identityBlocked =
    provider?.type === "company" && !eligibility.identityApproved;
  const categoryNoticeKey =
    eligibility.categoryState === "pending" ||
    eligibility.categoryState === "mixed"
      ? "provider.myServices.categoryPendingNotice"
      : eligibility.categoryState === "action_needed"
        ? "provider.myServices.categoryActionNotice"
        : "provider.myServices.categoryVerificationNotice";
  const blockedCta = (
    <Button to="/dashboard/verification" variant="secondary" icon={ShieldAlert}>
      {identityBlocked
        ? t("provider.myServices.verifyToAdd", "Verify company to add services")
        : t(
            "provider.myServices.verifyCategoryToAdd",
            "Verify a category to add services",
          )}
    </Button>
  );

  const togglePause = async (service) => {
    setBusyId(service.id);
    try {
      await pauseResumeService(
        service.id,
        service.isPaused ? "resume" : "pause",
      );
      setServices((rows) =>
        rows.map((row) =>
          row.id === service.id ? { ...row, isPaused: !row.isPaused } : row,
        ),
      );
      setMeta((current) => {
        if (!current.counts) return current;
        const nextCounts = { ...current.counts };
        if (service.isPaused) {
          nextCounts.paused = Math.max((nextCounts.paused || 0) - 1, 0);
          nextCounts.approved = (nextCounts.approved || 0) + 1;
        } else {
          nextCounts.approved = Math.max((nextCounts.approved || 0) - 1, 0);
          nextCounts.paused = (nextCounts.paused || 0) + 1;
        }
        return { ...current, counts: nextCounts };
      });
      showSnack(
        service.isPaused
          ? t("provider.myServices.liveAgain")
          : t("provider.myServices.paused"),
      );
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setBusyId(null);
    }
  };

  const submitForReview = async (service) => {
    setBusyId(service.id);
    try {
      await requestServiceApproval(service.id);
      setServices((rows) =>
        rows.map((row) =>
          row.id === service.id ? { ...row, status: "pending" } : row,
        ),
      );
      setMeta((current) => {
        if (!current.counts) return current;
        const nextCounts = { ...current.counts };
        const fromKey = service.status === "draft" ? "draft" : "rejected";
        if (Object.prototype.hasOwnProperty.call(nextCounts, fromKey)) {
          nextCounts[fromKey] = Math.max((nextCounts[fromKey] || 0) - 1, 0);
        }
        nextCounts.pending = (nextCounts.pending || 0) + 1;
        return { ...current, counts: nextCounts };
      });
      showSnack(t("provider.myServices.submitted"));
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setBusyId(null);
    }
  };

  const renderServiceActions = (service) => (
    <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
      <Button to={`/dashboard/services/${service.id}`}
          variant="secondary"
          icon={ExternalLink}
          style={{ padding: "5px 9px", fontSize: "12px" }}
        >
          {t("provider.common.view")}
        </Button>
      {!["pending", "archived"].includes(service.status) && (
        <Button to={`/dashboard/services/${service.id}/edit`}
            variant="secondary"
            icon={Pencil}
            style={{ padding: "5px 9px", fontSize: "12px" }}
          >
            {t("provider.common.edit")}
          </Button>
      )}
      <Button
        variant="ghost"
        icon={Share2}
        onClick={() => setShareService(service)}
        style={{ padding: "5px 9px", fontSize: "12px" }}
      >
        {t("provider.common.share", "Share")}
      </Button>
      {(service.status === "draft" || service.status === "rejected") && (
        <Button
          variant="primary"
          icon={Send}
          loading={busyId === service.id}
          onClick={() => submitForReview(service)}
          style={{ padding: "5px 9px", fontSize: "12px" }}
        >
          {t("provider.myServices.submit")}
        </Button>
      )}
      {service.status === "approved" &&
        profile?.role === "service_provider_root" && (
          <Button
            variant="ghost"
            icon={service.isPaused ? PlayCircle : PauseCircle}
            loading={busyId === service.id}
            onClick={() => togglePause(service)}
            style={{ padding: "5px 9px", fontSize: "12px" }}
          >
            {service.isPaused
              ? t("provider.myServices.resume")
              : t("provider.myServices.pause")}
          </Button>
        )}
    </div>
  );

  if (isChildRoute) return <Outlet />;

  return (
    <div className="ga-page-enter">
      {snack}
      <PageHeader
        title={t("provider.myServices.title")}
        subtitle={t("provider.myServices.subtitle")}
        actions={
          <>
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={loading}
              onClick={() => load(page, tab, debouncedSearch)}
            >
              {t("provider.common.refresh")}
            </Button>
            {canCreate ? (
              <Button to="/dashboard/services/new" icon={Plus}>{t("provider.myServices.add")}</Button>
            ) : (
              blockedCta
            )}
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      {!canCreate && (
        <div
          style={{
            display: "flex",
            gap: "9px",
            alignItems: "flex-start",
            background: "rgb(var(--c-amber-50))",
            border: "1px solid rgb(var(--c-amber-200))",
            borderRadius: "10px",
            padding: "10px 13px",
            marginBottom: "14px",
            color: "rgb(var(--c-amber-800))",
            fontSize: "12px",
            lineHeight: 1.55,
          }}
        >
          <ShieldAlert
            size={16}
            aria-hidden="true"
            style={{ flexShrink: 0, marginTop: "1px" }}
          />
          <span>
            {identityBlocked
              ? t(
                  "provider.myServices.verificationNotice",
                  "Company accounts can create services after identity verification is approved. Freelancers are not affected.",
                )
              : t(
                  categoryNoticeKey,
                  "Verify a category to add services. Only approved categories can be listed.",
                )}
          </span>
        </div>
      )}

      <ShareSheet
        isOpen={Boolean(shareService)}
        onClose={() => setShareService(null)}
        url={
          shareService && typeof window !== "undefined"
            ? `${window.location.origin}/service/${shareService.id}`
            : ""
        }
        title={shareService?.title || ""}
        description={shareService?.description || ""}
        image={shareService?.image || ""}
      />

      <div
        className="ga-grid-4"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        <StatCard
          label={t("provider.myServices.totalListings")}
          value={counts.all}
          hint={t("provider.myServices.allStatuses")}
          icon={Briefcase}
        />
        <StatCard
          label={t("provider.status.online")}
          value={counts.approved}
          hint={t("provider.myServices.liveVisible")}
          tone={C.green}
        />
        <StatCard
          label={t("provider.status.underReview")}
          value={counts.pending}
          hint={t("provider.myServices.beingChecked")}
          tone={C.warn}
        />
        <StatCard
          label={t("provider.myServices.drafts")}
          value={counts.draft}
          hint={t("provider.myServices.notSubmitted")}
          tone={C.muted}
        />
      </div>

      <Card>
        <CardHeader
          title={t("provider.myServices.manage")}
          subtitle={t("provider.myServices.shownOf", {
            shown: filtered.length,
            total: meta.total ?? services.length,
          })}
        />
        <FilterBar label={t("provider.myServices.filterAria")}>
          <div style={{ flex: "1 1 100%", minWidth: 0 }}>
            <StatusTabs
              ariaLabel={t("provider.myServices.manage")}
              items={TABS.map((item) => ({
                ...item,
                label: t(item.labelKey),
                count: counts[item.value],
              }))}
              value={tab}
              onChange={(nextTab) => {
                setTab(nextTab);
                setPage(1);
              }}
            />
          </div>
          <div
            style={{
              position: "relative",
              flex: "1 1 240px",
              minWidth: 0,
              maxWidth: "360px",
            }}
          >
            <Search
              size={14}
              color={C.muted}
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "11px",
                top: "50%",
                transform: "translateY(-50%)",
              }}
            />
            <Input
              placeholder={t("provider.myServices.searchPlaceholder")}
              aria-label={t("provider.myServices.searchAria")}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              style={{ paddingLeft: "31px" }}
            />
          </div>
        </FilterBar>

        {loading ? (
          <Loading label={t("provider.myServices.loading")} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={t("provider.myServices.emptyTitle")}
            text={t("provider.myServices.emptyText")}
            action={
              canCreate ? (
                <Button to="/dashboard/services/new" icon={Plus}>{t("provider.myServices.add")}</Button>
              ) : (
                blockedCta
              )
            }
          />
        ) : (
          <>
          <div style={{ overflowX: "auto" }} className="ga-scroll hidden lg:block">
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "12px",
              }}
            >
              <thead>
                <tr style={{ color: C.muted, textAlign: "left" }}>
                  {[
                    "provider.table.service",
                    "provider.table.type",
                    "provider.table.price",
                    "provider.table.rating",
                    "provider.table.status",
                    "provider.table.action",
                  ].map((headerKey) => (
                    <th
                      key={headerKey}
                      style={{
                        padding: "9px 14px",
                        fontSize: "12px",
                        fontWeight: 600,
                        borderBottom: `1px solid ${C.border}`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {t(headerKey)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((service) => {
                  const st = serviceStatus(service);
                  const price = priceOf(service);
                  return (
                    <tr key={service.id} className="ga-row">
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--paper-line))`,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "9px",
                          }}
                        >
                          <div
                            style={{
                              width: "38px",
                              height: "30px",
                              borderRadius: "7px",
                              background: service.image
                                ? `url(${service.image}) center/cover`
                                : C.soft,
                              flexShrink: 0,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: C.blue,
                            }}
                          >
                            {!service.image && <Briefcase size={14} />}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600 }}>
                              {service.title}
                            </div>
                            <div
                              style={{
                                fontSize: "12px",
                                color: C.muted,
                                maxWidth: "300px",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {service.description}
                            </div>
                            {service.status === "rejected" &&
                              service.rejectionReason && (
                                <div
                                  style={{
                                    fontSize: "12px",
                                    color: C.red,
                                    marginTop: "2px",
                                  }}
                                >
                                  {service.rejectionReason}
                                </div>
                              )}
                          </div>
                        </div>
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--paper-line))`,
                        }}
                      >
                        {isCourseService(service)
                          ? t("provider.type.course")
                          : t("provider.type.oneTimeShort")}
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--paper-line))`,
                          fontWeight: 700,
                        }}
                      >
                        {price === null ? "—" : money(price)}
                        {service.priceLocked && (
                          <div
                            style={{
                              fontSize: "12px",
                              fontWeight: 500,
                              color: C.muted,
                              marginTop: "2px",
                            }}
                          >
                            {t(
                              "provider.myServices.priceLocked",
                              "Price locked after purchase",
                            )}
                          </div>
                        )}
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--paper-line))`,
                        }}
                      >
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Star size={12} color="rgb(var(--c-amber-500))" />
                          {service.rating
                            ? Number(service.rating).toFixed(1)
                            : "—"}
                          <span style={{ color: C.muted, fontSize: "12px" }}>
                            ({service.totalReviews || 0})
                          </span>
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--paper-line))`,
                        }}
                      >
                        <Badge tone={st.tone}>{t(st.labelKey)}</Badge>
                      </td>
                      <td
                        style={{
                          padding: "11px 14px",
                          borderBottom: `1px solid rgb(var(--paper-line))`,
                        }}
                      >
                        {renderServiceActions(service)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="lg:hidden">
            {filtered.map((service) => {
              const st = serviceStatus(service);
              const price = priceOf(service);
              return (
                <div
                  key={service.id}
                  style={{
                    padding: "13px 14px",
                    borderBottom: `1px solid rgb(var(--paper-line))`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "9px" }}>
                    <div
                      style={{
                        width: "42px",
                        height: "34px",
                        borderRadius: "7px",
                        background: service.image
                          ? `url(${service.image}) center/cover`
                          : C.soft,
                        flexShrink: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: C.blue,
                      }}
                    >
                      {!service.image && <Briefcase size={15} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "13px", fontWeight: 600 }}>
                        {service.title}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: C.muted,
                          marginTop: "2px",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {service.description}
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "7px", marginTop: "7px" }}>
                        <Badge tone={st.tone}>{t(st.labelKey)}</Badge>
                        <span style={{ fontSize: "12px", color: C.muted }}>
                          {isCourseService(service)
                            ? t("provider.type.course")
                            : t("provider.type.oneTimeShort")}
                        </span>
                        <span style={{ fontSize: "12px", fontWeight: 700 }}>
                          {price === null ? "—" : money(price)}
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", fontSize: "12px", color: C.muted }}>
                          <Star size={11} color="rgb(var(--c-amber-500))" />
                          {service.rating ? Number(service.rating).toFixed(1) : "—"} ({service.totalReviews || 0})
                        </span>
                      </div>
                      {service.status === "rejected" && service.rejectionReason && (
                        <div style={{ fontSize: "12px", color: C.red, marginTop: "5px" }}>
                          {service.rejectionReason}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ marginTop: "11px" }}>
                    {renderServiceActions(service)}
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination
            page={meta.page || page}
            pages={meta.totalPages || 1}
            loading={loading}
            onPrevious={() => setPage(Math.max((meta.page || page) - 1, 1))}
            onNext={() => setPage((meta.page || page) + 1)}
          />
          </>
        )}
      </Card>
    </div>
  );
}
