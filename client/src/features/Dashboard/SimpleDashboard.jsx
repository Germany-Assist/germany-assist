import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  MessageSquare,
  HelpCircle,
  LayoutDashboard,
  Users,
  Briefcase,
  ShoppingBag,
  Wallet,
  UserCircle,
  ShieldCheck,
  Heart,
  AlertCircle,
  CreditCard,
  Settings,
  LogOut,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import {
  MetricCard,
  ActionFeed,
  PendingOrders,
  OrdersTable,
  StatusBreakdown,
} from "../../components/ui/dashboard";
import { useT } from "../../i18n/index.jsx";

const navItems = [
  {
    icon: LayoutDashboard,
    label: "nav.dashboard",
    path: "/dashboard",
    active: true,
  },
  {
    icon: MessageSquare,
    label: "home.messages",
    path: "/dashboard/messages",
    badge: 5,
    badgeColor: "red",
  },
  {
    icon: Bell,
    label: "client.notifications.title",
    path: "/dashboard/notifications",
    badge: 3,
    badgeColor: "red",
  },
  {
    icon: ShoppingBag,
    label: "home.orders",
    path: "/dashboard/orders",
    badge: 14,
    badgeColor: "blue",
  },
  { icon: Briefcase, label: "home.myServices", path: "/dashboard/services" },
  {
    icon: Briefcase,
    label: "client.simple.myEvents",
    path: "/dashboard/events",
  },
  { icon: Users, label: "client.simple.clients", path: "/dashboard/clients" },
  { icon: Wallet, label: "home.finance", path: "/dashboard/finance" },
  { icon: HelpCircle, label: "client.simple.guide", path: "/guide" },
];

const accountItems = [
  {
    icon: UserCircle,
    label: "client.simple.profile",
    path: "/dashboard/profile",
  },
  {
    icon: AlertCircle,
    label: "client.simple.verificationCentre",
    path: "/dashboard/verification",
    badge: "!",
    badgeColor: "sky",
  },
  {
    icon: Settings,
    label: "client.simple.settings",
    path: "/dashboard/settings",
  },
];

