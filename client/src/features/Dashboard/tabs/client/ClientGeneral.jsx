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
import {
  fetchClientOrders,
  fetchClientDisputes,
} from "../../../../api/clientUserApis";
import { getNotifications } from "../../../../api/notificationaApi";
import {
  getConversations,
  getPublicEvents,
} from "../../../../api/providerPortalApi";
import { useT } from "../../../../i18n/index.jsx";
import { getOrderDeadlines } from "../../../../utils/orderDeadline";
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
  disputeReasonLabel,
  formatDate,
  timeAgo,
} from "../../clientUi";

const OPEN_DISPUTE_STATUSES = new Set(["open", "in_review"]);

export default function ClientGeneral() {
  const t = useT();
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

    const [
      ordersResult,
      disputesResult,
      conversationsResult,
      notificationsResult,
      eventsResult,
    ] = results;
    const nextErrors = {};

    if (ordersResult.status === "rejected") nextErrors.orders = true;
    if (disputesResult.status === "rejected") nextErrors.disputes = true;
    if (conversationsResult.status === "rejected")
      nextErrors.conversations = true;
    if (notificationsResult.status === "rejected")
      nextErrors.notifications = true;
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
        eventsResult.status === "fulfilled"
          ? eventsResult.value?.data || []
          : [],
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
          order.status === "pending_acceptance" ||
          order.status === "active" ||
          order.status === "pending_completion",
      ),
    [orders],
  );

  const completedOrders = useMemo(
    () => orders.filter((order) => order.status === "completed"),
    [orders],
  );

  const openDisputeOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          order.dispute &&
          OPEN_DISPUTE_STATUSES.has(String(order.dispute.status || "")),
      ),
    [orders],
  );

  const unreadMessages = useMemo(
    () =>
      conversations.reduce(
        (total, conversation) => total + (conversation.unread || 0),
        0,
      ),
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
        title: t("client.general.openDisputeForOrder", null, {
          id: dispute.orderId,
        }),
        description: dispute.reason
          ? t("client.general.reasonPrefix", null, {
              reason: disputeReasonLabel(dispute.reason, t),
            })
          : t("home.disputeWaiting"),
        to: `/dashboard/disputes?order=${encodeURIComponent(dispute.orderId)}`,
        cta: t("home.openDispute"),
      });
    });

    orders
      .filter((order) => order.status === "pending_completion")
      .slice(0, 2)
      .forEach((order) => {
        const deadlines = getOrderDeadlines(order);
        const deadline = deadlines.find((item) => item.kind === "review") || deadlines[0];
        actions.push({
          id: `order-${order.orderId}`,
          icon: Package,
          tone: "text-amber-700 bg-amber-50",
          title: t("client.general.awaitingCompletion", null, {
            service: order.serviceTitle || t("client.general.defaultOrder"),
          }),
          description: deadline
            ? `${t("home.reviewDelivery")} ${t(deadline.labelKey, null, {
                date: formatDate(deadline.date),
              })}`
            : t("home.reviewDelivery"),
          to: `/dashboard/orders/${order.orderId}`,
          cta: t("home.reviewOrder"),
        });
      });

    if (unreadMessages > 0) {
      actions.push({
        id: "messages",
        icon: MessageSquare,
        tone: "text-ink-900 bg-ink-50",
        title: t("client.general.unreadMessagesCount", null, {
          count: unreadMessages,
        }),
        description: t("client.general.continueConversation"),
        to: "/dashboard/messages",
        cta: t("client.general.openMessages"),
      });
    }

    if (upcomingEvents.length > 0) {
      const event = upcomingEvents[0];
      actions.push({
        id: `event-${event.id}`,
        icon: Calendar,
        tone: "text-indigo-700 bg-indigo-50",
        title: event.title || t("home.upcomingEvent"),
        description: event.startTime
          ? t("client.general.eventWhen", null, {
              date: formatDate(event.eventDate),
              time: event.startTime,
            })
          : formatDate(event.eventDate),
        to: event.id ? `/events/${event.id}` : "/dashboard/events",
        cta: t("home.viewEvents"),
      });
    }

    return actions.slice(0, 5);
  }, [openDisputes, orders, unreadMessages, upcomingEvents, t]);

  const unreadNotifications = Number(profile?.unReadNotifications) || 0;
  const favoritesCount = Array.isArray(profile?.favorites)
    ? profile.favorites.length
    : 0;
  const displayName = profile?.firstName || t("client.general.there");
  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? t("home.goodMorning")
      : hour < 18
        ? t("home.goodAfternoon")
        : t("home.goodEvening");
  const partialError = Object.keys(errors).length > 0;

  const quickLinks = [
    {
      to: "/dashboard/orders",
      label: t("client.general.allOrders"),
      icon: ShoppingBag,
    },
    {
      to: "/dashboard/disputes",
      label: t("client.common.disputeCentre"),
      icon: AlertTriangle,
    },
    {
      to: "/dashboard/messages",
      label: t("home.messages"),
      icon: MessageSquare,
    },
    { to: "/dashboard/events", label: t("home.events"), icon: Calendar },
    {
      to: "/dashboard/favorite",
      label: t("home.savedServices"),
      icon: Heart,
    },
    { to: "/services", label: t("home.browseServices"), icon: Sparkles },
  ];

  if (loading) {
    return (
      <div>
        <PageHeader
          title={`${greeting}, ${displayName}`}
          description={t("client.general.description")}
        />
        <LoadingState label={t("client.general.loadingOverview")} rows={2} />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-2xl border border-ink-200 bg-white"
            />
          ))}
        </div>
      </div>
    );
  }

  if (
    errors.orders &&
    errors.disputes &&
    errors.conversations &&
    errors.notifications
  ) {
    return (
      <div>
        <PageHeader
          title={`${greeting}, ${displayName}`}
          description={t("client.general.loadErrorDescription")}
        />
        <ErrorState
          title={t("client.general.unavailable")}
          message={t("client.general.checkConnection")}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}, ${displayName}`}
        description={t("client.general.descriptionLive")}
        actions={
          <LinkButton to="/services" variant="primary" icon={Sparkles}>
            {t("home.browseServices")}
          </LinkButton>
        }
      />

      {!profile?.onboardingCompletedAt && (
        <div className="flex flex-col gap-3 rounded-2xl border border-paper-line bg-paper-subtle p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-950">
              {t("client.onboarding.promptTitle", "Finish your relocation profile")}
            </p>
            <p className="mt-1 text-sm text-ink-600">
              {t(
                "client.onboarding.promptBody",
                "Tell us your goal, background and language level so your dashboard can show the right next steps.",
              )}
            </p>
          </div>
          <LinkButton to="/onboarding" variant="primary">
            {t("client.onboarding.promptAction", "Start onboarding")}
          </LinkButton>
        </div>
      )}

      {partialError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("client.general.partialError")}{" "}
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="font-semibold underline underline-offset-2 hover:text-amber-950"
          >
            {t("common.retry")}
          </button>
        </div>
      )}

      <section
        aria-label={t("client.general.orderOverviewAria")}
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label={t("home.activeOrders")}
          value={errors.orders ? "—" : activeOrders.length}
          hint={t("client.general.activeHint")}
          icon={ShoppingBag}
          tone="sky"
          to="/dashboard/orders"
        />
        <StatCard
          label={t("client.general.completedOrders")}
          value={errors.orders ? "—" : completedOrders.length}
          hint={t("client.general.completedHint")}
          icon={CheckCircle2}
          tone="green"
          to="/dashboard/orders?status=completed"
        />
        <StatCard
          label={t("home.openDisputes")}
          value={errors.disputes ? "—" : openDisputes.length}
          hint={
            openDisputeOrders.length
              ? t("client.general.affected", null, {
                  count: openDisputeOrders.length,
                })
              : t("client.general.noAffected")
          }
          icon={AlertTriangle}
          tone="red"
          to="/dashboard/disputes"
        />
        <StatCard
          label={t("client.general.unreadMessages")}
          value={errors.conversations ? "—" : unreadMessages}
          hint={t("client.general.unreadHint")}
          icon={MessageSquare}
          tone="indigo"
          to="/dashboard/messages"
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title={t("client.general.nextActions")}
            description={t("client.general.nextActionsDescription")}
          />
          {nextActions.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title={t("client.general.caughtUp")}
              description={t("client.general.caughtUpBody")}
              action={
                <LinkButton to="/services" variant="secondary">
                  {t("home.browseServices")}
                </LinkButton>
              }
            />
          ) : (
            <ul className="divide-y divide-ink-100">
              {nextActions.map((action) => {
                const Icon = action.icon;
                return (
                  <li key={action.id}>
                    <Link
                      to={action.to}
                      className="flex min-h-16 items-start gap-3 px-5 py-4 transition hover:bg-ink-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink-900"
                    >
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${action.tone}`}
                      >
                        <Icon size={18} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-ink-950">
                          {action.title}
                        </span>
                        <span className="mt-0.5 block text-sm text-ink-500">
                          {action.description}
                        </span>
                      </span>
                      <span className="mt-1 hidden shrink-0 items-center gap-1 text-sm font-semibold text-ink-900 sm:flex">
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
            <CardHeader title={t("client.general.accountGlance")} />
            <dl className="divide-y divide-ink-100 text-sm">
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-ink-500">
                  {t("client.general.emailStatus")}
                </dt>
                <dd>
                  {profile?.isVerified ? (
                    <Badge tone="green">{t("home.verified")}</Badge>
                  ) : (
                    <Badge tone="amber">
                      {t("client.profile.notVerified")}
                    </Badge>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-ink-500">{t("home.savedServices")}</dt>
                <dd className="font-semibold text-ink-950">{favoritesCount}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-ink-500">
                  {t("home.unreadNotifications")}
                </dt>
                <dd className="font-semibold text-ink-950">
                  {unreadNotifications}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="text-ink-500">
                  {t("client.general.upcomingEvents")}
                </dt>
                <dd className="font-semibold text-ink-950">
                  {errors.events ? "—" : upcomingEvents.length}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader title={t("client.general.recentNotifications")} />
            {notifications.length === 0 ? (
              <EmptyState
                icon={Bell}
                title={t("client.general.noNotifications")}
                description={t("client.general.notificationsBody")}
              />
            ) : (
              <ul className="divide-y divide-ink-100">
                {notifications.map((notification) => {
                  const link = notificationLink(notification);
                  const external = Boolean(link && /^https?:\/\//i.test(link));
                  const content = (
                    <>
                      <span className="block text-sm font-medium text-ink-900">
                        {notification.message}
                      </span>
                      <span className="mt-1 flex items-center gap-2 text-xs text-ink-500">
                        {timeAgo(notification.createdAt, t)}
                        {!notification.isRead && (
                          <Badge tone="sky">
                            {t("client.notifications.unread")}
                          </Badge>
                        )}
                      </span>
                    </>
                  );
                  const className =
                    "block px-5 py-3 transition hover:bg-ink-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink-900";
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
            <div className="border-t border-ink-100 px-5 py-3">
              <Link
                to="/dashboard/notifications"
                className="inline-flex min-h-11 items-center text-sm font-semibold text-ink-900 hover:text-ink-950"
              >
                {t("client.notifications.viewAll")}
              </Link>
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          title={t("home.quickLinks")}
          description={t("client.general.quickLinksDescription")}
        />
        <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className="flex min-h-12 items-center gap-3 rounded-xl border border-ink-200 px-4 py-3 text-sm font-semibold text-ink-700 transition hover:border-ink-300 hover:bg-ink-50 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                <Icon size={18} className="text-ink-900" aria-hidden="true" />
                {link.label}
                <ArrowRight
                  size={16}
                  className="ml-auto text-ink-500"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </Card>

      {upcomingEvents.length > 0 && (
        <Card>
          <CardHeader
            title={t("client.general.upcomingEvents")}
            description={t("client.general.eventsDescription")}
            actions={
              <LinkButton to="/dashboard/events" variant="ghost">
                {t("home.viewAll")}
              </LinkButton>
            }
          />
          <ul className="divide-y divide-ink-100">
            {upcomingEvents.slice(0, 3).map((event) => (
              <li key={event.id} className="flex items-center gap-4 px-5 py-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                  <Calendar size={19} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink-950">
                    {event.title}
                  </span>
                  <span className="block text-xs text-ink-500">
                    {event.startTime
                      ? `${formatDate(event.eventDate)} · ${event.startTime}`
                      : formatDate(event.eventDate)}
                  </span>
                </span>
                <Badge
                  tone={event.registrationOpen === false ? "slate" : "green"}
                >
                  {event.registrationOpen === false
                    ? t("client.events.registrationClosed")
                    : t("client.events.registrationOpen")}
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
  const safe = (value) => {
    if (typeof value !== "string" || !value.trim()) return null;
    if (value.startsWith("/") && !value.startsWith("//")) return value;
    return /^https?:\/\//i.test(value) ? value : null;
  };
  // The server returns a normalized dashboard link; fall back to safe legacy
  // URLs/metadata only when it is absent.
  if (safe(notification.link)) return notification.link;
  const orderId = notification.metadata?.orderId;
  if (orderId) return `/dashboard/orders/${orderId}`;
  if (notification.metadata?.disputeId) return "/dashboard/disputes";
  const serviceId = notification.metadata?.serviceId;
  if (serviceId) return `/service/${serviceId}`;
  if (notification.url && !String(notification.url).startsWith("/")) {
    const legacy = safe(notification.url);
    if (legacy) return legacy;
  }
  return null;
}
