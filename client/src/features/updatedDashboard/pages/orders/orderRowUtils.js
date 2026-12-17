export const ORDER_TABLE_COLUMNS = [
  { key: "service", labelKey: "provider.table.service", fallback: "Service" },
  { key: "client", labelKey: "provider.table.client", fallback: "Client" },
  { key: "order", labelKey: "provider.table.order", fallback: "Order" },
  { key: "placed", labelKey: "provider.table.placed", fallback: "Placed" },
  {
    key: "amount",
    labelKey: "provider.table.amount",
    fallback: "Amount",
    align: "end",
  },
  { key: "status", labelKey: "provider.table.status", fallback: "Status" },
  { key: "action", labelKey: "provider.table.action", fallback: "Action" },
];

export function acceptanceCountdown(deadline, t, now) {
  if (!deadline) return "";
  const time = new Date(deadline).getTime();
  if (Number.isNaN(time)) return "";
  const ms = time - now;
  if (ms <= 0) {
    return t(
      "provider.orders.acceptExpiredCopy",
      "The acceptance window has passed — this order can no longer be accepted or declined.",
    );
  }
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = Math.max(1, totalMinutes % 60);
  if (days > 0) {
    return days === 1
      ? t(
          "provider.orders.acceptWithinDay",
          "Accept within {days} day {hours} h",
          { days, hours },
        )
      : t(
          "provider.orders.acceptWithinDays",
          "Accept within {days} days {hours} h",
          { days, hours },
        );
  }
  if (hours > 0) {
    return t("provider.orders.acceptWithinHours", "Accept within {hours} h", {
      hours,
    });
  }
  return t(
    "provider.orders.acceptWithinMinutes",
    "Accept within {minutes} min",
    { minutes },
  );
}

export function isAcceptanceExpired(order, now = Date.now()) {
  if (!order || order.status !== "pending_acceptance") return false;
  const deadline = order.acceptanceDeadline;
  if (!deadline) return false;
  const time = new Date(deadline).getTime();
  return Number.isFinite(time) && time <= now;
}

export function orderChatHref(order) {
  if (order?.orderId) {
    return `/dashboard/messages?order=${encodeURIComponent(order.orderId)}`;
  }
  if (order?.client?.email) {
    return `/dashboard/messages?with=${encodeURIComponent(order.client.email)}`;
  }
  return "/dashboard/messages";
}
