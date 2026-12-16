import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Calendar,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
} from "lucide-react";
import {
  getAllFinanceStatistical,
  getAllOrders,
  getAllRequests,
  getAllServicesStatistical,
  getAllUsers,
} from "../../../../api/adminApis";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  LinkButton,
  LoadingState,
  PageHeader,
  StatCard,
  formatMoney,
} from "../../clientUi";
import { useT } from "../../../../i18n";

export default function AdminGeneral() {
  const t = useT();
  const [services, setServices] = useState(null);
  const [finance, setFinance] = useState(null);
  const [orders, setOrders] = useState(null);
  const [users, setUsers] = useState(null);
  const [verification, setVerification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setErrors({});
    setServices(null);
    setFinance(null);
    setOrders(null);
    setUsers(null);
    setVerification(null);
    const results = await Promise.allSettled([
      getAllServicesStatistical(),
      getAllFinanceStatistical(),
      getAllOrders({ page: 1, limit: 1 }),
      getAllUsers({ page: 1, limit: 1 }),
      getAllRequests({ page: 1, limit: 1, status: "pending" }),
    ]);

    const [
      servicesResult,
      financeResult,
      ordersResult,
      usersResult,
      verificationResult,
    ] = results;
    const nextErrors = {};

    if (servicesResult.status === "fulfilled") {
      setServices(servicesResult.value?.data || null);
    } else nextErrors.services = true;

    if (financeResult.status === "fulfilled") {
      setFinance(financeResult.value?.data || null);
    } else nextErrors.finance = true;

    if (ordersResult.status === "fulfilled") {
      setOrders(ordersResult.value?.meta || { total: 0 });
    } else nextErrors.orders = true;

    if (usersResult.status === "fulfilled") {
      const value = usersResult.value;
      setUsers(
        Array.isArray(value)
          ? { total: value.length, data: value }
          : {
              total: Number(value?.total ?? value?.data?.length ?? 0),
              data: Array.isArray(value?.data) ? value.data : [],
            },
      );
    } else nextErrors.users = true;

    if (verificationResult.status === "fulfilled") {
      setVerification(verificationResult.value?.meta || { total: 0 });
    } else nextErrors.verification = true;

    setErrors(nextErrors);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const pendingServices = services?.totalPendingServices ?? 0;
  const pendingVerification = verification?.total ?? 0;
  const pendingApprovals = pendingServices + pendingVerification;
  const errorCount = Object.keys(errors).length;
  const allFailed = errorCount === 5;

  const overviewCards = useMemo(
    () => [
      {
        label: t("nav.services"),
        value: errors.services ? "—" : (services?.totalServices ?? 0),
        hint: errors.services
          ? t("admin.common.couldNotLoad")
          : t("admin.general.servicesHint", undefined, {
              live: services?.totalLiveServices ?? 0,
              pending: services?.totalPendingServices ?? 0,
            }),
        icon: Briefcase,
        tone: "sky",
        to: "/dashboard/services",
      },
      {
        label: t("home.orders"),
        value: errors.orders ? "—" : (orders?.total ?? 0),
        hint: errors.finance
          ? t("admin.general.orderTotal")
          : t("admin.general.disputesAwaiting", undefined, {
              count: finance?.disputes ?? 0,
            }),
        icon: ShoppingBag,
        tone: "indigo",
        to: "/dashboard/orders",
      },
      {
        label: t("home.users"),
        value: errors.users ? "—" : (users?.total ?? users?.data?.length ?? 0),
        hint: t("admin.general.usersHint"),
        icon: Users,
        tone: "green",
        to: "/dashboard/users",
      },
      {
        label: t("home.platformRevenue"),
        value: errors.finance ? "—" : formatMoney(finance?.grossTotal ?? 0),
        hint: errors.finance
          ? t("admin.common.couldNotLoad")
          : t("admin.general.heldInEscrowAmount", undefined, {
              amount: formatMoney(finance?.escrow ?? 0),
            }),
        icon: Wallet,
        tone: "amber",
        to: "/dashboard/finance",
      },
    ],
    [errors, services, orders, users, finance, t],
  );

  if (loading) {
    return (
      <div className="space-y-5">
        <PageHeader
          title={t("admin.general.title")}
          description={t("admin.general.loadingSubtitle")}
        />
        <LoadingState label={t("admin.general.loading")} rows={2} />
      </div>
    );
  }

  if (allFailed) {
    return (
      <div className="space-y-5">
        <PageHeader title={t("admin.general.title")} />
        <ErrorState
          title={t("admin.general.unavailableTitle")}
          message={t("admin.general.unavailableBody")}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("admin.general.title")}
        description={t("admin.general.subtitle")}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={() => setReloadKey((key) => key + 1)}
          >
            {t("admin.common.refresh")}
          </Button>
        }
      />

      {errorCount > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("admin.general.partialError")}{" "}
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
        aria-label={t("admin.general.overviewAria")}
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {overviewCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title={t("home.pendingApprovals")}
            description={t("admin.general.pendingDesc")}
            actions={
              <Badge tone={pendingApprovals > 0 ? "amber" : "green"}>
                {pendingApprovals > 0
                  ? t("admin.general.waiting", undefined, {
                      count: pendingApprovals,
                    })
                  : t("admin.general.allClear")}
              </Badge>
            }
          />
          {pendingApprovals === 0 ? (
            <EmptyState
              icon={BadgeCheck}
              title={t("admin.general.noApprovals")}
              description={t("admin.general.noApprovalsHint")}
            />
          ) : (
            <ul className="divide-y divide-paper-line/60">
              <ApprovalRow
                icon={Briefcase}
                title={t("admin.general.serviceApprovals")}
                description={t("admin.general.serviceApprovalsHint")}
                count={pendingServices}
                to="/dashboard/services"
                unavailable={errors.services}
              />
              <ApprovalRow
                icon={ShieldCheck}
                title={t("admin.general.verificationRequests")}
                description={t("admin.general.verificationRequestsHint")}
                count={pendingVerification}
                to="/dashboard/service-providers/verification"
                unavailable={errors.verification}
              />
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title={t("admin.general.platformFinance")} />
          {errors.finance || !finance ? (
            <div className="p-5">
              <p className="text-sm text-ink-500">
                {t("admin.general.financeUnavailable")}
              </p>
            </div>
          ) : (
            <dl className="divide-y divide-paper-line/60 text-sm">
              <FinanceRow
                label={t("admin.general.grossRevenue")}
                value={formatMoney(finance.grossTotal ?? 0)}
              />
              <FinanceRow
                label={t("admin.general.heldInEscrow")}
                value={formatMoney(finance.escrow ?? 0)}
              />
              <FinanceRow
                label={t("home.openDisputes")}
                value={finance.disputes ?? 0}
              />
            </dl>
          )}
          <div className="border-t border-paper-line px-5 py-3">
            <LinkButton
              to="/dashboard/finance"
              variant="secondary"
              icon={CreditCard}
            >
              {t("admin.general.openFinance")}
            </LinkButton>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title={t("nav.services")} />
          {errors.services || !services ? (
            <p className="p-5 text-sm text-ink-500">
              {t("admin.general.servicesUnavailable")}
            </p>
          ) : (
            <dl className="divide-y divide-paper-line/60 text-sm">
              <FinanceRow
                label={t("admin.general.total")}
                value={services.totalServices ?? 0}
              />
              <FinanceRow
                label={t("admin.general.live")}
                value={services.totalLiveServices ?? 0}
              />
              <FinanceRow
                label={t("admin.status.pending")}
                value={services.totalPendingServices ?? 0}
              />
              <FinanceRow
                label={t("admin.status.rejected")}
                value={services.totalRejectedServices ?? 0}
              />
            </dl>
          )}
          <div className="border-t border-paper-line px-5 py-3">
            <LinkButton
              to="/dashboard/services"
              variant="secondary"
              icon={Briefcase}
            >
              {t("admin.general.manageServices")}
            </LinkButton>
          </div>
        </Card>

        <Card>
          <CardHeader title={t("admin.general.verificationQueue")} />
          {errors.verification ? (
            <p className="p-5 text-sm text-ink-500">
              {t("admin.general.verificationUnavailable")}
            </p>
          ) : (
            <div className="p-5">
              <p className="text-3xl font-semibold tabular-nums text-ink-950">
                {verification?.total ?? 0}
              </p>
              <p className="mt-1 text-sm text-ink-500">
                {t("admin.general.pendingVerification")}
              </p>
            </div>
          )}
          <div className="border-t border-paper-line px-5 py-3">
            <LinkButton
              to="/dashboard/service-providers/verification"
              variant="secondary"
              icon={ShieldCheck}
            >
              {t("admin.general.reviewRequests")}
            </LinkButton>
          </div>
        </Card>

        <Card>
          <CardHeader title={t("admin.general.quickActions")} />
          <div className="grid gap-2 p-4">
            <QuickAction
              to="/dashboard/users"
              icon={Users}
              label={t("admin.general.manageUsers")}
            />
            <QuickAction
              to="/dashboard/orders"
              icon={ShoppingBag}
              label={t("admin.general.reviewOrders")}
            />
            <QuickAction
              to="/dashboard/service-providers"
              icon={Briefcase}
              label={t("admin.general.serviceProviders")}
            />
            <QuickAction
              to="/dashboard/events"
              icon={Calendar}
              label={t("nav.events")}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}

function ApprovalRow({ icon, title, description, count, to, unavailable }) {
  const Icon = icon;
  return (
    <li>
      <Link
        to={to}
        className="flex min-h-16 items-start gap-3 px-5 py-4 transition hover:bg-paper-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink-900"
      >
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
          <Icon size={18} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-ink-950">
            {title}
          </span>
          <span className="mt-0.5 block text-sm text-ink-500">
            {description}
          </span>
        </span>
        <span className="flex items-center gap-2 text-sm font-semibold text-ink-950">
          {unavailable ? "—" : count}
          <ArrowRight size={16} className="text-ink-500" aria-hidden="true" />
        </span>
      </Link>
    </li>
  );
}

function FinanceRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-3">
      <dt className="text-ink-500">{label}</dt>
      <dd className="font-semibold text-ink-950">{value}</dd>
    </div>
  );
}

function QuickAction({ to, icon, label }) {
  const Icon = icon;
  return (
    <LinkButton
      to={to}
      variant="secondary"
      icon={Icon}
      className="justify-start"
    >
      {label}
    </LinkButton>
  );
}
