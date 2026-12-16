import { useT } from "../../../i18n/index.jsx";
import { statusLabel } from "../../../features/Dashboard/clientUi";

const OrderStatusBadge = ({ status }) => {
  const t = useT();
  const styles = {
    active: "border-paper-line bg-white text-ink-700",
    pending_completion: "border-amber-200 bg-amber-50 text-amber-700",
    completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
    cancelled: "border-ink-200 bg-paper-subtle text-ink-500",
    paid: "border-blue-200 bg-blue-50 text-blue-700",
  };

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${styles[status] || styles.cancelled}`}
    >
      <span
        className={`w-1 h-1 rounded-full bg-current ${status === "active" ? "animate-pulse" : ""}`}
      />
      {statusLabel(status, t)}
    </div>
  );
};
export default OrderStatusBadge;
