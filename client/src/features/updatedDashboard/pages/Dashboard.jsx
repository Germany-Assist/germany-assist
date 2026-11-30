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
import {
  getFinanceSummary,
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

const statusLabel = (order) => {
  if (order.dispute) return "Disputed";
  switch (order.status) {
    case "active":
      return "Active";
    case "pending_acceptance":
      return "Pending";
    case "pending_completion":
      return "Delivered";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    case "refunded":
      return "Refunded";
    default:
      return order.status;
  }
};

const quickActions = [
  {
    to: "/updated-dashboard/services/new",
    icon: PlusCircle,
    title: "Add a service",
    text: "Create a new listing and request publish.",
  },
  {
    to: "/updated-dashboard/events",
    icon: CalendarPlus,
    title: "Browse events",
    text: "Free, recorded sessions from the platform team.",
  },
  {
    to: "/updated-dashboard/clients",
    icon: UserPlus,
    title: "Invite a client",
    text: "Share your personal signup link.",
  },
  {
    to: "/updated-dashboard/finance",
    icon: Wallet,
    title: "Withdraw funds",
    text: "Move your available balance to your bank.",
  },
];

export default function Dashboard() {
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
      error: errors.length ? errorText(errors[0].reason) : "",
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (state.loading) return <Loading label="Loading your dashboard…" />;

  const activeOrders = orders.filter((o) => o.status === "active").length;
  const pendingOrders = orders.filter(
    (o) => o.status === "pending_acceptance" || o.status === "active",
  );
  const online = services.filter(
    (s) => s.status === "approved" && !s.isPaused,
  ).length;
  const underReview = services.filter((s) => s.status === "pending").length;
  const drafts = services.filter((s) => s.status === "draft").length;
  const firstName = profile?.firstName || "there";

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      <PageHeader
        title={`Welcome back, ${firstName} 👋`}
        subtitle="Here is a live snapshot of your earnings, orders and listings."
        actions={
          <Link to="/updated-dashboard/services/new">
            <Button icon={PlusCircle}>Add service</Button>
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
          label="Available balance"
          value={money(finance?.available ?? 0)}
          hint="Ready to withdraw"
          icon={Wallet}
          tone={C.green}
        />
        <StatCard
          label="Pending earnings"
          value={money(finance?.escrow ?? 0)}
          hint="In escrow until delivery"
          icon={Clock}
          tone={C.warn}
        />
        <StatCard
          label="This month"
          value={money(finance?.monthRevenue ?? 0)}
          hint="Released to your wallet"
          icon={TrendingUp}
          tone={C.blue}
        />
        <StatCard
          label="Active orders"
          value={finance?.totalOrders ?? activeOrders}
          hint={`${activeOrders} in progress`}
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
            title="Action needed"
            subtitle="Orders that need your attention first"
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
                All orders →
              </Link>
            }
          />
          {pendingOrders.length === 0 ? (
            <EmptyState
              title="You're all caught up"
              text="No pending or active orders right now. New orders will appear here."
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
                    borderBottom: `1px solid rgba(2,76,238,0.06)`,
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
                      {order.serviceTitle || "Service order"}
                    </div>
                    <div style={{ fontSize: "11px", color: C.muted }}>
                      {order.client?.name || "Client"} · {formatDate(order.createdAt)}
                    </div>
                  </div>
                  <Badge tone={statusTone(order.status)}>
                    {statusLabel(order)}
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
            <CardHeader title="Your listings" subtitle="Live and pending services" />
            <div style={{ padding: "14px 16px", display: "grid", gap: "9px" }}>
              {[
                { label: "Online", value: online, tone: "green" },
                { label: "Under review", value: underReview, tone: "warn" },
                { label: "Draft", value: drafts, tone: "gray" },
              ].map((row) => (
                <div
                  key={row.label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "12.5px",
                  }}
                >
                  <span style={{ color: C.muted }}>{row.label}</span>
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
                  ? `${services.filter((s) => s.rating).length} rated listings`
                  : "No listings yet"}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Events"
              subtitle="Free live sessions from the Germany Assist team"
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
                  Browse →
                </Link>
              }
            />
            <div style={{ padding: "14px 16px", display: "grid", gap: "8px" }}>
              <MetricLine label="Active events" value={events?.stats?.active ?? 0} />
              <MetricLine
                label="Total registrations"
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
                  {finance.openDisputes} open dispute
                  {finance.openDisputes === 1 ? "" : "s"} under review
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
                  No open disputes
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Quick actions"
          subtitle="Everything you need to grow your practice"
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
                key={action.title}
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
                  {action.title}
                </div>
                <div
                  style={{
                    fontSize: "11px",
                    color: C.muted,
                    marginTop: "2px",
                    lineHeight: 1.45,
                  }}
                >
                  {action.text}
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
                  Open <ArrowRight size={11} />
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
