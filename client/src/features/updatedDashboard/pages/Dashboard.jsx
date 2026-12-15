import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Wallet,
  Clock,
  TrendingUp,
  Briefcase,
  CalendarPlus,
  UserPlus,
  PlusCircle,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Star,
  ShoppingBag,
  Users,
  ChevronRight,
  Info,
  Award,
  RefreshCw,
} from "lucide-react";
import { useProfile } from "../../../contexts/ProfileContext";
import { useT } from "../../../i18n";
import { providerFlags } from "../../../utils/providerAccess";
import {
  deadlineStatus,
  primaryOrderDeadline,
} from "../../../utils/orderDeadline";
import {
  getFinanceSummary,
  getMyBadges,
  getMyEvents,
} from "../../../api/providerPortalApi";
import {
  getAllServices,
  serviceProviderGetAllOrders,
} from "../../../api/serviceProviderApis";
import {
  PageHeader,
  Card,
  CardHeader,
  StatCard,
  Badge,
  Button,
  Loading,
  ErrorBox,
  EmptyState,
  money,
  formatDate,
  errorText,
  C,
} from "../ui";

const statusTone = (status) => {
  switch (status) {
    case "active":
      return "blue";
    case "pending_completion":
      return "warn";
    case "completed":
      return "green";
    case "cancelled":
    case "refunded":
      return "red";
    default:
      return "gray";
  }
};

const hasOpenDispute = (order) =>
  Boolean(
    order.dispute &&
      ["open", "in_review"].includes(
        String(order.dispute.status || "").toLowerCase(),
      ),
  );

const statusLabel = (order) => {
  if (hasOpenDispute(order)) return "home.disputed";
  switch (order.status) {
    case "active":
      return "provider.status.active";
    case "pending_acceptance":
      return "provider.status.pending";
    case "pending_completion":
      return "provider.status.delivered";
    case "completed":
      return "provider.status.completed";
    case "cancelled":
      return "provider.status.cancelled";
    case "refunded":
      return "provider.status.refunded";
    default:
      return order.status;
  }
};

const listingStatus = (service) => {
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
};

const baseQuickActions = [
  {
    to: "/dashboard/services/new",
    icon: PlusCircle,
    titleKey: "provider.quick.addServiceTitle",
    textKey: "provider.quick.addServiceText",
  },
  {
    to: "/dashboard/events",
    icon: CalendarPlus,
    titleKey: "provider.quick.browseEventsTitle",
    textKey: "provider.quick.browseEventsText",
  },
];

