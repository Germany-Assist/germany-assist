import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Wallet,
  Clock,
  TrendingUp,
  Briefcase,
  PlusCircle,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Star,
  ShoppingBag,
  Users,
  ChevronRight,
  ArrowRight,
  Calendar,
  Info,
  Award,
  ListChecks,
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
  TYPE_SCALE,
} from "../ui";
import useProviderOnboarding from "../useProviderOnboarding";
import ProviderSetupCard from "../components/ProviderSetupCard";

const INLINE_LINK_CLASS =
  "ga-target-link inline-flex min-h-11 items-center gap-1 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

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
      return "provider.status.pendingAcceptance";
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

const badgeGlyph = (badge) =>
  badge?.kind === "qualification" ? Award : ShieldCheck;

const eventTimestamp = (event) => {
  if (!event) return Number.POSITIVE_INFINITY;
  if (event.eventStartAt) {
    const time = new Date(event.eventStartAt).getTime();
    if (Number.isFinite(time)) return time;
  }
  if (event.eventDate) {
    const time = new Date(
      `${event.eventDate}T${event.startTime || "00:00"}:00`,
    ).getTime();
    if (Number.isFinite(time)) return time;
  }
  return Number.POSITIVE_INFINITY;
};

function actionReasonFor(order, t) {
  if (hasOpenDispute(order)) {
    return {
      text: t(
        "provider.dashboard.actionReasonDisputeUnderReview",
        "Dispute under review",
      ),
      tone: C.red,
      strong: true,
    };
  }
  if (
    order.cancellationRequestedBy === "client" &&
    ["pending_acceptance", "active"].includes(order.status)
  ) {
    return {
      text: t(
        "provider.orders.cancellationRequested",
        "Client requested cancellation",
      ),
      tone: C.warn,
      strong: true,
    };
  }
  if (order.status === "pending_acceptance") {
    if (!order.acceptanceDeadline) {
      return {
        text: t("provider.status.pendingAcceptance", "Pending acceptance"),
        tone: C.muted,
        strong: false,
      };
    }
    const state = deadlineStatus(order.acceptanceDeadline);
    const base = t("order.deadline.acceptance", "Accept by {date}", {
      date: formatDate(order.acceptanceDeadline),
    });
    const cue =
      state === "overdue"
        ? t("order.deadline.overdue", "Overdue")
        : state === "soon"
          ? t("order.deadline.soon", "Due soon")
          : "";
    return {
      text: cue ? `${base} · ${cue}` : base,
      tone:
        state === "overdue" ? C.red : state === "soon" ? C.warn : C.muted,
      strong: state === "overdue" || state === "soon",
    };
  }
  if (order.status === "active") {
    const parts = [t("provider.finance.state.active", "In progress")];
    if (!order.dueAt) {
      return { text: parts[0], tone: C.muted, strong: false };
    }
    const state = deadlineStatus(order.dueAt);
    parts.push(
      t("order.deadline.completion", "Complete by {date}", {
        date: formatDate(order.dueAt),
      }),
    );
    if (state === "overdue") parts.push(t("order.deadline.overdue", "Overdue"));
    else if (state === "soon") parts.push(t("order.deadline.soon", "Due soon"));
    return {
      text: parts.join(" · "),
      tone:
        state === "overdue" ? C.red : state === "soon" ? C.warn : C.muted,
      strong: state === "overdue" || state === "soon",
    };
  }
  return null;
}