export default function SimpleDashboard() {
  const t = useT();
  const navigate = useNavigate();

  // Sample data - replace with real data from props/API
  const kpis = {
    balance: "€2,340",
    pending: "€840",
    thisMonth: "€1,190",
    thisMonthGrowth: "+12%",
    activeOrders: 18,
  };

  const actionFeedItems = [
    {
      id: 1,
      type: "message",
      text: "Khalid Farouk sent a message about his dispute",
      urgent: "Urgent · Reply needed",
      time: "2m",
    },
    {
      id: 2,
      type: "order",
      text: "Lena's B2 Workshop awaiting your delivery confirmation",
      urgent: null,
      time: "30m",
    },
    {
      id: 3,
      type: "event",
      text: "Your German A1 session with Rami starts in 2h",
      urgent: null,
      time: "1h",
    },
    {
      id: 4,
      type: "warning",
      text: "3 orders are overdue — approve or decline pending requests",
      urgent: "Overdue",
      time: "3h",
    },
    {
      id: 5,
      type: "verification",
      text: "Verification Centre: 1 document requires re-upload",
      urgent: null,
      time: "Yesterday",
    },
  ];

  const pendingOrdersItems = [
    {
      id: 1,
      service: "German A2 Course",
      client: "Sophie Müller",
      orderId: "8770",
      amount: "€160",
      status: "pending",
    },
    {
      id: 2,
      service: "Doc Translation",
      client: "Maria Kovacs",
      orderId: "8801",
      amount: "€95",
      status: "pending",
    },
    {
      id: 3,
      service: "Visa Consulting",
      client: "Khalid Farouk",
      orderId: "8780",
      amount: "€150",
      status: "disputed",
    },
    {
      id: 4,
      service: "B1 Workshop",
      client: "Hans Weber",
      orderId: "8766",
      amount: "€200",
      status: "pending",
    },
    {
      id: 5,
      service: "German A1 Course",
      client: "Rami Al-Harbi",
      orderId: "8755",
      amount: "€180",
      status: "pending",
    },
  ];

  const statusBreakdownItems = [
    { status: "active", label: t("client.status.active"), count: 18 },
    { status: "pending", label: t("client.status.pending"), count: 7 },
    { status: "completed", label: t("client.status.completed"), count: 38 },
    { status: "disputed", label: t("home.disputed"), count: 3 },
  ];

  const ordersData = [
    {
      service: "German A2 Course",
      sub: "Course · 8 sessions",
      client: "Sophie Müller",
      clientId: "#CLT-0033",
      orderId: "#ORD-8770",
      date: "24 Mar 2026",
      due: "10 Apr",
      amount: "€160",
      status: "pending",
      isNew: true,
    },
    {
      service: "German A1 Course",
      sub: "Course · 12 sessions",
      client: "Rami Al-Harbi",
      clientId: "#CLT-0071",
      orderId: "#ORD-8755",
      date: "20 Mar 2026",
      due: "12 Apr",
      amount: "€180",
      status: "pending",
      isNew: true,
    },
    {
      service: "Visa Consulting",
      sub: "Consulting · 2 sessions",
      client: "Khalid Farouk",
      clientId: "#CLT-0042",
      orderId: "#ORD-8780",
      date: "18 Mar 2026",
      due: "08 Apr",
      amount: "€150",
      status: "disputed",
      isNew: false,
    },
    {
      service: "B2 Workshop",
      sub: "Workshop · 4 hours",
      client: "Lena Schmidt",
      clientId: "#CLT-0018",
      orderId: "#ORD-8742",
      date: "15 Mar 2026",
      due: "05 Apr",
      amount: "€200",
      status: "active",
      isNew: false,
    },
    {
      service: "A1 Course",
      sub: "Course · 10 sessions",
      client: "Hans Weber",
      clientId: "#CLT-0055",
      orderId: "#ORD-8721",
      date: "12 Mar 2026",
      due: "28 Mar",
      amount: "€220",
      status: "completed",
      isNew: false,
    },
  ];

  return (
    <div className="flex min-h-screen bg-[rgb(var(--paper-subtle))]">
      {/* SIDEBAR */}
      <aside className="w-56 bg-white border-r border-[rgb(var(--ink-900)_/_0.10)] flex flex-col fixed h-screen">
        {/* Logo */}
        <div className="p-4 border-b border-[rgb(var(--ink-900)_/_0.10)]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg border border-[rgb(var(--ink-900)_/_0.10)] flex flex-col overflow-hidden">
              <div className="flex-1 bg-black"></div>
              <div className="flex-1 bg-[#d60d2e]"></div>
              <div className="flex-1 bg-[#f6ce17]"></div>
            </div>
            <div>
              <div className="text-sm font-bold text-[rgb(var(--ink-900))] leading-tight">
                Germany Assist
              </div>
              <div className="text-[10px] text-[rgb(var(--ink-500))]">
                {t("client.simple.providerPortal")}
              </div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 overflow-y-auto">
          {navItems.map((item, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => navigate(item.path)}
              className={`flex w-full items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors mb-0.5 ${
                item.active
                  ? "bg-[rgb(var(--ink-900)_/_0.07)] text-[rgb(var(--ink-900))] font-medium"
                  : "text-[rgb(var(--ink-500))] hover:bg-[rgb(var(--ink-900)_/_0.07)] hover:text-[rgb(var(--ink-900))]"
              }`}
            >
              <item.icon size={15} />
              <span className="flex-1">{t(item.label)}</span>
              {item.badge && (
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                    item.badgeColor === "red"
                      ? "bg-[rgb(var(--c-red-600))] text-white"
                      : item.badgeColor === "blue"
                        ? "bg-[rgb(var(--ink-900))] text-white"
                        : "bg-[rgb(var(--ink-400))] text-white"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          ))}

          <div className="text-[9.5px] font-semibold uppercase text-[rgb(var(--ink-500))] mt-4 mb-2 px-3">
            {t("client.simple.account")}
          </div>
          {accountItems.map((item, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => navigate(item.path)}
              className="flex w-full items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer text-[rgb(var(--ink-500))] hover:bg-[rgb(var(--ink-900)_/_0.07)] hover:text-[rgb(var(--ink-900))] transition-colors mb-0.5"
            >
              <item.icon size={15} />
              <span className="flex-1">{t(item.label)}</span>
              {item.badge && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[rgb(var(--ink-400))] text-white">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Profile */}
        <div className="p-3 border-t border-[rgb(var(--ink-900)_/_0.10)]">
          <div className="flex items-center gap-2.5 p-2 rounded-lg cursor-pointer hover:bg-[rgb(var(--ink-900)_/_0.07)]">
            <div className="w-8 h-8 rounded-lg bg-[rgb(var(--ink-900))] flex items-center justify-center text-white text-xs font-bold">
              GA
            </div>
            <div className="flex-1">
              <div className="text-sm font-semibold text-[rgb(var(--ink-900))]">
                Germany Assist
              </div>
              <div className="text-[10.5px] text-[rgb(var(--ink-500))]">
                {t("home.roleProvider")}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 ml-56 p-6">
        {/* TOPBAR */}
        <div className="bg-white border-b border-[rgb(var(--ink-900)_/_0.10)] px-6 py-3 flex items-center gap-3 rounded-lg mb-5">
          <span className="text-sm font-semibold flex-1 text-[rgb(var(--ink-900))]">
            {t("nav.dashboard")}
          </span>

          {/* Period Pill */}
          <div className="flex bg-[rgb(var(--paper-subtle))] border border-[rgb(var(--ink-900)_/_0.10)] rounded-lg overflow-hidden">
            <button className="px-3 py-1.5 text-[11.5px] bg-[rgb(var(--ink-900))] text-white font-medium">
              {t("client.simple.thisMonth")}
            </button>
            <button className="px-3 py-1.5 text-[11.5px] text-[rgb(var(--ink-500))] hover:text-[rgb(var(--ink-900))]">
              {t("client.simple.lastMonth")}
            </button>
            <button className="px-3 py-1.5 text-[11.5px] text-[rgb(var(--ink-500))] hover:text-[rgb(var(--ink-900))]">
              {t("client.simple.custom")}
            </button>
          </div>

          <button
            aria-label={t("client.notifications.title")}
            className="w-8 h-8 rounded-lg border border-[rgb(var(--ink-900)_/_0.10)] flex items-center justify-center text-[rgb(var(--ink-500))] hover:text-[rgb(var(--ink-900))]"
          >
            <Bell size={16} aria-hidden="true" />
          </button>
          <button
            aria-label={t("home.messages")}
            className="w-8 h-8 rounded-lg border border-[rgb(var(--ink-900)_/_0.10)] flex items-center justify-center text-[rgb(var(--ink-500))] hover:text-[rgb(var(--ink-900))]"
          >
            <MessageSquare size={16} aria-hidden="true" />
          </button>
          <button
            aria-label={t("client.simple.help")}
            className="w-8 h-8 rounded-lg border border-[rgb(var(--ink-900)_/_0.10)] flex items-center justify-center text-[rgb(var(--ink-500))] hover:text-[rgb(var(--ink-900))]"
          >
            <HelpCircle size={16} aria-hidden="true" />
          </button>
          <div className="w-8 h-8 rounded-lg bg-[rgb(var(--ink-900))] flex items-center justify-center text-white text-xs font-bold">
            GA
          </div>
        </div>

        {/* KPI GRID */}
        <div className="grid grid-cols-4 gap-3 mb-5">
          <MetricCard
            type="balance"
            label={t("home.availableBalance")}
            value={kpis.balance}
            subValue={t("home.readyToWithdraw")}
            variant="primary"
            action={t("home.withdraw")}
          />
          <MetricCard
            type="pending"
            label={t("client.simple.pendingEarnings")}
            value={kpis.pending}
            subValue={{ trend: "escrow", label: t("home.inEscrow") }}
            variant="warning"
          />
          <MetricCard
            type="thisMonth"
            label={t("client.simple.thisMonth")}
            value={kpis.thisMonth}
            subValue={{
              trend: "up",
              label: t("client.simple.vsLast", null, {
                value: kpis.thisMonthGrowth,
              }),
            }}
            variant="success"
          />
          <MetricCard
            type="activeOrders"
            label={t("home.activeOrders")}
            value={kpis.activeOrders}
            subValue={{
              trend: "progress",
              label: t("client.simple.inProgress"),
            }}
          />
        </div>

        {/* MIDDLE GRID */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {/* Action Needed */}
          <div className="bg-white border border-[rgb(var(--ink-900)_/_0.10)] rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                <div className="text-[13px] font-semibold text-[rgb(var(--ink-900))]">
                  {t("client.simple.actionNeeded")}
                </div>
              </div>
              <span className="text-[9.5px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                {t("client.simple.items", null, {
                  count: actionFeedItems.length,
                })}
              </span>
            </div>
            <ActionFeed
              items={actionFeedItems}
              onItemClick={(item) =>
                navigate(
                  item.type === "message"
                    ? "/dashboard/messages"
                    : "/dashboard/orders",
                )
              }
            />
          </div>

          {/* Pending Orders */}
          <div className="bg-white border border-[rgb(var(--ink-900)_/_0.10)] rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-[13px] font-semibold text-[rgb(var(--ink-900))]">
                {t("client.simple.pendingOrders")}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[9.5px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                  {t("client.simple.pendingCount", null, {
                    count: pendingOrdersItems.length,
                  })}
                </span>
                <span
                  onClick={() => navigate("/dashboard/orders")}
                  className="text-[11px] text-[rgb(var(--ink-900))] font-medium cursor-pointer hover:underline"
                >
                  {t("home.viewAll")} →
                </span>
              </div>
            </div>
            <PendingOrders
              items={pendingOrdersItems}
              onItemClick={() => navigate("/dashboard/orders")}
            />
          </div>

          {/* Status Breakdown */}
          <div className="bg-white border border-[rgb(var(--ink-900)_/_0.10)] rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-[13px] font-semibold text-[rgb(var(--ink-900))]">
                {t("client.simple.statusBreakdown")}
              </div>
            </div>
            <StatusBreakdown
              items={statusBreakdownItems}
              onItemClick={() => navigate("/dashboard/orders")}
            />
          </div>
        </div>

        {/* ORDERS TABLE */}
        <OrdersTable
          data={ordersData}
          onRowClick={() => navigate("/dashboard/orders")}
        />
      </main>
    </div>
  );
}
