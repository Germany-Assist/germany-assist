import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  Heart,
  MessageSquare,
  Package,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { useProfile } from "../../../../contexts/ProfileContext";
import { fetchClientOrders, fetchClientDisputes } from "../../../../api/clientUserApis";
import { getNotifications } from "../../../../api/notificationaApi";
import { getConversations, getPublicEvents } from "../../../../api/providerPortalApi";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  LinkButton,
  LoadingState,
  PageHeader,
  StatCard,
  formatDate,
  timeAgo,
} from "../../clientUi";

const OPEN_DISPUTE_STATUSES = new Set(["open", "in_review"]);

export default function ClientGeneral() {
  const { profile } = useProfile();
  const [data, setData] = useState({
    orders: [],
    disputes: [],
    conversations: [],
    notifications: [],
    events: [],
  });
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      fetchClientOrders({ page: 1, limit: 100 }),
      fetchClientDisputes({ page: 1, limit: 100 }),
      getConversations(),
      getNotifications({ page: 1, limit: 5, isRead: "all" }),
      getPublicEvents(),
    ]);

    const [ordersResult, disputesResult, conversationsResult, notificationsResult, eventsResult] =
      results;
    const nextErrors = {};

    if (ordersResult.status === "rejected") nextErrors.orders = true;
    if (disputesResult.status === "rejected") nextErrors.disputes = true;
    if (conversationsResult.status === "rejected") nextErrors.conversations = true;
    if (notificationsResult.status === "rejected") nextErrors.notifications = true;
    if (eventsResult.status === "rejected") nextErrors.events = true;

    setData({
      orders:
        ordersResult.status === "fulfilled"
          ? ordersResult.value?.data || []
          : [],
      disputes:
        disputesResult.status === "fulfilled"
          ? disputesResult.value?.data || []
          : [],
      conversations:
        conversationsResult.status === "fulfilled"
          ? conversationsResult.value?.data || []
          : [],
      notifications:
        notificationsResult.status === "fulfilled"
          ? notificationsResult.value?.notifications || []
          : [],
      events:
        eventsResult.status === "fulfilled" ? eventsResult.value?.data || [] : [],
    });
    setErrors(nextErrors);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const { orders, disputes, conversations, notifications, events } = data;

  const openDisputes = useMemo(
    () => disputes.filter((item) => OPEN_DISPUTE_STATUSES.has(item.status)),
    [disputes],
  );

  const activeOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          order.status === "active" || order.status === "pending_completion",
      ),
    [orders],
  );

  const completedOrders = useMemo(
    () => orders.filter((order) => order.status === "completed"),
    [orders],
  );

  const disputedOrders = useMemo(
    () => orders.filter((order) => Boolean(order.dispute)),
    [orders],
  );

  const unreadMessages = useMemo(
    () =>
      conversations.reduce((total, conversation) => total + (conversation.unread || 0), 0),
    [conversations],
  );

  const upcomingEvents = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return events
      .filter((event) => {
        const date = new Date(event.eventDate);
        return !Number.isNaN(date.getTime()) && date >= now;
      })
      .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
  }, [events]);

  const nextActions = useMemo(() => {
    const actions = [];
    openDisputes.slice(0, 3).forEach((dispute) => {
      actions.push({
        id: `dispute-${dispute.id}`,
        icon: AlertTriangle,
        tone: "text-rose-600 bg-rose-50",
        title: `Open dispute for order ${dispute.orderId}`,
        description: dispute.reason
          ? `Reason: ${String(dispute.reason).replaceAll("_", " ")}`
          : "The provider or our team may be waiting for your input.",
        to: `/dashboard/disputes?order=${encodeURIComponent(dispute.orderId)}`,
        cta: "Open dispute",
      });
    });

    orders
      .filter((order) => order.status === "pending_completion")
      .slice(0, 2)
      .forEach((order) => {
        actions.push({
          id: `order-${order.orderId}`,
          icon: Package,
          tone: "text-amber-700 bg-amber-50",
          title: `${order.serviceTitle || "Your order"} is awaiting completion`,
          description: "Review the delivery and make sure everything matches the agreement.",
          to: `/dashboard/orders/${order.orderId}`,
          cta: "Review order",
        });
      });

    if (unreadMessages > 0) {
      actions.push({
        id: "messages",
        icon: MessageSquare,
        tone: "text-sky-700 bg-sky-50",
        title: `${unreadMessages} unread ${unreadMessages === 1 ? "message" : "messages"}`,
        description: "Continue the conversation with your service provider.",
        to: "/dashboard/messages",
        cta: "Open messages",
      });
    }

    if (upcomingEvents.length > 0) {
      const event = upcomingEvents[0];
      actions.push({
        id: `event-${event.id}`,
        icon: Calendar,
        tone: "text-indigo-700 bg-indigo-50",
        title: event.title || "Upcoming event",
        description: `${formatDate(event.eventDate)}${event.startTime ? ` at ${event.startTime}` : ""}`,
        to: "/dashboard/events",
        cta: "View events",
      });
    }

    return actions.slice(0, 5);
  }, [openDisputes, orders, unreadMessages, upcomingEvents]);

  const unreadNotifications = Number(profile?.unReadNotifications) || 0;
  const favoritesCount = Array.isArray(profile?.favorites) ? profile.favorites.length : 0;
  const displayName = profile?.firstName || "there";
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const partialError = Object.keys(errors).length > 0;

  const quickLinks = [
    { to: "/dashboard/orders", label: "All orders", icon: ShoppingBag },
    { to: "/dashboard/disputes", label: "Dispute centre", icon: AlertTriangle },
    { to: "/dashboard/messages", label: "Messages", icon: MessageSquare },
    { to: "/dashboard/events", label: "Events", icon: Calendar },
    { to: "/dashboard/favorite", label: "Saved services", icon: Heart },
    { to: "/services", label: "Browse services", icon: Sparkles },
  ];

  if (loading) {
    return (
      <div>
        <PageHeader
          title={`${greeting}, ${displayName}`}
          description="Here is what is happening with your relocation services."
        />
        <LoadingState label="Loading your overview" rows={2} />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      </div>
    );
  }

  if (errors.orders && errors.disputes && errors.conversations && errors.notifications) {
    return (
      <div>
        <PageHeader
          title={`${greeting}, ${displayName}`}
          description="We could not load your overview right now."
        />
        <ErrorState
          title="Overview unavailable"
          message="Check your connection and try again."
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}, ${displayName}`}
        description="Here is what is happening with your relocation services. Everything below comes from your live account."
        actions={
          <LinkButton to="/services" variant="primary" icon={Sparkles}>
            Browse services
          </LinkButton>
        }
      />

      {partialError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Some sections could not be refreshed. The values shown as “—” are
          unavailable right now.{" "}
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="font-semibold underline underline-offset-2 hover:text-amber-950"
          >
            Try again
          </button>
        </div>
      )}

      <section aria-label="Order overview" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active orders"
          value={errors.orders ? "—" : activeOrders.length}
          hint="In progress or pending completion"
          icon={ShoppingBag}
          tone="sky"
          to="/dashboard/orders"
        />
        <StatCard
          label="Completed orders"
          value={errors.orders ? "—" : completedOrders.length}
          hint="Finished services"
          icon={CheckCircle2}
          tone="green"
          to="/dashboard/orders?status=completed"
        />
        <StatCard
          label="Open disputes"
          value={errors.disputes ? "—" : openDisputes.length}
          hint={
            disputedOrders.length
              ? `${disputedOrders.length} order${disputedOrders.length === 1 ? "" : "s"} affected`
              : "No orders affected"
          }
          icon={AlertTriangle}
          tone="red"
          to="/dashboard/disputes"
        />
        <StatCard
          label="Unread messages"
          value={errors.conversations ? "—" : unreadMessages}
          hint="Across your provider conversations"
          icon={MessageSquare}
          tone="indigo"
          to="/dashboard/messages"
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Next actions"
            description="The most useful things you can do right now."
          />
          {nextActions.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="You are all caught up"
              description="There are no disputes, unread messages or orders waiting for you."
              action={
                <LinkButton to="/services" variant="secondary">
                  Browse services
                </LinkButton>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {nextActions.map((action) => {
                const Icon = action.icon;
                return (
                  <li key={action.id}>
                    <Link
                      to={action.to}
                      className="flex min-h-16 items-start gap-3 px-5 py-4 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-700"
                    >
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${action.tone}`}
                      >
                        <Icon size={18} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-900">
                          {action.title}
                        </span>
                        <span className="mt-0.5 block text-sm text-slate-500">
                          {action.description}
                        </span>
                      </span>
                      <span className="mt-1 hidden shrink-0 items-center gap-1 text-sm font-semibold text-sky-700 sm:flex">
                        {action.cta}
                        <ArrowRight size={15} aria-hidden="true" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Account at a glance" />
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-slate-500">Email status</dt>
                <dd>
                  {profile?.isVerified ? (
                    <Badge tone="green">Verified</Badge>
                  ) : (
                    <Badge tone="amber">Not verified</Badge>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-slate-500">Saved services</dt>
                <dd className="font-semibold text-slate-900">{favoritesCount}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-slate-500">Unread notifications</dt>
                <dd className="font-semibold text-slate-900">{unreadNotifications}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-slate-500">Upcoming events</dt>
                <dd className="font-semibold text-slate-900">
                  {errors.events ? "—" : upcomingEvents.length}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Recent notifications" />
            {notifications.length === 0 ? (
              <EmptyState
                icon={Bell}
                title="No notifications"
                description="Order and dispute updates will appear here."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {notifications.map((notification) => {
                  const link = notificationLink(notification);
                  const external = Boolean(link && /^https?:\/\//i.test(link));
                  const content = (
                    <>
                      <span className="block text-sm font-medium text-slate-800">
                        {notification.message}
                      </span>
                      <span className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                        {timeAgo(notification.createdAt)}
                        {!notification.isRead && <Badge tone="sky">Unread</Badge>}
                      </span>
                    </>
                  );
                  const className =
                    "block px-5 py-3 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-700";
                  return (
                    <li key={notification.id}>
                      {link && external ? (
                        <a
                          href={link}
                          target="_blank"
                          rel="noreferrer"
                          className={className}
                        >
                          {content}
                        </a>
                      ) : link ? (
                        <Link to={link} className={className}>
                          {content}
                        </Link>
                      ) : (
                        <div className="px-5 py-3">{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="border-t border-slate-100 px-5 py-3">
              <Link
                to="/dashboard/notifications"
                className="inline-flex min-h-11 items-center text-sm font-semibold text-sky-700 hover:text-sky-800"
              >
                View all notifications
              </Link>
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Quick links"
          description="Jump to the parts of your account you use most."
        />
        <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
              >
                <Icon size={18} className="text-sky-700" aria-hidden="true" />
                {link.label}
                <ArrowRight size={16} className="ml-auto text-slate-400" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </Card>

      {upcomingEvents.length > 0 && (
        <Card>
          <CardHeader
            title="Upcoming events"
            description="Free live sessions from the Germany Assist team."
            actions={
              <LinkButton to="/dashboard/events" variant="ghost">
                View all
              </LinkButton>
            }
          />
          <ul className="divide-y divide-slate-100">
            {upcomingEvents.slice(0, 3).map((event) => (
              <li key={event.id} className="flex items-center gap-4 px-5 py-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                  <Calendar size={19} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-900">
                    {event.title}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {formatDate(event.eventDate)}
                    {event.startTime ? ` · ${event.startTime}` : ""}
                  </span>
                </span>
                <Badge tone={event.registrationOpen === false ? "slate" : "green"}>
                  {event.registrationOpen === false
                    ? "Registration closed"
                    : "Registration open"}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function notificationLink(notification) {
  if (notification.url) return notification.url;
  const orderId = notification.metadata?.orderId;
  if (orderId) return `/dashboard/orders/${orderId}`;
  const serviceId = notification.metadata?.serviceId;
  if (serviceId) return `/service/${serviceId}`;
  return null;
}
