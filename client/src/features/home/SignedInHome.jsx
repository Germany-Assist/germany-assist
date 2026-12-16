import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  Heart,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserCircle,
  Users,
  Wallet,
} from "lucide-react";
import { useProfile } from "../../contexts/ProfileContext";
import { useT } from "../../i18n";
import { providerFlags } from "../../utils/providerAccess";
import {
  fetchClientOrders,
  fetchClientDisputes,
} from "../../api/clientUserApis";
import {
  getFinanceSummary,
  getPublicEvents,
  getConversations,
} from "../../api/providerPortalApi";
import {
  getAllServices,
  serviceProviderGetAllOrders,
} from "../../api/serviceProviderApis";
import {
  getAllFinanceStatistical,
  getAllOrders,
  getAllRequests,
  getAllServicesStatistical,
} from "../../api/adminApis";
import { money, formatDate } from "../updatedDashboard/ui";
import { primaryOrderDeadline } from "../../utils/orderDeadline";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];
const ADMIN_ROLES = ["admin", "super_admin"];
const OPEN_DISPUTE_STATUSES = new Set(["open", "in_review"]);

const STATUS_LABEL_KEYS = {
  active: "public.orderStatus.active",
  pending_acceptance: "public.orderStatus.pending",
  pending_completion: "public.orderStatus.delivered",
  completed: "public.orderStatus.completed",
  cancelled: "public.orderStatus.cancelled",
  refunded: "public.orderStatus.refunded",
};

