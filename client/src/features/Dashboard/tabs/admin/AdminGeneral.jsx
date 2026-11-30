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

export default function AdminGeneral() {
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
      getAllUsers(),
      getAllRequests({ page: 1, limit: 1, status: "pending" }),
    ]);

    const [servicesResult, financeResult, ordersResult, usersResult, verificationResult] =
      results;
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
      setUsers(Array.isArray(usersResult.value) ? usersResult.value : []);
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
        label: "Services",
        value: errors.services ? "—" : services?.totalServices ?? 0,
        hint: errors.services
          ? "Could not load"
          : `${services?.totalLiveServices ?? 0} live · ${services?.totalPendingServices ?? 0} pending`,
        icon: Briefcase,
        tone: "sky",
        to: "/dashboard/services",
      },
      {
        label: "Orders",
        value: errors.orders ? "—" : orders?.total ?? 0,
        hint: errors.finance
          ? "Order total"
          : `${finance?.disputes ?? 0} disputes awaiting resolution`,
        icon: ShoppingBag,
        tone: "indigo",
        to: "/dashboard/orders",
      },
      {
        label: "Users",
        value: errors.users ? "—" : users?.length ?? 0,
        hint: "Admins, clients and providers",
        icon: Users,
        tone: "green",
        to: "/dashboard/users",
      },
      {
        label: "Platform revenue",
        value: errors.finance ? "—" : formatMoney(finance?.grossTotal ?? 0),
        hint: errors.finance
          ? "Could not load"
          : `${formatMoney(finance?.escrow ?? 0)} held in escrow`,
        icon: Wallet,
        tone: "amber",
        to: "/dashboard/finance",
      },
    ],
    [errors, services, orders, users, finance],
  );

  if (loading) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Admin overview"
          description="Loading platform activity and approvals…"
        />
        <LoadingState label="Loading admin overview" rows={2} />
      </div>
    );
  }

  if (allFailed) {
    return (
      <div className="space-y-5">
        <PageHeader title="Admin overview" />
        <ErrorState
          title="Overview unavailable"
          message="The admin statistics could not be loaded. Check your connection and try again."
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Admin overview"
        description="A live snapshot of services, orders, finance and the approvals waiting for your team."
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Refresh
          </Button>
        }
      />

      {errorCount > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Some statistics could not be loaded. The affected cards show “—”.{" "}
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="font-semibold underline underline-offset-2 hover:text-amber-950"
          >
            Try again
          </button>
        </div>
      )}

      <section aria-label="Platform overview" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {overviewCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Pending approvals"
            description="Work that is waiting on an admin decision."
            actions={
              <Badge tone={pendingApprovals > 0 ? "amber" : "green"}>
                {pendingApprovals > 0 ? `${pendingApprovals} waiting` : "All clear"}
              </Badge>
            }
          />
          {pendingApprovals === 0 ? (
            <EmptyState
              icon={BadgeCheck}
              title="No approvals waiting"
              description="New service submissions and verification requests will appear here."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              <ApprovalRow
                icon={Briefcase}
                title="Service approvals"
                description="New services waiting to go live."
                count={pendingServices}
                to="/dashboard/services"
                unavailable={errors.services}
              />
              <ApprovalRow
                icon={ShieldCheck}
                title="Verification requests"
                description="Provider identity and category checks."
                count={pendingVerification}
                to="/dashboard/service-providers/verification"
                unavailable={errors.verification}
              />
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Platform finance" />
          {errors.finance || !finance ? (
            <div className="p-5">
              <p className="text-sm text-slate-500">Finance statistics are unavailable.</p>
            </div>
          ) : (
            <dl className="divide-y divide-slate-100 text-sm">
              <FinanceRow label="Gross revenue" value={formatMoney(finance.grossTotal ?? 0)} />
              <FinanceRow label="Held in escrow" value={formatMoney(finance.escrow ?? 0)} />
              <FinanceRow label="Open disputes" value={finance.disputes ?? 0} />
            </dl>
          )}
          <div className="border-t border-slate-100 px-5 py-3">
            <LinkButton to="/dashboard/finance" variant="secondary" icon={CreditCard}>
              Open finance
            </LinkButton>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Services" />
          {errors.services || !services ? (
            <p className="p-5 text-sm text-slate-500">Service statistics are unavailable.</p>
          ) : (
            <dl className="divide-y divide-slate-100 text-sm">
              <FinanceRow label="Total" value={services.totalServices ?? 0} />
              <FinanceRow label="Live" value={services.totalLiveServices ?? 0} />
              <FinanceRow label="Pending" value={services.totalPendingServices ?? 0} />
              <FinanceRow label="Rejected" value={services.totalRejectedServices ?? 0} />
            </dl>
          )}
          <div className="border-t border-slate-100 px-5 py-3">
            <LinkButton to="/dashboard/services" variant="secondary" icon={Briefcase}>
              Manage services
            </LinkButton>
          </div>
        </Card>

        <Card>
          <CardHeader title="Verification queue" />
          {errors.verification ? (
            <p className="p-5 text-sm text-slate-500">Verification statistics are unavailable.</p>
          ) : (
            <div className="p-5">
              <p className="text-3xl font-bold text-slate-900">{verification?.total ?? 0}</p>
              <p className="mt-1 text-sm text-slate-500">
                pending verification request
                {(verification?.total ?? 0) === 1 ? "" : "s"}
              </p>
            </div>
          )}
          <div className="border-t border-slate-100 px-5 py-3">
            <LinkButton
              to="/dashboard/service-providers/verification"
              variant="secondary"
              icon={ShieldCheck}
            >
              Review requests
            </LinkButton>
          </div>
        </Card>

        <Card>
          <CardHeader title="Quick actions" />
          <div className="grid gap-2 p-4">
            <QuickAction to="/dashboard/users" icon={Users} label="Manage users" />
            <QuickAction to="/dashboard/orders" icon={ShoppingBag} label="Review orders" />
            <QuickAction to="/dashboard/service-providers" icon={Briefcase} label="Service providers" />
            <QuickAction to="/dashboard/events" icon={Calendar} label="Events" />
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
        className="flex min-h-16 items-start gap-3 px-5 py-4 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-700"
      >
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
          <Icon size={18} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-900">{title}</span>
          <span className="mt-0.5 block text-sm text-slate-500">{description}</span>
        </span>
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          {unavailable ? "—" : count}
          <ArrowRight size={16} className="text-slate-400" aria-hidden="true" />
        </span>
      </Link>
    </li>
  );
}

function FinanceRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function QuickAction({ to, icon, label }) {
  const Icon = icon;
  return (
    <LinkButton to={to} variant="secondary" icon={Icon} className="justify-start">
      {label}
    </LinkButton>
  );
}