export default function Dashboard() {
  const t = useT();
  const { profile } = useProfile();
  const flags = providerFlags(profile);
  const { canAccessFinance } = flags;
  const [state, setState] = useState({ loading: true, error: "" });
  const [finance, setFinance] = useState(null);
  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);
  const [serviceCounts, setServiceCounts] = useState(null);
  const [events, setEvents] = useState(null);
  const [eventsError, setEventsError] = useState(false);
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
      serviceProviderGetAllOrders({ limit: 50, page: 1 }),
      serviceProviderGetAllOrders({
        status: "pending_acceptance",
        limit: 50,
        page: 1,
      }),
      getAllServices({ limit: 100, page: 1 }),
      getMyEvents({ limit: 5 }),
      getMyBadges(),
    ]);
    if (requestId !== loadRequestRef.current) return;
    // Events failures stay inside the compact Events card; the rest of the
    // dashboard remains usable and does not show a page-level error.
    const errors = results.filter(
      (result, index) => result.status === "rejected" && index !== 4,
    );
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
    setEventsError(results[4].status === "rejected");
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

  const onboarding = useProviderOnboarding({
    servicesData:
      !state.loading && !state.error
        ? { data: services, counts: serviceCounts }
        : undefined,
  });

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
  const totalActiveClients =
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
  const onboardingState = onboarding.state;
  const onboardingBlocked = Boolean(
    onboardingState && !onboardingState.canCreateService,
  );
  const onboardingIsOwner =
    onboardingState?.role === "owner" ||
    profile?.role === "service_provider_root";
  const setupCardVisible = Boolean(
    onboardingState?.applicable &&
      !onboardingState.isComplete &&
      !onboarding.dismissed &&
      !onboarding.error,
  );
  const nextEvent =
    (Array.isArray(events?.data) ? events.data : [])
      .filter(
        (event) =>
          event &&
          !["cancelled", "archived", "completed"].includes(event.status) &&
          eventTimestamp(event) >= Date.now(),
      )
      .sort((a, b) => eventTimestamp(a) - eventTimestamp(b))[0] || null;
  let onboardingBlockedKey = "provider.onboarding.blocked.categoryTodo";
  if (onboardingState?.serviceBlockReason === "identity") {
    onboardingBlockedKey = "provider.onboarding.blocked.identity";
  } else if (onboardingState?.serviceBlockReason === "category") {
    if (
      onboardingState.categoryState === "pending" ||
      onboardingState.categoryState === "mixed"
    ) {
      onboardingBlockedKey = "provider.onboarding.blocked.categoryPending";
    } else if (onboardingState.categoryState === "action_needed") {
      onboardingBlockedKey = "provider.onboarding.blocked.categoryAction";
    }
  }
  const addServiceAction = onboardingBlocked ? (
    onboardingIsOwner ? (
      <Button to="/dashboard/getting-started" icon={ListChecks}>
        {t("provider.onboarding.openGuide")}
      </Button>
    ) : (
      <Button to="/dashboard/verification" icon={ShieldCheck}>
        {t("provider.onboarding.blocked.openVerification")}
      </Button>
    )
  ) : (
    <Button to="/dashboard/services/new" icon={PlusCircle}>
      {t("provider.dashboard.addService")}
    </Button>
  );

  return (
    <div className="ga-page-enter">
      <PageHeader
        title={
          firstName
            ? t("provider.dashboard.welcome", { name: firstName })
            : t("provider.dashboard.welcomeAnonymous")
        }
        subtitle={
          canAccessFinance
            ? t(
                "provider.dashboard.subtitleFinance",
                "Here is a live snapshot of your earnings, orders and listings.",
              )
            : t(
                "provider.dashboard.subtitleOperations",
                "Here is a live snapshot of your orders, listings and client activity.",
              )
        }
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
            {addServiceAction}
          </>
        }
      />

      {setupCardVisible && (
        <ProviderSetupCard
          state={onboardingState}
          onDismiss={onboarding.dismiss}
          onResendEmail={onboarding.resendEmail}
          emailCooldown={onboarding.emailCooldown}
          resendingEmail={onboarding.resendingEmail}
          emailMessage={onboarding.emailMessage}
          emailError={onboarding.emailError}
        />
      )}

      <ErrorBox>{state.error}</ErrorBox>

      <Card style={{ marginBottom: "16px" }}>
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
                ? t(
                    "provider.dashboard.actionNeededCount",
                    "Orders needing attention: {count}",
                    { count: pendingOrders.length },
                  )
                : t("provider.dashboard.actionNeededHint")
            }
            actions={
              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                {pendingAcceptanceCount > 0 && (
                  <Link
                    to="/dashboard/orders?status=pending_acceptance"
                    className={INLINE_LINK_CLASS}
                    style={{
                      fontSize: "12px",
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
                  className={INLINE_LINK_CLASS}
                  style={{
                    fontSize: "12px",
                    color: C.blue,
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  {t("provider.dashboard.allOrders", "All orders")}
                  <ArrowRight
                    size={13}
                    aria-hidden="true"
                    className="rtl:rotate-180"
                  />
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
              {pendingOrders.map((order) => {
                const reason = actionReasonFor(order, t);
                return (
                  <Link
                    key={order.orderId}
                    to={`/dashboard/orders/${order.orderId}`}
                    className="ga-row flex flex-wrap items-center gap-2.5 px-3 py-3 sm:flex-nowrap sm:px-4"
                    style={{
                      borderBottom: `1px solid rgb(var(--paper-line))`,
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
                    <div style={{ flex: "1 1 140px", minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: 600,
                          color: C.text,
                          whiteSpace: "normal",
                          overflowWrap: "anywhere",
                          lineHeight: 1.4,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {order.serviceTitle || t("provider.common.serviceOrder")}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: C.muted,
                          overflowWrap: "anywhere",
                        }}
                      >
                        {order.client?.name || t("home.roleClient")} ·{" "}
                        {formatDate(order.createdAt)}
                      </div>
                      {reason ? (
                        <div
                          style={{
                            fontSize: "12px",
                            marginTop: "2px",
                            color: reason.tone,
                            fontWeight: reason.strong ? 600 : 400,
                            lineHeight: 1.45,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {reason.text}
                        </div>
                      ) : (
                        (() => {
                          const deadline = primaryOrderDeadline(order);
                          if (!deadline) return null;
                          const state = deadlineStatus(deadline.date);
                          return (
                            <div
                              style={{
                                fontSize: "12px",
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
                        })()
                      )}
                    </div>
                    <div className="ms-auto flex shrink-0 items-center gap-2">
                      <Badge
                        tone={
                          hasOpenDispute(order)
                            ? "red"
                            : statusTone(order.status)
                        }
                      >
                        {t(statusLabel(order))}
                      </Badge>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                          textAlign: "right",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {money(order.amount)}
                      </div>
                      <ChevronRight
                        size={14}
                        color={C.muted}
                        aria-hidden="true"
                        className="rtl:rotate-180"
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap",
              padding: "8px 16px",
              borderTop: `1px solid ${C.border}`,
              fontSize: "12.5px",
              color: openDisputesCount > 0 ? C.red : C.green,
            }}
          >
            {openDisputesCount > 0 ? (
              <>
                <AlertTriangle size={14} aria-hidden="true" />
                <span style={{ flex: "1 1 220px" }}>
                  {t("provider.dashboard.disputesUnderReview", {
                    count: openDisputesCount,
                  })}
                </span>
                <Link
                  to="/dashboard/disputes"
                  className={INLINE_LINK_CLASS}
                  style={{ color: C.blue, fontWeight: 600 }}
                >
                  {t("home.openDisputes")}
                </Link>
              </>
            ) : (
              <>
                <ShieldCheck size={14} aria-hidden="true" />
                <span>{t("provider.dashboard.noOpenDisputes")}</span>
              </>
            )}
          </div>
      </Card>

      <div
        className="grid grid-cols-1 min-[360px]:grid-cols-2 min-[901px]:grid-cols-4 [&>*]:min-w-0"
        style={{
          alignItems: "start",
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
              hint={t(
                "provider.dashboard.activeOrdersHint",
                "Orders you still need to deliver",
              )}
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

      {onboardingBlocked && !setupCardVisible && (
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "8px",
            padding: "10px 12px",
            marginBottom: "12px",
            borderRadius: "10px",
            border: "1px solid rgb(var(--c-amber-200))",
            background: "rgb(var(--c-amber-50))",
            color: C.text,
          }}
        >
          <ShieldAlert
            size={16}
            aria-hidden="true"
            style={{ color: C.warn, flexShrink: 0, marginTop: "2px" }}
          />
          <div style={{ minWidth: 0, flex: "1 1 200px" }}>
            <p
              style={{
                margin: 0,
                fontSize: `${TYPE_SCALE.body}px`,
                lineHeight: 1.5,
                color: C.text,
                overflowWrap: "anywhere",
              }}
            >
              {t(onboardingBlockedKey)}
            </p>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                columnGap: "14px",
                alignItems: "center",
              }}
            >
              <Link
                to="/dashboard/verification"
                className={INLINE_LINK_CLASS}
                style={{
                  fontSize: `${TYPE_SCALE.body}px`,
                  fontWeight: 600,
                  color: C.blue,
                  textDecoration: "underline",
                  overflowWrap: "anywhere",
                }}
              >
                {t("provider.onboarding.blocked.openVerification")}
              </Link>
              {onboardingIsOwner && (
                <Link
                  to="/dashboard/getting-started"
                  className={INLINE_LINK_CLASS}
                  style={{
                    fontSize: `${TYPE_SCALE.body}px`,
                    fontWeight: 600,
                    color: C.blue,
                    textDecoration: "underline",
                    overflowWrap: "anywhere",
                  }}
                >
                  {t("provider.onboarding.openGuide")}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      <Card style={{ marginBottom: "16px" }}>
        <CardHeader
          title={t("provider.dashboard.servicesPanelTitle")}
          subtitle={t(
            "provider.dashboard.servicesPanelHint",
            "Live listings, ratings and active clients",
          )}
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
                  fontSize: "12px",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
              >
                <Users size={12} aria-hidden="true" />
                {t(
                  "provider.dashboard.activeClients",
                  "{count} active clients",
                  { count: totalActiveClients },
                )}
              </span>
              <Link
                to="/dashboard/services"
                className={INLINE_LINK_CLASS}
                style={{
                  fontSize: "12px",
                  color: C.blue,
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                {t("provider.dashboard.allServices", "All services")}
                <ArrowRight
                  size={13}
                  aria-hidden="true"
                  className="rtl:rotate-180"
                />
              </Link>
            </>
          }
        />
        {badges.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              flexWrap: "wrap",
              padding: "8px 16px",
              borderBottom: `1px solid ${C.border}`,
            }}
          >
            {badges.map((badge) => {
              const BadgeIcon = badgeGlyph(badge);
              return (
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
                    fontSize: "12px",
                    fontWeight: 600,
                    color: C.text,
                    maxWidth: "100%",
                    minWidth: 0,
                  }}
                >
                  <BadgeIcon
                    size={12}
                    aria-hidden="true"
                    style={{ flexShrink: 0, color: C.blue }}
                  />
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      minWidth: 0,
                    }}
                  >
                    {badge.name || badge.key}
                  </span>
                  {badge.kind === "performance" && (
                    <span
                      style={{
                        fontSize: "12px",
                        color: "rgb(var(--c-amber-800))",
                        flexShrink: 0,
                      }}
                    >
                      {t(
                        "provider.profile.performanceBadge",
                        "Performance",
                      )}
                    </span>
                  )}
                </span>
              );
            })}
            <Link
              to="/dashboard/verification"
              className={INLINE_LINK_CLASS}
              style={{
                marginInlineStart: "auto",
                fontSize: "12px",
                color: C.blue,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              {t("home.verification")}
              <ArrowRight
                size={13}
                aria-hidden="true"
                className="rtl:rotate-180"
              />
            </Link>
          </div>
        )}
        {(totalServices > 0 || services.length > 0) && (
          <div
            style={{
              padding: "8px 16px",
              borderBottom: `1px solid ${C.border}`,
              fontSize: "12px",
              color: C.muted,
              lineHeight: 1.5,
              overflowWrap: "anywhere",
            }}
          >
            {t("provider.status.online")}: {online} ·{" "}
            {t("provider.status.underReview")}: {underReview} ·{" "}
            {t("provider.status.draft")}: {drafts}
          </div>
        )}
        {services.length === 0 ? (
          <EmptyState
            title={t("provider.dashboard.noServices")}
            text={t(
              "provider.dashboard.noServicesText",
              "Create your first listing to start receiving clients.",
            )}
            action={setupCardVisible ? null : addServiceAction}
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
                    borderBottom: `1px solid rgb(var(--paper-line))`,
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
                        flexWrap: "wrap",
                        gap: "8px",
                        marginTop: "2px",
                        fontSize: "12px",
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
                          color="rgb(var(--c-amber-500))"
                          fill={rating ? "rgb(var(--c-amber-500))" : "none"}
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
                  <ChevronRight
                    size={15}
                    color={C.muted}
                    aria-hidden="true"
                    className="rtl:rotate-180"
                  />
                </Link>
              );
            })}
            {totalServices > 6 && (
              <div style={{ padding: "8px 16px", textAlign: "center" }}>
                <Link
                  to="/dashboard/services"
                  className={INLINE_LINK_CLASS}
                  style={{
                    fontSize: "12px",
                    color: C.blue,
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  {t(
                    "provider.dashboard.viewAllServices",
                    "View all {count} services",
                    { count: totalServices },
                  )}
                  <ArrowRight
                    size={13}
                    aria-hidden="true"
                    className="rtl:rotate-180"
                  />
                </Link>
              </div>
            )}
          </div>
        )}
      </Card>

      <Card style={{ marginBottom: "16px" }}>
        <CardHeader
          title={t("home.events")}
          subtitle={t(
            "provider.dashboard.eventsHint",
            "Free live sessions from Germany Assist and your own events",
          )}
          actions={
            <Link
              to="/dashboard/events"
              className={INLINE_LINK_CLASS}
              style={{
                fontSize: "12.5px",
                color: C.blue,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              {t("provider.dashboard.browse", "Browse")}
              <ArrowRight
                size={13}
                aria-hidden="true"
                className="rtl:rotate-180"
              />
            </Link>
          }
        />
        {eventsError ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "14px 16px",
              fontSize: `${TYPE_SCALE.body}px`,
              color: C.red,
              lineHeight: 1.5,
              flexWrap: "wrap",
            }}
          >
            <AlertTriangle size={14} aria-hidden="true" />
            <span>
              {t("public.discover.eventsUnavailable", "Events unavailable")}
            </span>
          </div>
        ) : nextEvent ? (
          <div style={{ padding: "12px 16px", display: "grid", gap: "4px" }}>
            <span
              style={{
                fontSize: `${TYPE_SCALE.meta}px`,
                fontWeight: 700,
                color: C.green,
              }}
            >
              {t("provider.dashboard.eventNext", "Next event")}
            </span>
            <div
              style={{
                fontSize: `${TYPE_SCALE.body}px`,
                fontWeight: 600,
                color: C.text,
                lineHeight: 1.4,
                overflowWrap: "anywhere",
              }}
            >
              {nextEvent.title}
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "6px 10px",
                fontSize: `${TYPE_SCALE.meta}px`,
                color: C.muted,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Calendar size={12} aria-hidden="true" />
                {formatDate(nextEvent.eventDate)}
              </span>
              {nextEvent.capacity !== undefined &&
                nextEvent.capacity !== null && (
                  <span>
                    {t(
                      "provider.events.registeredOf",
                      "{registered} / {capacity} registered",
                      {
                        registered: nextEvent.registeredCount ?? 0,
                        capacity: nextEvent.capacity,
                      },
                    )}
                  </span>
                )}
            </div>
          </div>
        ) : (
          <div
            style={{
              padding: "14px 16px",
              fontSize: `${TYPE_SCALE.body}px`,
              color: C.muted,
              lineHeight: 1.5,
            }}
          >
            {t("provider.dashboard.noUpcomingEvents", "No upcoming events")}
          </div>
        )}
      </Card>
    </div>
  );
}
