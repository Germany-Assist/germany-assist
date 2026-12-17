import React from "react";
import {
  Ban,
  CalendarDays,
  Check,
  MessageSquare,
  XCircle,
} from "lucide-react";
import {
  isActiveDispute,
  orderStatusLabel,
  orderStatusTone,
} from "../../../../utils/orderStatus";
import {
  Badge,
  Button,
  C,
  TYPE_SCALE,
  disputeResolutionLabel,
  formatDate,
  money,
} from "../../ui";
import OrderDeadlineMeta from "./OrderDeadlineMeta";
import OrderMoreMenu from "./OrderMoreMenu";
import {
  ORDER_TABLE_COLUMNS,
  isAcceptanceExpired,
  orderChatHref,
} from "./orderRowUtils";

const cellStyle = {
  padding: "12px 14px",
  borderBottom: "1px solid rgb(var(--paper-line))",
  verticalAlign: "top",
  textAlign: "start",
  fontSize: "13px",
  color: C.text,
};

export function OrderTableHead({ t }) {
  return (
    <thead>
      <tr>
        {ORDER_TABLE_COLUMNS.map((column) => (
          <th
            key={column.key}
            scope="col"
            style={{
              padding: "10px 14px",
              fontSize: `${TYPE_SCALE.meta}px`,
              fontWeight: 600,
              color: C.muted,
              borderBottom: `1px solid ${C.border}`,
              textAlign: column.align === "end" ? "end" : "start",
              lineHeight: 1.4,
            }}
          >
            {t(column.labelKey, column.fallback)}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function OrderServiceSummary({ order, t }) {
  const typeLabel =
    order.serviceType === "timeline"
      ? t("order.type.timeline", "Timeline plan")
      : t("order.type.oneTime", "One-time service");
  return (
    <div style={{ minWidth: 0 }}>
      <div
        style={{
          fontSize: "13px",
          fontWeight: 600,
          color: C.text,
          lineHeight: 1.4,
          overflowWrap: "anywhere",
        }}
      >
        {order.serviceTitle || t("provider.common.service", "Service")}
      </div>
      {typeLabel && (
        <div
          style={{
            fontSize: "12px",
            color: C.muted,
            lineHeight: 1.4,
            marginTop: "2px",
            overflowWrap: "anywhere",
          }}
        >
          {typeLabel}
        </div>
      )}
    </div>
  );
}

export function OrderClientSummary({ order, t }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div
        style={{
          fontSize: "13px",
          fontWeight: 500,
          color: C.text,
          lineHeight: 1.4,
          overflowWrap: "anywhere",
        }}
      >
        {order.client?.name || t("home.roleClient", "Client")}
      </div>
      {order.client?.email && (
        <div
          style={{
            fontSize: "12px",
            color: C.muted,
            lineHeight: 1.4,
            marginTop: "2px",
            overflowWrap: "anywhere",
          }}
        >
          {order.client.email}
        </div>
      )}
    </div>
  );
}

export function OrderStatusSummary({ order, now, t }) {
  const activeDispute = isActiveDispute(order);
  const badgeStatus = activeDispute ? "disputed" : order.status;
  const dispute = order.dispute || order.Dispute || null;
  const resolvedOutcome =
    dispute && !activeDispute && dispute.resolution ? dispute.resolution : "";
  const cancellationRequested =
    order.cancellationRequestedBy === "client" &&
    ["pending_acceptance", "active"].includes(order.status);

  return (
    <div style={{ display: "grid", gap: "4px", justifyItems: "start" }}>
      <Badge tone={orderStatusTone(badgeStatus)}>
        {orderStatusLabel(badgeStatus, t)}
      </Badge>
      <OrderDeadlineMeta order={order} now={now} />
      {cancellationRequested && (
        <span
          style={{
            fontSize: "12px",
            fontWeight: 600,
            color: C.warn,
            lineHeight: 1.45,
          }}
        >
          {t(
            "provider.orders.cancellationRequested",
            "Client requested cancellation",
          )}
        </span>
      )}
      {resolvedOutcome && (
        <span
          style={{
            fontSize: "12px",
            color: C.muted,
            lineHeight: 1.45,
          }}
        >
          {t(
            "provider.orders.disputeResolved",
            "Dispute resolved · {outcome}",
            { outcome: disputeResolutionLabel(resolvedOutcome, t) },
          )}
        </span>
      )}
    </div>
  );
}

export function OrderRowActions({
  order,
  now,
  busyId,
  onAccept,
  onDeliver,
  onDecline,
  onCancel,
  t,
}) {
  if (!order) return null;
  const acceptanceExpired = isAcceptanceExpired(order, now);
  const cancellationRequestedByClient =
    order.cancellationRequestedBy === "client" &&
    ["pending_acceptance", "active"].includes(order.status);
  const hasOpenDispute = isActiveDispute(order);
  const canAgreeCancel =
    cancellationRequestedByClient && !hasOpenDispute;
  const canCancelProactively =
    order.status === "active" &&
    !cancellationRequestedByClient &&
    !hasOpenDispute;

  const menuItems = [];
  if (order.status === "pending_acceptance" && !acceptanceExpired) {
    menuItems.push({
      key: "decline",
      label: t("provider.orders.decline", "Decline"),
      icon: XCircle,
      tone: "danger",
      onClick: () => onDecline?.(order),
    });
  }
  if (canAgreeCancel) {
    menuItems.push({
      key: "agree-cancel",
      label: t("provider.orders.agreeCancel", "Agree to cancel"),
      icon: Ban,
      tone: "danger",
      onClick: () => onCancel?.(order),
    });
  }
  if (canCancelProactively) {
    menuItems.push({
      key: "cancel",
      label: t("provider.orders.cancelOrder", "Cancel order"),
      icon: Ban,
      tone: "danger",
      onClick: () => onCancel?.(order),
    });
  }
  menuItems.push({
    key: "message-client",
    label: t("provider.orderDetail.messageClient", "Message client"),
    icon: MessageSquare,
    to: orderChatHref(order),
  });
  if (
    order.serviceType === "timeline" &&
    order.serviceId &&
    order.relatedId
  ) {
    menuItems.push({
      key: "timeline",
      label: t("provider.workspace.openTimeline", "Open timeline"),
      icon: CalendarDays,
      to: `/dashboard/services/${order.serviceId}/timelines/${order.relatedId}`,
    });
  }

  const acceptLoading = busyId === order.orderId;

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "8px",
      }}
    >
      {order.status === "pending_acceptance" &&
        (acceptanceExpired ? (
          <span
            role="status"
            style={{
              fontSize: "12px",
              fontWeight: 600,
              color: C.red,
              lineHeight: 1.45,
            }}
          >
            {t(
              "provider.orders.acceptExpiredAction",
              "Acceptance window expired",
            )}
          </span>
        ) : (
          <Button
            variant="primary"
            icon={Check}
            loading={acceptLoading}
            aria-busy={acceptLoading || undefined}
            onClick={() => onAccept?.(order)}
          >
            {t("provider.orders.accept", "Accept order")}
          </Button>
        ))}
      {order.status === "active" && (
        <Button variant="success" onClick={() => onDeliver?.(order)}>
          {t("provider.orders.deliver", "Deliver")}
        </Button>
      )}
      <Button
        to={`/dashboard/orders/${order.orderId}`}
        variant="secondary"
        aria-label={`${t("provider.common.details", "Details")} #${order.orderId}`}
      >
        {t("provider.common.details", "Details")}
      </Button>
      <OrderMoreMenu
        items={menuItems}
        label={t("provider.orders.moreActions", "More actions")}
        triggerLabel={`${t("provider.orders.moreActions", "More actions")} #${order.orderId}`}
      />
    </div>
  );
}

export function OrderTableRow({
  order,
  now,
  busyId,
  onAccept,
  onDeliver,
  onDecline,
  onCancel,
  t,
}) {
  return (
    <tr className="ga-row" data-order-id={order.orderId}>
      <td style={cellStyle}>
        <OrderServiceSummary order={order} t={t} />
      </td>
      <td style={cellStyle}>
        <OrderClientSummary order={order} t={t} />
      </td>
      <td
        style={{
          ...cellStyle,
          fontSize: "12px",
          fontFamily: "var(--font-mono)",
          fontWeight: 600,
          color: C.text,
          overflowWrap: "anywhere",
        }}
      >
        #{order.orderId}
      </td>
      <td style={{ ...cellStyle, fontSize: "12px", color: C.muted }}>
        {formatDate(order.createdAt)}
      </td>
      <td
        style={{
          ...cellStyle,
          textAlign: "end",
          fontWeight: 700,
          fontVariantNumeric: "tabular-nums",
          whiteSpace: "nowrap",
        }}
      >
        {money(order.amount, order.currency)}
      </td>
      <td style={cellStyle}>
        <OrderStatusSummary order={order} now={now} t={t} />
      </td>
      <td style={cellStyle}>
        <OrderRowActions
          order={order}
          now={now}
          busyId={busyId}
          onAccept={onAccept}
          onDeliver={onDeliver}
          onDecline={onDecline}
          onCancel={onCancel}
          t={t}
        />
      </td>
    </tr>
  );
}

export function OrderMobileCard({
  order,
  now,
  busyId,
  onAccept,
  onDeliver,
  onDecline,
  onCancel,
  t,
}) {
  return (
    <div
      data-order-id={order.orderId}
      style={{
        padding: "14px",
        borderBottom: "1px solid rgb(var(--paper-line))",
      }}
    >
      <h2 className="sr-only">
        {order.serviceTitle || t("provider.common.service", "Service")}
      </h2>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <div style={{ flex: "1 1 180px", minWidth: 0 }}>
          <OrderServiceSummary order={order} t={t} />
          <div style={{ marginTop: "6px" }}>
            <OrderClientSummary order={order} t={t} />
          </div>
        </div>
        <div style={{ flexShrink: 0, textAlign: "end" }}>
          <div
            style={{
              fontSize: "13px",
              fontWeight: 700,
              color: C.text,
              fontVariantNumeric: "tabular-nums",
              whiteSpace: "nowrap",
            }}
          >
            {money(order.amount, order.currency)}
          </div>
          <div
            style={{
              fontSize: "12px",
              color: C.muted,
              marginTop: "2px",
              fontVariantNumeric: "tabular-nums",
              overflowWrap: "anywhere",
            }}
          >
            #{order.orderId}
          </div>
          <div
            style={{
              fontSize: "12px",
              color: C.muted,
              marginTop: "2px",
            }}
          >
            {formatDate(order.createdAt)}
          </div>
        </div>
      </div>
      <div style={{ marginTop: "8px" }}>
        <OrderStatusSummary order={order} now={now} t={t} />
      </div>
      <div style={{ marginTop: "12px" }}>
        <OrderRowActions
          order={order}
          now={now}
          busyId={busyId}
          onAccept={onAccept}
          onDeliver={onDeliver}
          onDecline={onDecline}
          onCancel={onCancel}
          t={t}
        />
      </div>
    </div>
  );
}

function SkeletonBar({ width = "80%", height = 12 }) {
  return (
    <span
      style={{
        display: "block",
        width,
        height: `${height}px`,
        borderRadius: height >= 40 ? "999px" : "6px",
        background: C.soft,
      }}
    />
  );
}

export function OrdersLoadingSkeleton({ t }) {
  return (
    <>
      <div
        className="ga-scroll hidden lg:block"
        style={{ overflowX: "auto" }}
        aria-hidden="true"
      >
        <table
          style={{
            width: "100%",
            minWidth: "840px",
            borderCollapse: "collapse",
            fontSize: "13px",
          }}
        >
          <OrderTableHead t={t} />
          <tbody>
            {Array.from({ length: 5 }).map((_, index) => (
              <tr key={index}>
                <td style={cellStyle}>
                  <SkeletonBar width={index % 2 ? "68%" : "84%"} />
                  <span style={{ display: "block", height: "6px" }} />
                  <SkeletonBar width="44%" height={10} />
                </td>
                <td style={cellStyle}>
                  <SkeletonBar width="70%" />
                  <span style={{ display: "block", height: "6px" }} />
                  <SkeletonBar width="86%" height={10} />
                </td>
                <td style={cellStyle}>
                  <SkeletonBar width="70%" />
                </td>
                <td style={cellStyle}>
                  <SkeletonBar width="80%" />
                </td>
                <td style={{ ...cellStyle, textAlign: "end" }}>
                  <div style={{ display: "inline-block", width: "72px" }}>
                    <SkeletonBar width="100%" />
                  </div>
                </td>
                <td style={cellStyle}>
                  <SkeletonBar width="68px" height={20} />
                  <span style={{ display: "block", height: "6px" }} />
                  <SkeletonBar width="82%" height={10} />
                </td>
                <td style={cellStyle}>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <SkeletonBar width="98px" height={44} />
                    <SkeletonBar width="76px" height={44} />
                    <SkeletonBar width="44px" height={44} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="lg:hidden" aria-hidden="true">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            style={{
              padding: "14px",
              borderBottom: "1px solid rgb(var(--paper-line))",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div style={{ flex: "1 1 60%", minWidth: 0 }}>
                <SkeletonBar width="72%" />
                <span style={{ display: "block", height: "8px" }} />
                <SkeletonBar width="48%" height={10} />
                <span style={{ display: "block", height: "10px" }} />
                <SkeletonBar width="58%" height={10} />
              </div>
              <div style={{ flex: "0 1 28%", minWidth: "64px" }}>
                <SkeletonBar width="100%" />
                <span style={{ display: "block", height: "8px" }} />
                <SkeletonBar width="82%" height={10} />
                <span style={{ display: "block", height: "8px" }} />
                <SkeletonBar width="70%" height={10} />
              </div>
            </div>
            <div
              style={{
                marginTop: "10px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <SkeletonBar width="86px" height={20} />
              <SkeletonBar width="104px" height={10} />
            </div>
            <div
              style={{
                marginTop: "12px",
                display: "flex",
                gap: "8px",
              }}
            >
              <SkeletonBar width="104px" height={44} />
              <SkeletonBar width="80px" height={44} />
              <SkeletonBar width="44px" height={44} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
