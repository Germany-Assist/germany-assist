import React, { useCallback, useEffect, useState } from "react";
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
} from "lucide-react";
import { useProfile } from "../../../contexts/ProfileContext";
import { useT } from "../../../i18n";
import { getFinanceSummary, getMyEvents } from "../../../api/providerPortalApi";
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

const statusLabel = (order) => {
  if (order.dispute) return "home.disputed";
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

const quickActions = [
  {
    to: "/updated-dashboard/services/new",
    icon: PlusCircle,
    titleKey: "provider.quick.addServiceTitle",
    textKey: "provider.quick.addServiceText",
  },
  {
    to: "/updated-dashboard/events",
    icon: CalendarPlus,
    titleKey: "provider.quick.browseEventsTitle",
    textKey: "provider.quick.browseEventsText",
  },
  {
    to: "/updated-dashboard/clients",
    icon: UserPlus,
    titleKey: "provider.quick.inviteClientTitle",
    textKey: "provider.quick.inviteClientText",
  },
  {
    to: "/updated-dashboard/finance",
    icon: Wallet,
    titleKey: "home.withdraw",
    textKey: "provider.quick.withdrawText",
  },
];

export default function Dashboard() {
  const t = useT();
  const { profile } = useProfile();
  const [state, setState] = useState({ loading: true, error: "" });
  const [finance, setFinance] = useState(null);
  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);
  const [events, setEvents] = useState(null);

  const load = useCallback(async () => {
    setState({ loading: true, error: "" });
    const results = await Promise.allSettled([
      getFinanceSummary(),
      serviceProviderGetAllOrders({ limit: 6, page: 1 }),
      getAllServices({ limit: 100, page: 1 }),
      getMyEvents({ limit: 5 }),
    ]);
    const errors = results.filter((r) => r.status === "rejected");
    setFinance(results[0].status === "fulfilled" ? results[0].value : null);
    setOrders(
      results[1].status === "fulfilled" ? results[1].value.data || [] : [],
    );
    setServices(
      results[2].status === "fulfilled" ? results[2].value.data || [] : [],
    );
    setEvents(results[3].status === "fulfilled" ? results[3].value : null);
    setState({
      loading: false,
      error: errors.length ? errorText(errors[0].reason, t) : "",
    });
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  if (state.loading) return <Loading label={t("provider.dashboard.loading")} />;

  const activeOrders = orders.filter((o) => o.status === "active").length;
  const pendingOrders = orders.filter(
    (o) => o.status === "pending_acceptance" || o.status === "active",
  );
  const online = services.filter(
    (s) => s.status === "approved" && !s.isPaused,
  ).length;
  const underReview = services.filter((s) => s.status === "pending").length;
  const drafts = services.filter((s) => s.status === "draft").length;
  const firstName = profile?.firstName || "";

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
          <Link to="/updated-dashboard/services/new">
            <Button icon={PlusCircle}>
              {t("provider.dashboard.addService")}
            </Button>
          </Link>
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
        <StatCard
          label={t("home.availableBalance")}
          value={money(finance?.available ?? 0)}
          hint={t("home.readyToWithdraw")}
          icon={Wallet}
          tone={C.green}
        />
        <StatCard
          label={t("provider.stat.pendingEarnings")}
          value={money(finance?.escrow ?? 0)}
          hint={t("provider.stat.inEscrowUntilDelivery")}
          icon={Clock}
          tone={C.warn}
        />
        <StatCard
          label={t("provider.stat.thisMonth")}
          value={money(finance?.monthRevenue ?? 0)}
          hint={t("provider.stat.releasedToWallet")}
          icon={TrendingUp}
          tone={C.blue}
        />
        <StatCard
          label={t("home.activeOrders")}
          value={finance?.totalOrders ?? activeOrders}
          hint={t("provider.stat.inProgress", { count: activeOrders })}
          icon={ShoppingBag}
          tone={C.sky}
        />
      </div>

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
            title={t("provider.dashboard.actionNeeded")}
            subtitle={t("provider.dashboard.actionNeededHint")}
            actions={
              <Link
                to="/updated-dashboard/orders"
                style={{
                  fontSize: "11.5px",
                  color: C.blue,
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                {t("provider.dashboard.allOrders")}
              </Link>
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
                <div
                  key={order.orderId}
                  className="ga-row"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "11px 16px",
                    borderBottom: `1px solid rgba(10, 10, 10,0.06)`,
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
                  </div>
                  <Badge tone={statusTone(order.status)}>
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
                </div>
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
                <Star size={13} color="#D97706" />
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
                  to="/updated-dashboard/events"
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
              {finance?.openDisputes > 0 ? (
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
                    count: finance.openDisputes,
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
                  background: "#fff",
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