const STATUS_LABEL_FALLBACKS = {
  active: "Active",
  pending_acceptance: "Pending",
  pending_completion: "Delivered",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

function statusBadge(status, hasDispute) {
  if (hasDispute) return "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
  switch (status) {
    case "active":
      return "bg-ink-50 text-ink-900 ring-1 ring-ink-200";
    case "pending_acceptance":
    case "pending_completion":
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
    case "completed":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
    default:
      return "bg-ink-100 text-ink-600 ring-1 ring-ink-200";
  }
}

function greetingKey() {
  const hour = new Date().getHours();
  if (hour < 12) return "home.goodMorning";
  if (hour < 18) return "home.goodAfternoon";
  return "home.goodEvening";
}

function initials(profile) {
  const name = [profile?.firstName, profile?.lastName]
    .filter(Boolean)
    .join(" ");
  if (!name) return "GA";
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function conversationName(conversation, fallback) {
  const participant = (conversation?.participants || [])[0];
  return participant?.name || participant?.email || fallback;
}

// eslint-disable-next-line no-unused-vars
function StatRow({ icon: Icon, label, value, hint, to }) {
  const content = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-paper-line bg-white text-ink-900">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-ink-500">
          {label}
        </span>
        <span className="block text-lg font-medium leading-tight text-ink-950 tabular-nums">
          {value}
        </span>
        {hint && <span className="block text-xs text-ink-500">{hint}</span>}
      </span>
      {to && (
        <ArrowRight
          className="h-4 w-4 shrink-0 text-ink-400"
          aria-hidden="true"
        />
      )}
    </>
  );

  if (!to) {
    return (
      <div className="flex items-center gap-3 rounded-xl p-2">{content}</div>
    );
  }

  return (
    <Link
      to={to}
      className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-ink-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
    >
      {content}
    </Link>
  );
}

// eslint-disable-next-line no-unused-vars
function QuickLink({ icon: Icon, label, to }) {
  return (
    <Link
      to={to}
      className="flex min-h-11 items-center gap-2.5 rounded-lg border border-ink-300 bg-white px-3 py-2.5 text-[13px] font-medium text-ink-700 transition-colors hover:border-ink-400 hover:bg-paper-subtle hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
    >
      <Icon className="h-4 w-4 text-ink-900" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </Link>
  );
}

export default function SignedInHome() {
  const { profile } = useProfile();
  const t = useT();
  const role = profile?.role || "client";
  const isProvider = PROVIDER_ROLES.includes(role);
  const isAdmin = ADMIN_ROLES.includes(role);
  const flags = providerFlags(profile);
  const canAccessFinance = isProvider && flags.canAccessFinance;
  const canInviteTeam = isProvider && flags.canInviteTeam;
  const isProviderOwner = isProvider && flags.isOwner;
  const dashboardHref = "/dashboard";
  const ordersHref = "/dashboard/orders";

  const [data, setData] = useState({
    orders: [],
    disputes: [],
    events: [],
    services: [],
    conversations: [],
    finance: null,
    admin: null,
  });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);

    const results = isAdmin
      ? await Promise.allSettled([
          getAllServicesStatistical(),
          getAllFinanceStatistical(),
          getAllOrders({ page: 1, limit: 1 }),
          getAllRequests({ page: 1, limit: 1, status: "pending" }),
        ])
      : isProvider
        ? await Promise.allSettled([
            serviceProviderGetAllOrders({ page: 1, limit: 5 }),
            canAccessFinance ? getFinanceSummary() : Promise.resolve(null),
            getAllServices({ page: 1, limit: 100 }),
            getConversations(),
          ])
        : await Promise.allSettled([
            fetchClientOrders({ page: 1, limit: 5 }),
            fetchClientDisputes({ page: 1, limit: 5 }),
            getPublicEvents(),
            getConversations(),
          ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    setFailed(fulfilled.length === 0);

    if (isAdmin) {
      const [services, finance, orders, requests] = results;
      const serviceStats =
        services.status === "fulfilled"
          ? services.value?.data || services.value || null
          : null;
      const financeStats =
        finance.status === "fulfilled"
          ? finance.value?.data || finance.value || null
          : null;
      setData({
        orders: [],
        disputes: [],
        events: [],
        services: [],
        conversations: [],
        finance: null,
        admin: {
          services: serviceStats,
          finance: financeStats,
          orders:
            orders.status === "fulfilled" ? orders.value?.meta || null : null,
          requests:
            requests.status === "fulfilled"
              ? requests.value?.meta || null
              : null,
        },
      });
      return;
    }

    if (isProvider) {
      const [orders, finance, services, conversations] = results;
      setData({
        orders: orders.status === "fulfilled" ? orders.value?.data || [] : [],
        disputes: [],
        events: [],
        services:
          services.status === "fulfilled" ? services.value?.data || [] : [],
        conversations:
          conversations.status === "fulfilled"
            ? conversations.value?.data || []
            : [],
        finance: finance.status === "fulfilled" ? finance.value || null : null,
        admin: null,
      });
      return;
    }

    const [orders, disputes, events, conversations] = results;
    setData({
      orders: orders.status === "fulfilled" ? orders.value?.data || [] : [],
      disputes:
        disputes.status === "fulfilled" ? disputes.value?.data || [] : [],
      events: events.status === "fulfilled" ? events.value?.data || [] : [],
      services: [],
      conversations:
        conversations.status === "fulfilled"
          ? conversations.value?.data || []
          : [],
      finance: null,
      admin: null,
    });
  }, [canAccessFinance, isAdmin, isProvider]);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  const firstName = profile?.firstName || profile?.email || "";
  const roleLabel = isAdmin
    ? t("home.roleAdmin", "Admin")
    : isProvider
      ? t("home.roleProvider", "Service provider")
      : t("home.roleClient", "Client");

  const openDisputes = useMemo(
    () =>
      data.disputes.filter((dispute) =>
        OPEN_DISPUTE_STATUSES.has(dispute.status),
      ),
    [data.disputes],
  );

  const activeOrders = useMemo(
    () =>
      data.orders.filter((order) =>
        ["active", "pending_acceptance", "pending_completion"].includes(
          order.status,
        ),
      ),
    [data.orders],
  );

  const favoritesCount = Array.isArray(profile?.favorites)
    ? profile.favorites.length
    : 0;
  const unreadNotifications = Number(profile?.unReadNotifications) || 0;
  const listedServices = data.services.length;

  const pendingAcceptance = useMemo(
    () =>
      data.orders.filter((order) => order.status === "pending_acceptance"),
    [data.orders],
  );

  const unreadConversations = useMemo(
    () =>
      data.conversations.filter(
        (conversation) => Number(conversation.unread) > 0,
      ),
    [data.conversations],
  );

  const unreadMessages = useMemo(
    () =>
      data.conversations.reduce(
        (sum, conversation) => sum + (Number(conversation.unread) || 0),
        0,
      ),
    [data.conversations],
  );

  const stats = useMemo(() => {
    if (isAdmin) {
      const services = data.admin?.services;
      const finance = data.admin?.finance;
      const pendingServices = Number(services?.totalPendingServices ?? 0);
      const pendingRequests = Number(data.admin?.requests?.total ?? 0);
      return [
        {
          icon: Briefcase,
          label: t("home.platformServices", "Platform services"),
          value: services ? (services.totalServices ?? 0) : "—",
          to: "/dashboard/services",
        },
        {
          icon: ShieldCheck,
          label: t("home.pendingApprovals", "Pending approvals"),
          value: pendingServices + pendingRequests,
          to: "/dashboard/service-providers/verification",
        },
        {
          icon: ShoppingBag,
          label: t("home.orders", "Orders"),
          value: data.admin?.orders?.total ?? "—",
          to: "/dashboard/orders",
        },
        {
          icon: Wallet,
          label: t("home.platformRevenue", "Platform revenue"),
          value: finance
            ? money(finance.grossTotal ?? finance.totalRevenue ?? 0)
            : "—",
          to: "/dashboard/finance",
        },
      ];
    }

    if (isProvider) {
      const items = [
        {
          icon: MessageSquare,
          label: t("home.unreadMessages", "Unread messages"),
          value: unreadMessages,
          hint: t("home.waitingForReply", "Waiting for your reply"),
          to: "/dashboard/messages",
        },
        {
          icon: ShoppingBag,
          label: t("home.ordersToAccept", "Orders to accept"),
          value: pendingAcceptance.length,
          to: ordersHref,
        },
        {
          icon: ClockIcon,
          label: t("home.activeOrders", "Active orders"),
          value: activeOrders.length,
          to: ordersHref,
        },
      ];
      if (canAccessFinance) {
        items.push({
          icon: Wallet,
          label: t("home.availableBalance", "Available balance"),
          value: data.finance ? money(data.finance.available ?? 0) : "—",
          hint: isProviderOwner
            ? t("home.readyToWithdraw", "Ready to withdraw")
            : t("provider.finance.readOnlyBadge", "View only"),
          to: "/dashboard/finance",
        });
      }
      items.push({
        icon: Briefcase,
        label: t("home.listedServices", "Listed services"),
        value: listedServices,
        to: "/dashboard/services",
      });
      return items;
    }

    return [
      {
        icon: MessageSquare,
        label: t("home.unreadMessages", "Unread messages"),
        value: unreadMessages,
        hint: t("home.waitingForReply", "Waiting for your reply"),
        to: "/dashboard/messages",
      },
      {
        icon: ShoppingBag,
        label: t("home.activeOrders", "Active orders"),
        value: activeOrders.length,
        to: "/dashboard/orders",
      },
      {
        icon: AlertTriangle,
        label: t("home.openDisputes", "Open disputes"),
        value: openDisputes.length,
        to: "/dashboard/disputes",
      },
      {
        icon: Heart,
        label: t("home.savedServices", "Saved services"),
        value: favoritesCount,
        to: "/dashboard/favorite",
      },
      {
        icon: Bell,
        label: t("home.unreadNotifications", "Unread notifications"),
        value: unreadNotifications,
        to: "/dashboard/notifications",
      },
    ];
  }, [
    activeOrders.length,
    canAccessFinance,
    data.admin,
    data.finance,
    favoritesCount,
    isAdmin,
    isProvider,
    isProviderOwner,
    listedServices,
    openDisputes.length,
    ordersHref,
    pendingAcceptance.length,
    t,
    unreadMessages,
    unreadNotifications,
  ]);

  const actions = useMemo(() => {
    const list = [];

    if (isAdmin) {
      const pendingServices = Number(
        data.admin?.services?.totalPendingServices ?? 0,
      );
      const pendingRequests = Number(data.admin?.requests?.total ?? 0);
      if (pendingServices > 0) {
        list.push({
          icon: Briefcase,
          title: `${pendingServices} ${t("home.servicesAwaitingReview", "service(s) awaiting review")}`,
          description: t(
            "home.approveOrReject",
            "Approve or reject submissions so providers can publish.",
          ),
          to: "/dashboard/services",
          cta: t("home.reviewServices", "Review services"),
        });
      }
      if (pendingRequests > 0) {
        list.push({
          icon: ShieldCheck,
          title: `${pendingRequests} ${t("home.verificationRequests", "verification request(s)")}`,
          description: t(
            "home.reviewDocuments",
            "Check uploaded identity and business documents.",
          ),
          to: "/dashboard/service-providers/verification",
          cta: t("home.reviewApprovals", "Review approvals"),
        });
      }
    } else if (isProvider) {
      unreadConversations.slice(0, 2).forEach((conversation) => {
        list.push({
          icon: MessageSquare,
          title: t("home.newMessageFrom", {
            name: conversationName(
              conversation,
              t("home.messages", "Messages"),
            ),
          }),
          description: t(
            "home.messageNeedsReply",
            "A client is waiting for your reply.",
          ),
          to: `/dashboard/messages?conversation=${encodeURIComponent(conversation.id)}`,
          cta: t("home.openMessages", "Open messages"),
        });
      });
      data.orders
        .filter((order) => order.status === "pending_acceptance")
        .slice(0, 2)
        .forEach((order) => {
          list.push({
            icon: ShoppingBag,
            title: order.serviceTitle || t("home.newOrder", "New order"),
            description: t(
              "home.orderNeedsAcceptance",
              "A client is waiting for you to accept this order.",
            ),
            to: `/dashboard/orders/${order.orderId}`,
            cta: t("home.reviewOrder", "Review order"),
          });
        });
      const pendingServices = data.services.filter((service) =>
        ["pending", "draft", "rejected"].includes(service.status),
      ).length;
      if (unreadNotifications > 0) {
        list.push({
          icon: Bell,
          title: `${unreadNotifications} ${t("home.unreadNotificationsLower", "unread notification(s)")}`,
          description: t(
            "home.catchUp",
            "See what changed since your last visit.",
          ),
          to: "/dashboard/notifications",
          cta: t("home.viewNotifications", "View notifications"),
        });
      }
      if (pendingServices > 0) {
        list.push({
          icon: Briefcase,
          title: `${pendingServices} ${t("home.servicesNeedAttention", "service(s) need attention")}`,
          description: t(
            "home.finishOrFix",
            "Finish drafts, resubmit rejected listings or check review status.",
          ),
          to: "/dashboard/services",
          cta: t("home.reviewServices", "Review services"),
        });
      }
      if (
        canAccessFinance &&
        isProviderOwner &&
        Number(data.finance?.available ?? 0) > 0
      ) {
        list.push({
          icon: Wallet,
          title: t("home.withdrawFunds", "Withdraw your available balance"),
          description: t(
            "home.fundsReady",
            "Released earnings can be paid out to your bank account.",
          ),
          to: "/dashboard/finance",
          cta: t("home.withdraw", "Withdraw funds"),
        });
      }
    } else {
      unreadConversations.slice(0, 2).forEach((conversation) => {
        list.push({
          icon: MessageSquare,
          title: t("home.newMessageFrom", {
            name: conversationName(
              conversation,
              t("home.messages", "Messages"),
            ),
          }),
          description: t(
            "home.messageNeedsReplyClient",
            "Someone is waiting for your reply.",
          ),
          to: `/dashboard/messages?conversation=${encodeURIComponent(conversation.id)}`,
          cta: t("home.openMessages", "Open messages"),
        });
      });
      data.orders
        .filter((order) => order.status === "pending_completion")
        .slice(0, 2)
        .forEach((order) => {
          list.push({
            icon: CheckCircle2,
            title: `${order.serviceTitle || t("home.order", "Order")} ${t(
              "home.awaitingCompletion",
              "is awaiting completion",
            )}`,
            description: t(
              "home.reviewDelivery",
              "Review the delivery and confirm everything matches the agreement.",
            ),
            to: `/dashboard/orders/${order.orderId}`,
            cta: t("home.reviewOrder", "Review order"),
          });
        });
      openDisputes.slice(0, 2).forEach((dispute) => {
        list.push({
          icon: AlertTriangle,
          title: `${t("home.openDisputeFor", "Open dispute for order")} ${dispute.orderId}`,
          description: t(
            "home.disputeWaiting",
            "The provider or our team may be waiting for your input.",
          ),
          to: `/dashboard/disputes?order=${encodeURIComponent(dispute.orderId)}`,
          cta: t("home.openDispute", "Open dispute"),
        });
      });
      if (unreadNotifications > 0) {
        list.push({
          icon: Bell,
          title: `${unreadNotifications} ${t("home.unreadNotificationsLower", "unread notification(s)")}`,
          description: t(
            "home.catchUp",
            "See what changed since your last visit.",
          ),
          to: "/dashboard/notifications",
          cta: t("home.viewNotifications", "View notifications"),
        });
      }
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const nextEvent = data.events
        .filter((event) => {
          const date = new Date(event.eventDate);
          return !Number.isNaN(date.getTime()) && date >= now;
        })
        .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate))[0];
      if (nextEvent) {
        list.push({
          icon: Calendar,
          title: nextEvent.title || t("home.upcomingEvent", "Upcoming event"),
          description: `${formatDate(nextEvent.eventDate)}${
            nextEvent.startTime ? ` · ${nextEvent.startTime}` : ""
          }`,
          to: "/dashboard/events",
          cta: t("home.viewEvents", "View events"),
        });
      }
    }

    return list.slice(0, 4);
  }, [
    data,
    canAccessFinance,
    isAdmin,
    isProvider,
    isProviderOwner,
    openDisputes,
    t,
    unreadConversations,
    unreadNotifications,
  ]);

  const quickLinks = isAdmin
    ? [
        {
          icon: Briefcase,
          label: t("home.services", "Services"),
          to: "/dashboard/services",
        },
        {
          icon: ShoppingBag,
          label: t("home.orders", "Orders"),
          to: "/dashboard/orders",
        },
        {
          icon: UserCircle,
          label: t("home.users", "Users"),
          to: "/dashboard/users",
        },
        {
          icon: ShieldCheck,
          label: t("home.verification", "Verification"),
          to: "/dashboard/service-providers/verification",
        },
        {
          icon: Wallet,
          label: t("home.finance", "Finance"),
          to: "/dashboard/finance",
        },
      ]
    : isProvider
      ? [
          {
            icon: ShoppingBag,
            label: t("home.orders", "Orders"),
            to: "/dashboard/orders",
          },
          {
            icon: Briefcase,
            label: t("home.myServices", "My services"),
            to: "/dashboard/services",
          },
          ...(canInviteTeam
            ? [
                {
                  icon: Users,
                  label: t("provider.nav.team", "Team"),
                  to: "/dashboard/team",
                },
              ]
            : []),
          ...(canAccessFinance
            ? [
                {
                  icon: Wallet,
                  label: t("home.finance", "Finance"),
                  to: "/dashboard/finance",
                },
              ]
            : []),
          {
            icon: MessageSquare,
            label: t("home.messages", "Messages"),
            to: "/dashboard/messages",
          },
          {
            icon: ShieldCheck,
            label: t("home.verification", "Verification"),
            to: "/dashboard/verification",
          },
        ]
      : [
          {
            icon: ShoppingBag,
            label: t("home.orders", "Orders"),
            to: "/dashboard/orders",
          },
          {
            icon: MessageSquare,
            label: t("home.messages", "Messages"),
            to: "/dashboard/messages",
          },
          {
            icon: Heart,
            label: t("home.savedServices", "Saved services"),
            to: "/dashboard/favorite",
          },
          {
            icon: Calendar,
            label: t("home.events", "Events"),
            to: "/dashboard/events",
          },
          {
            icon: Sparkles,
            label: t("nav.services", "Services"),
            to: "/services",
          },
        ];

  const intro = isAdmin
    ? t(
        "home.adminIntro",
        "Here is the latest platform activity and what needs your approval.",
      )
    : isProvider
      ? t(
          "home.providerIntro",
          "Here is a snapshot of your orders, earnings and listings.",
        )
      : t(
          "home.clientIntro",
          "Here is what is happening with your orders, saved services and events.",
        );

  return (
    <>
      <section
        aria-labelledby="member-home-title"
        className="border-b border-paper-line bg-paper-subtle"
      >
        <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-start gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.4fr_1fr] lg:py-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-paper-line bg-white px-3 py-1 text-xs font-semibold text-ink-600">
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              {t("home.yourAccount", "Your account")} · {roleLabel}
            </p>
            <h1 id="member-home-title" className="display-xl mt-5">
              {t(greetingKey(), "Welcome back")}
              {firstName ? `, ${firstName}.` : "."}
            </h1>
            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-600">
              {intro}
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link to={dashboardHref} className="btn-primary min-h-12 px-6">
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                {t("home.openDashboard", "Open dashboard")}
              </Link>
              {isProvider ? (
                <Link
                  to="/dashboard/messages"
                  className="btn-secondary min-h-12 px-6"
                >
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                  {t("home.openMessages", "Open messages")}
                  {unreadMessages > 0 && (
                    <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-solid px-1.5 text-xs font-semibold leading-5 text-white tabular-nums">
                      {unreadMessages}
                    </span>
                  )}
                </Link>
              ) : (
                <Link to="/services" className="btn-secondary min-h-12 px-6">
                  {t("home.browseServices", "Browse services")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-paper-line bg-white p-5">
            <div className="flex items-center gap-3 border-b border-paper-line pb-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-solid text-xs font-semibold text-white">
                {initials(profile)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-ink-950">
                  {[profile?.firstName, profile?.lastName]
                    .filter(Boolean)
                    .join(" ") || profile?.email}
                </span>
                <span className="block truncate text-xs text-ink-500">
                  {profile?.email}
                </span>
              </span>
              {profile?.isVerified && (
                <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("home.verified", "Verified")}
                </span>
              )}
            </div>
            <h2 className="meta mt-5">{t("home.atAGlance", "At a glance")}</h2>
            <div className="mt-2 space-y-1" aria-busy={loading}>
              {stats.map((stat) => (
                <StatRow key={stat.label} {...stat} />
              ))}
            </div>
            {failed && (
              <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {t(
                  "home.dataUnavailable",
                  "Some live details could not be loaded. Open your dashboard to retry.",
                )}
              </p>
            )}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="member-next-title"
        className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 sm:py-12"
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl border border-paper-line bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2
                  id="member-next-title"
                  className="text-[22px] font-semibold leading-tight tracking-[-0.01em] text-ink-950"
                >
                  {t("home.nextSteps", "Next steps")}
                </h2>
                <p className="mt-1 text-sm text-ink-600">
                  {t(
                    "home.nextStepsHint",
                    "The items that need your attention first.",
                  )}
                </p>
              </div>
              <Link
                to={dashboardHref}
                className="shrink-0 text-sm font-semibold text-ink-900 hover:text-ink-950"
              >
                {t("home.viewAll", "View all")}
              </Link>
            </div>

            {loading ? (
              <div className="mt-5 space-y-3" role="status" aria-live="polite">
                <span className="sr-only">
                  {t("common.loading", "Loading…")}
                </span>
                {[0, 1, 2].map((row) => (
                  <div
                    key={row}
                    className="h-16 animate-pulse rounded-xl bg-ink-100"
                  />
                ))}
              </div>
            ) : actions.length === 0 ? (
              <div className="mt-5 rounded-xl border border-paper-line bg-paper-subtle p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                  <CheckCircle2
                    className="h-5 w-5 text-emerald-600"
                    aria-hidden="true"
                  />
                  {t("home.allCaughtUp", "You're all caught up.")}
                </p>
                <p className="mt-1 text-sm text-ink-600">
                  {t(
                    "home.allCaughtUpHint",
                    "New orders, messages and approvals will appear here.",
                  )}
                </p>
                <Link
                  to={isProvider ? dashboardHref : "/services"}
                  className="btn-primary mt-4"
                >
                  {isProvider
                    ? t("home.openDashboard", "Open dashboard")
                    : t("home.browseServices", "Browse services")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <ul className="mt-4 space-y-2">
                {actions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <li key={`${action.to}-${action.title}`}>
                      <Link
                        to={action.to}
                        className="flex items-start gap-3 rounded-xl border border-ink-300 p-3 transition-colors hover:border-ink-400 hover:bg-paper-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-paper-line bg-white text-ink-900">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-ink-950">
                            {action.title}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-ink-600">
                            {action.description}
                          </span>
                        </span>
                        <span className="shrink-0 self-center text-xs font-semibold text-ink-900">
                          {action.cta} →
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-paper-line bg-white p-5 sm:p-6">
            <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.01em] text-ink-950">
              {t("home.quickLinks", "Quick links")}
            </h2>
            <p className="mt-1 text-sm text-ink-600">
              {t("home.quickLinksHint", "Jump straight to the page you need.")}
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {quickLinks.map((link) => (
                <QuickLink key={link.to} {...link} />
              ))}
            </div>
          </div>
        </div>

        {!isAdmin && (
          <div className="mt-5 rounded-2xl border border-paper-line bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.01em] text-ink-950">
                {t("home.recentOrders", "Recent orders")}
              </h2>
              <Link
                to={ordersHref}
                className="text-sm font-semibold text-ink-900 hover:text-ink-950"
              >
                {t("home.viewAll", "View all")}
              </Link>
            </div>
            {data.orders.length === 0 ? (
              <p className="mt-4 rounded-xl border border-paper-line bg-paper-subtle p-4 text-[13px] text-ink-500">
                {t(
                  "home.noOrders",
                  "No orders yet. New orders will appear here.",
                )}
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-paper-line">
                {data.orders.slice(0, 4).map((order) => (
                  <li key={order.orderId}>
                    <Link
                      to={`${ordersHref}/${order.orderId}`}
                      className="flex flex-wrap items-center gap-3 py-3 transition-colors hover:bg-ink-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink-950">
                          {order.serviceTitle || t("home.order", "Order")}
                        </span>
                        <span className="block text-xs text-ink-500">
                          {formatDate(order.createdAt)}
                        </span>
                        {(() => {
                          const deadline = primaryOrderDeadline(order);
                          if (!deadline) return null;
                          return (
                            <span className="block text-xs text-ink-500">
                              {t(deadline.labelKey, {
                                date: formatDate(deadline.date),
                              })}
                            </span>
                          );
                        })()}
                      </span>
                      <span className="text-sm font-bold text-ink-950 tabular-nums">
                        {money(order.amount ?? 0, order.currency)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadge(
                          order.status,
                          Boolean(order.dispute),
                        )}`}
                      >
                        {order.dispute
                          ? t("home.disputed", "Disputed")
                          : STATUS_LABEL_KEYS[order.status]
                            ? t(
                                STATUS_LABEL_KEYS[order.status],
                                STATUS_LABEL_FALLBACKS[order.status],
                              )
                            : order.status}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </>
  );
}

function ClockIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}