export default function Dashboard() {
  const t = useT();
  const { profile } = useProfile();
  const flags = providerFlags(profile);
  const { canAccessFinance, canInviteTeam, isOwner } = flags;
  const quickActions = [
    ...baseQuickActions,
    ...(canInviteTeam
      ? [
          {
            to: "/dashboard/team",
            icon: UserPlus,
            titleKey: "provider.quick.inviteTeamTitle",
            textKey: "provider.quick.inviteTeamText",
          },
        ]
      : []),
    ...(canAccessFinance
      ? [
          isOwner
            ? {
                to: "/dashboard/finance",
                icon: Wallet,
                titleKey: "home.withdraw",
                textKey: "provider.quick.withdrawText",
              }
            : {
                to: "/dashboard/finance",
                icon: Wallet,
                titleKey: "provider.quick.viewFinanceTitle",
                textKey: "provider.quick.viewFinanceText",
              },
        ]
      : []),
  ];
  const [state, setState] = useState({ loading: true, error: "" });
  const [finance, setFinance] = useState(null);
  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);
  const [serviceCounts, setServiceCounts] = useState(null);
  const [events, setEvents] = useState(null);
  const [badges, setBadges] = useState([]);
  const [actionTipOpen, setActionTipOpen] = useState(false);
  const [actionTipDismissed, setActionTipDismissed] = useState(false);
  const actionTipRef = useRef(null);
  const loadRequestRef = useRef(0);

  useEffect(() => {
    if (!actionTipOpen) return undefined;
    const close = () => {
      setActionTipOpen(false);
      setActionTipDismissed(true);
      if (
        actionTipRef.current?.contains(document.activeElement) &&
        typeof document.activeElement.blur === "function"
      ) {
        document.activeElement.blur();
      }
    };
    const closeOnOutside = (event) => {
      if (!actionTipRef.current?.contains(event.target)) close();
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [actionTipOpen]);

  const load = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    setState({ loading: true, error: "" });
    const results = await Promise.allSettled([
      canAccessFinance ? getFinanceSummary() : Promise.resolve(null),
      serviceProviderGetAllOrders({ limit: 12, page: 1 }),
      serviceProviderGetAllOrders({
        status: "pending_acceptance",
        limit: 12,
        page: 1,
      }),
      getAllServices({ limit: 100, page: 1 }),
      getMyEvents({ limit: 5 }),
      getMyBadges(),
    ]);
    if (requestId !== loadRequestRef.current) return;
    const errors = results.filter((r) => r.status === "rejected");
    setFinance(results[0].status === "fulfilled" ? results[0].value : null);

    // The default provider order feed excludes pending acceptance requests, so
    // fetch those separately and merge them into the action queue.
    const primaryOrders =
      results[1].status === "fulfilled" ? results[1].value.data || [] : [];
    const pendingAcceptance =
      results[2].status === "fulfilled" ? results[2].value.data || [] : [];
    const orderMap = new Map();
    [...pendingAcceptance, ...primaryOrders].forEach((order) => {
      if (order?.orderId && !orderMap.has(order.orderId)) {
        orderMap.set(order.orderId, order);
      }
    });
    setOrders([...orderMap.values()]);
    setServices(
      results[3].status === "fulfilled" ? results[3].value.data || [] : [],
    );
    setServiceCounts(
      results[3].status === "fulfilled"
        ? results[3].value.counts || null
        : null,
    );
    setEvents(results[4].status === "fulfilled" ? results[4].value : null);
    setBadges(
      results[5].status === "fulfilled"
        ? results[5].value?.data || []
        : [],
    );
    setState({
      loading: false,
      error: errors.length ? errorText(errors[0].reason, t) : "",
    });
  }, [canAccessFinance, t]);

  useEffect(() => {
    load();
  }, [load]);

  if (state.loading) return <Loading label={t("provider.dashboard.loading")} />;

  const activeOrders = orders.filter((o) => o.status === "active").length;
  const pendingOrders = orders.filter(
    (o) =>
      hasOpenDispute(o) ||
      ["pending_acceptance", "active"].includes(o.status),
  );
  const online =
    serviceCounts?.approved ??
    services.filter((s) => s.status === "approved" && !s.isPaused).length;
  const underReview =
    serviceCounts?.pending ??
    services.filter((s) => s.status === "pending").length;
  const drafts =
    serviceCounts?.draft ??
    services.filter((s) => s.status === "draft").length;
  const totalServices = serviceCounts?.all ?? services.length;
  const totalActiveStudents =
    finance?.activeStudents ??
    services.reduce(
      (sum, service) => sum + (Number(service.activeStudents) || 0),
      0,
    );
  const firstName = profile?.firstName || "";
  const pendingAcceptanceCount = orders.filter(
    (order) => order.status === "pending_acceptance",
  ).length;
  const openDisputesCount =
    finance?.openDisputes ?? orders.filter(hasOpenDispute).length;

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      <PageHeader
        title={
          firstName
            ? t("provider.dashboard.welcome", { name: firstName })
            : t("provider.dashboard.welcomeAnonymous")
        }
        subtitle={t("provider.dashboard.subtitle")}
        actions={
          <>
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={state.loading}
              onClick={load}
            >
              {t("provider.common.refresh")}
            </Button>
            <Button to="/dashboard/services/new" icon={PlusCircle}>
                {t("provider.dashboard.addService")}
              </Button>
          </>
        }
      />

      <ErrorBox>{state.error}</ErrorBox>

      <div
        className="ga-grid-4"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        {canAccessFinance ? (
          <>
            <StatCard
              label={t("home.availableBalance")}
              value={finance ? money(finance.available ?? 0) : "—"}
              hint={t("home.readyToWithdraw")}
              icon={Wallet}
              tone={C.green}
            />
            <StatCard
              label={t("provider.stat.pendingEarnings")}
              value={finance ? money(finance.escrow ?? 0) : "—"}
              hint={
                finance?.platformFeePercent !== undefined
                  ? t(
                      "provider.finance.pendingNetHint",
                      "Net after {percent}% Germany Assist fee",
                      { percent: finance.platformFeePercent },
                    )
                  : t("provider.stat.inEscrowUntilDelivery")
              }
              icon={Clock}
              tone={C.warn}
            />
            <StatCard
              label={t("provider.stat.thisMonth")}
              value={finance ? money(finance.monthRevenue ?? 0) : "—"}
              hint={t("provider.stat.releasedToWallet")}
              icon={TrendingUp}
              tone={C.blue}
            />
            <StatCard
              label={t("provider.dashboard.totalOrders", "Total orders")}
              value={finance?.totalOrders ?? "—"}
              hint={t("provider.stat.inProgress", { count: activeOrders })}
              icon={ShoppingBag}
              tone={C.sky}
            />
          </>
        ) : (
          <>
            <StatCard
              label={t("home.activeOrders")}
              value={activeOrders}
              hint={t("provider.stat.inProgress", { count: activeOrders })}
              icon={ShoppingBag}
              tone={C.blue}
            />
            <StatCard
              label={t("home.ordersToAccept")}
              value={pendingAcceptanceCount}
              icon={Clock}
              tone={C.warn}
            />
            <StatCard
              label={t("provider.status.online")}
              value={online}
              hint={t("provider.finance.liveListings")}
              icon={Briefcase}
              tone={C.green}
            />
            <StatCard
              label={t("home.listedServices")}
              value={totalServices}
              icon={TrendingUp}
              tone={C.sky}
            />
          </>
        )}
      </div>

      <Card style={{ marginBottom: "16px", padding: "11px 16px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              fontSize: "12px",
              fontWeight: 700,
              color: C.text,
            }}
          >
            <Award size={14} color={C.blue} aria-hidden="true" />
            {t("provider.profile.badgesTitle", "Badges")}
          </span>
          {badges.length === 0 ? (
            <span style={{ fontSize: "11.5px", color: C.muted }}>
              {t(
                "provider.dashboard.noBadges",
                "No badges yet — complete verification to earn qualification badges",
              )}
            </span>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {badges.map((badge) => (
                <span
                  key={badge.id || badge.key || badge.name}
                  title={badge.description || undefined}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    border: `1px solid ${C.border}`,
                    background: C.light,
                    borderRadius: "999px",
                    padding: "3px 9px",
                    fontSize: "11px",
                    fontWeight: 600,
                    color: C.text,
                    maxWidth: "100%",
                  }}
                >
                  <span aria-hidden="true">{badge.icon || "🏅"}</span>
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {badge.name || badge.key}
                  </span>
                  {badge.kind === "performance" && (
                    <span style={{ fontSize: "9.5px", color: C.warn }}>
                      {t(
                        "provider.profile.performanceBadge",
                        "Performance",
                      )}
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}
          <Link
            to="/dashboard/verification"
            style={{
              marginInlineStart: "auto",
              fontSize: "11.5px",
              color: C.blue,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            {t("home.verification")}
          </Link>
        </div>
      </Card>

      <Card style={{ marginBottom: "16px" }}>
        <CardHeader
          title={t("provider.dashboard.servicesPanelTitle")}
          subtitle={t("provider.dashboard.servicesPanelHint")}
          actions={
            <>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 9px",
                  borderRadius: "999px",
                  background: C.soft,
                  color: C.text,
                  fontSize: "11px",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
              >
                <Users size={12} />
                {t("provider.dashboard.activeStudents", {
                  count: totalActiveStudents,
                })}
              </span>
              <Link
                to="/dashboard/services"
                style={{
                  fontSize: "11.5px",
                  color: C.blue,
                  fontWeight: 600,
                  textDecoration: "none",
                  alignSelf: "center",
                }}
              >
                {t("provider.dashboard.allServices")}
              </Link>
            </>
          }
        />
        {services.length === 0 ? (
          <EmptyState
            title={t("provider.dashboard.noServices")}
            text={t("provider.dashboard.noServicesText")}
            action={
              <Button to="/dashboard/services/new" icon={PlusCircle}>
                  {t("provider.dashboard.addService")}
                </Button>
            }
          />
        ) : (
          <div>
            {services.slice(0, 6).map((service) => {
              const st = listingStatus(service);
              const rating = service.rating ? Number(service.rating) : null;
              return (
                <Link
                  key={service.id}
                  to={`/dashboard/services/${service.id}`}
                  className="ga-row ga-service-row"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "11px 16px",
                    borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                    textDecoration: "none",
                    color: "inherit",
                  }}
                >
                  <div
                    style={{
                      width: "38px",
                      height: "32px",
                      borderRadius: "8px",
                      background: service.image
                        ? `url(${service.image}) center/cover`
                        : C.soft,
                      color: C.blue,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {!service.image && <Briefcase size={14} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: "12.5px",
                        fontWeight: 600,
                        color: C.text,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {service.title}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        marginTop: "2px",
                        fontSize: "11px",
                        color: C.muted,
                      }}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "3px",
                        }}
                        aria-label={t("provider.dashboard.ratingAria", {
                          rating: rating ? rating.toFixed(1) : "—",
                          count: service.totalReviews || 0,
                        })}
                      >
                        <Star
                          size={12}
                          color="rgb(var(--c-amber-600))"
                          fill={rating ? "rgb(var(--c-amber-600))" : "none"}
                        />
                        {rating ? rating.toFixed(1) : "—"}
                        <span>({service.totalReviews || 0})</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "3px",
                        }}
                      >
                        <Users size={11} />
                        {t("provider.dashboard.activeCount", {
                          count: Number(service.activeStudents) || 0,
                        })}
                      </span>
                    </div>
                  </div>
                  <Badge tone={st.tone}>{t(st.labelKey)}</Badge>
                  <ChevronRight size={15} color={C.muted} aria-hidden="true" />
                </Link>
              );
            })}
            {totalServices > 6 && (
              <div style={{ padding: "10px 16px", textAlign: "center" }}>
                <Link
                  to="/dashboard/services"
                  style={{
                    fontSize: "11.5px",
                    color: C.blue,
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  {t("provider.dashboard.viewAllServices", {
                    count: totalServices,
                  })}
                </Link>
              </div>
            )}
          </div>
        )}
      </Card>

      <div
        className="ga-grid-2"
        style={{
          display: "grid",
          gridTemplateColumns: "1.4fr 1fr",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        <Card>
          <CardHeader
            title={
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                {t("provider.dashboard.actionNeeded")}
                <span
                  className={`ga-action-tip${actionTipOpen ? " is-open" : ""}${actionTipDismissed ? " is-dismissed" : ""}`}
                  ref={actionTipRef}
                  onPointerLeave={() => setActionTipDismissed(false)}
                >
                  <button
                    type="button"
                    className="ga-action-tip__trigger"
                    aria-label={t(
                      "provider.dashboard.actionNeededTipAria",
                    )}
                    aria-describedby="ga-action-needed-tip"
                    aria-expanded={actionTipOpen}
                    onClick={() => {
                      if (actionTipOpen) {
                        setActionTipOpen(false);
                        setActionTipDismissed(true);
                        document.activeElement?.blur?.();
                      } else {
                        setActionTipDismissed(false);
                        setActionTipOpen(true);
                      }
                    }}
                  >
                    <Info size={13} aria-hidden="true" />
                  </button>
                  <span
                    role="tooltip"
                    id="ga-action-needed-tip"
                    className="ga-action-tip__bubble"
                  >
                    {t("provider.dashboard.actionNeededTip")}
                  </span>
                </span>
              </span>
            }
            subtitle={
              pendingOrders.length
                ? t("provider.dashboard.actionNeededCount", {
                    count: pendingOrders.length,
                  })
                : t("provider.dashboard.actionNeededHint")
            }
            actions={
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                {pendingAcceptanceCount > 0 && (
                  <Link
                    to="/dashboard/orders?status=pending_acceptance"
                    style={{
                      fontSize: "11.5px",
                      color: C.warn,
                      fontWeight: 700,
                      textDecoration: "none",
                    }}
                  >
                    {t("home.ordersToAccept", "Orders to accept")}
                  </Link>
                )}
                <Link
                  to="/dashboard/orders"
                  style={{
                    fontSize: "11.5px",
                    color: C.blue,
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  {t("provider.dashboard.allOrders")}
                </Link>
              </div>
            }
          />
          {pendingOrders.length === 0 ? (
            <EmptyState
              title={t("home.allCaughtUp")}
              text={t("provider.dashboard.noPendingOrders")}
            />
          ) : (
            <div>
              {pendingOrders.slice(0, 5).map((order) => (
                <Link
                  key={order.orderId}
                  to={`/dashboard/orders/${order.orderId}`}
                  className="ga-row"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "11px 16px",
                    borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                    textDecoration: "none",
                    color: "inherit",
                  }}
                >
                  <div
                    style={{
                      width: "30px",
                      height: "30px",
                      borderRadius: "8px",
                      background: C.soft,
                      color: C.blue,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <ShoppingBag size={14} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: "12.5px",
                        fontWeight: 600,
                        color: C.text,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {order.serviceTitle || t("provider.common.serviceOrder")}
                    </div>
                    <div style={{ fontSize: "11px", color: C.muted }}>
                      {order.client?.name || t("home.roleClient")} ·{" "}
                      {formatDate(order.createdAt)}
                    </div>
                    {(() => {
                      const deadline = primaryOrderDeadline(order);
                      if (!deadline) return null;
                      const state = deadlineStatus(deadline.date);
                      return (
                        <div
                          style={{
                            fontSize: "10.5px",
                            marginTop: "2px",
                            color:
                              state === "overdue"
                                ? C.red
                                : state === "soon"
                                  ? C.warn
                                  : C.muted,
                            fontWeight: state === "overdue" ? 600 : 400,
                          }}
                        >
                          {t(deadline.labelKey, {
                            date: formatDate(deadline.date),
                          })}
                          {state === "overdue"
                            ? ` · ${t("order.deadline.overdue", "Overdue")}`
                            : state === "soon"
                              ? ` · ${t("order.deadline.soon", "Due soon")}`
                              : ""}
                        </div>
                      );
                    })()}
                  </div>
                  <Badge
                    tone={
                      hasOpenDispute(order) ? "red" : statusTone(order.status)
                    }
                  >
                    {t(statusLabel(order))}
                  </Badge>
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      minWidth: "58px",
                      textAlign: "right",
                    }}
                  >
                    {money(order.amount)}
                  </div>
                  <ChevronRight
                    size={14}
                    color={C.muted}
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <div style={{ display: "grid", gap: "12px" }}>
          <Card>
            <CardHeader
              title={t("provider.dashboard.yourListings")}
              subtitle={t("provider.dashboard.yourListingsHint")}
            />
            <div style={{ padding: "14px 16px", display: "grid", gap: "9px" }}>
              {[
                {
                  labelKey: "provider.status.online",
                  value: online,
                  tone: "green",
                },
                {
                  labelKey: "provider.status.underReview",
                  value: underReview,
                  tone: "warn",
                },
                {
                  labelKey: "provider.status.draft",
                  value: drafts,
                  tone: "gray",
                },
              ].map((row) => (
                <div
                  key={row.labelKey}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "12.5px",
                  }}
                >
                  <span style={{ color: C.muted }}>{t(row.labelKey)}</span>
                  <Badge tone={row.tone}>{row.value}</Badge>
                </div>
              ))}
              <div
                style={{
                  borderTop: `1px solid ${C.border}`,
                  marginTop: "4px",
                  paddingTop: "9px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "11.5px",
                  color: C.muted,
                }}
              >
                <Star size={13} color="rgb(var(--c-amber-600))" />
                {services.length
                  ? t("provider.dashboard.ratedListings", {
                      count: services.filter((s) => s.rating).length,
                    })
                  : t("provider.dashboard.noListings")}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title={t("home.events")}
              subtitle={t("provider.dashboard.eventsHint")}
              actions={
                <Link
                  to="/dashboard/events"
                  style={{
                    fontSize: "11.5px",
                    color: C.blue,
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  {t("provider.dashboard.browse")}
                </Link>
              }
            />
            <div style={{ padding: "14px 16px", display: "grid", gap: "8px" }}>
              <MetricLine
                label={t("provider.stat.activeEvents")}
                value={events?.stats?.active ?? 0}
              />
              <MetricLine
                label={t("provider.stat.totalRegistrations")}
                value={events?.stats?.totalRegistrations ?? 0}
              />
              {openDisputesCount > 0 ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "11.5px",
                    color: C.red,
                    marginTop: "2px",
                  }}
                >
                  <AlertTriangle size={13} />
                  {t("provider.dashboard.disputesUnderReview", {
                    count: openDisputesCount,
                  })}
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "11.5px",
                    color: C.green,
                  }}
                >
                  <ShieldCheck size={13} />
                  {t("provider.dashboard.noOpenDisputes")}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          title={t("provider.dashboard.quickActions")}
          subtitle={t("provider.dashboard.quickActionsHint")}
        />
        <div
          className="ga-grid-4"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: "8px",
            padding: "12px 16px 16px",
          }}
        >
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.titleKey}
                to={action.to}
                style={{
                  textDecoration: "none",
                  border: `1px solid ${C.border}`,
                  borderRadius: "10px",
                  padding: "12px",
                  color: C.text,
                  background: "rgb(var(--paper))",
                  transition: "all 0.15s",
                }}
              >
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "8px",
                    background: C.soft,
                    color: C.blue,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "8px",
                  }}
                >
                  <Icon size={15} />
                </div>
                <div style={{ fontSize: "12.5px", fontWeight: 600 }}>
                  {t(action.titleKey)}
                </div>
                <div
                  style={{
                    fontSize: "11px",
                    color: C.muted,
                    marginTop: "2px",
                    lineHeight: 1.45,
                  }}
                >
                  {t(action.textKey)}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "3px",
                    color: C.blue,
                    fontSize: "11px",
                    fontWeight: 600,
                    marginTop: "8px",
                  }}
                >
                  {t("provider.common.open")} <ArrowRight size={11} />
                </div>
              </Link>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function MetricLine({ label, value }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        fontSize: "12.5px",
      }}
    >
      <span style={{ color: C.muted }}>{label}</span>
      <span style={{ fontWeight: 600 }}>{value}</span>
    </div>
  );
}
