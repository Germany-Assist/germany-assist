import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  ExternalLink,
  Mail,
  MessageSquare,
  RefreshCw,
  Scale,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import {
  fetchClientOrderDetail,
  openNewDispute,
} from "../../../../api/clientUserApis";
import DisputeModal from "../../../../components/ui/dashboard/DisputeModal";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorState,
  InlineNotice,
  LoadingState,
  PageHeader,
  StatusBadge,
  errorText,
  formatDateTime,
  formatMoney,
  humanize,
} from "../../clientUi";

function normalizeOrder(response) {
  if (!response) return null;
  if (Object.prototype.hasOwnProperty.call(response, "data")) {
    if (Array.isArray(response.data)) return response.data[0] || null;
    return response.data || null;
  }
  if (response.id) return response;
  if (response.order) return response.order;
  return null;
}

export default function ClientOrderDetail() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState(null);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState("success");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setStatus(null);
    try {
      const response = await fetchClientOrderDetail(orderId);
      const normalized = normalizeOrder(response);
      if (!normalized) {
        setStatus(404);
        setError("We could not find this order.");
      } else {
        setOrder(normalized);
      }
    } catch (err) {
      const code = err?.response?.status;
      setStatus(code || 500);
      if (code === 404) {
        setError("This order does not exist, or it is no longer available.");
      } else if (code === 403) {
        setError("This order belongs to another account. You do not have permission to view it.");
      } else {
        setError(errorText(err, "Could not load this order."));
      }
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const handleDispute = async (data) => {
    setNotice("");
    setNoticeTone("success");
    try {
      const response = await openNewDispute({ ...data, orderId });
      setNotice(response?.message || "Your dispute has been opened.");
      setDisputeOpen(false);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setNoticeTone("error");
      setNotice(errorText(err, "The dispute could not be opened."));
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <PageHeader title="Order details" description="Loading this order…" />
        <LoadingState label="Loading order" rows={3} />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="space-y-5">
        <Link
          to="/dashboard/orders"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl text-sm font-semibold text-sky-700 hover:text-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to orders
        </Link>
        <PageHeader
          title={status === 403 ? "Order access denied" : "Order not found"}
          description={
            status === 403
              ? "You do not have permission to open this order."
              : "The order may have been removed or the link is incorrect."
          }
        />
        <ErrorState
          title={status === 403 ? "Access denied" : "Order unavailable"}
          message={error}
          onRetry={status === 403 || status === 404 ? undefined : () => setReloadKey((key) => key + 1)}
        />
      </div>
    );
  }

  const hasDispute = Boolean(order.dispute);
  const canDispute =
    !hasDispute &&
    (order.status === "active" || order.status === "pending_completion");
  const provider =
    order.serviceProvider || order.provider || order.ServiceProvider || null;
  const client = order.client || order.user || null;
  const conversationTarget =
    order.conversationId || provider?.email || client?.email || "";

  return (
    <div className="space-y-5">
      <DisputeModal
        isOpen={disputeOpen}
        onClose={() => setDisputeOpen(false)}
        itemName={order.serviceTitle || `order ${order.orderId}`}
        onSubmit={handleDispute}
      />

      <Link
        to="/dashboard/orders"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl text-sm font-semibold text-sky-700 hover:text-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to orders
      </Link>

      <PageHeader
        title={order.serviceTitle || "Order details"}
        description={`Order ${order.orderId}`}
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

      {notice && <InlineNotice tone={noticeTone}>{notice}</InlineNotice>}

      <Card>
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={order.status} />
              <Badge tone="slate">
                {order.serviceType === "timeline" ? "Timeline service" : "One-time service"}
              </Badge>
              {hasDispute && <Badge tone="red">Disputed</Badge>}
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              {order.serviceTitle || "Service order"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Purchased on {formatDateTime(order.createdAt)}
            </p>
          </div>
          <div className="shrink-0 rounded-2xl bg-slate-50 px-5 py-4 text-left sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Amount
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {formatMoney(order.amount, order.currency)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-slate-100 p-4">
          {order.serviceType === "timeline" && order.relatedId && (
            <Link
              to={`/timeline/${order.relatedId}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              <ExternalLink size={16} aria-hidden="true" />
              Open timeline
            </Link>
          )}
          <Link
            to={
              conversationTarget
                ? `/dashboard/messages?with=${encodeURIComponent(conversationTarget)}`
                : "/dashboard/messages"
            }
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-sky-500 hover:text-sky-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
          >
            <MessageSquare size={16} aria-hidden="true" />
            Go to conversation
          </Link>
          <Link
            to={order.serviceId ? `/service/${order.serviceId}` : "/services"}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-sky-500 hover:text-sky-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
          >
            <ShoppingBag size={16} aria-hidden="true" />
            View service
          </Link>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Order information" />
          <dl className="grid gap-5 p-5 sm:grid-cols-2">
            <Detail label="Order ID" value={order.orderId} />
            <Detail label="Status" value={humanize(order.status || "unknown")} />
            <Detail label="Service type" value={humanize(order.serviceType || "one time")} />
            <Detail label="Currency" value={order.currency || "EUR"} />
            <Detail
              label="Created"
              value={formatDateTime(order.createdAt)}
              icon={CalendarClock}
            />
            <Detail label="Last updated" value={formatDateTime(order.updatedAt || order.createdAt)} />
            {order.relatedId && <Detail label="Timeline reference" value={order.relatedId} />}
          </dl>
        </Card>

        <Card>
          <CardHeader title="People" />
          <div className="space-y-4 p-5">
            {client ? (
              <PersonCard title="Client" person={client} icon={UserRound} />
            ) : (
              <p className="text-sm text-slate-500">Client details are not attached to this order.</p>
            )}
            {provider ? (
              <PersonCard title="Service provider" person={provider} icon={UserRound} />
            ) : (
              <p className="text-sm text-slate-500">
                Provider contact details are not included in this order view. Use the conversation to reach them.
              </p>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Dispute"
          description="Raise a dispute only when the service did not match the agreement."
          actions={
            hasDispute ? (
              <Link
                to={`/dashboard/disputes?order=${encodeURIComponent(order.orderId)}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                <Scale size={16} aria-hidden="true" />
                Dispute centre
              </Link>
            ) : (
              canDispute && (
                <Button
                  variant="danger"
                  icon={AlertTriangle}
                  onClick={() => setDisputeOpen(true)}
                >
                  Open dispute
                </Button>
              )
            )
          }
        />
        <div className="p-5">
          {hasDispute ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={order.dispute.status} />
                {order.dispute.resolution && (
                  <Badge tone="indigo">{humanize(order.dispute.resolution)}</Badge>
                )}
              </div>
              <p className="mt-2 text-sm font-medium text-rose-900">
                {humanize(order.dispute.reason || "Dispute")}
              </p>
              <p className="mt-1 text-sm text-rose-800">
                Opened {formatDateTime(order.dispute.createdAt)}
                {order.dispute.updatedAt
                  ? ` · Last update ${formatDateTime(order.dispute.updatedAt)}`
                  : ""}
              </p>
              <Link
                to={`/dashboard/disputes?order=${encodeURIComponent(order.orderId)}`}
                className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-rose-800 underline underline-offset-2"
              >
                Read the full dispute and provider response
              </Link>
            </div>
          ) : canDispute ? (
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-600">
                No dispute is open for this order. If the delivery does not match the agreement, you can raise one here.
              </p>
              <Button
                variant="secondary"
                icon={AlertTriangle}
                onClick={() => setDisputeOpen(true)}
              >
                Open dispute
              </Button>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Disputes can be opened while an order is active or pending completion. This order is {humanize(order.status || "not active")}.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}

function Detail({ label, value, icon: Icon }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </dt>
      <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-800">
        {Icon && <Icon size={15} className="text-slate-400" aria-hidden="true" />}
        {value || "—"}
      </dd>
    </div>
  );
}

function PersonCard({ title, person, icon }) {
  const Icon = icon;
  const name =
    person.name ||
    [person.firstName, person.lastName].filter(Boolean).join(" ") ||
    person.email ||
    "Unknown";
  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <Icon size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            {title}
          </p>
          <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
          {person.email && (
            <a
              href={`mailto:${person.email}`}
              className="mt-1 inline-flex items-center gap-1.5 text-sm text-sky-700 hover:underline"
            >
              <Mail size={14} aria-hidden="true" />
              {person.email}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
