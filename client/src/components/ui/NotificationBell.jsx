import React from "react";
import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../../contexts/NotificationContext";
import { useT } from "../../i18n";

const NotificationBell = ({ className = "" }) => {
  const t = useT();
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();

  const notificationsPath = "/dashboard/notifications";

  const label =
    unreadCount > 0
      ? t("public.notifications.unread", "Notifications, {count} unread", {
          count: unreadCount,
        })
      : t("public.notifications.label", "Notifications");

  return (
    <button
      type="button"
      onClick={() => navigate(notificationsPath)}
      aria-label={label}
      className={`relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-ink-300 bg-white text-ink-600 transition-colors hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${className}`}
    >
      <Bell
        size={22}
        aria-hidden="true"
        className={unreadCount > 0 ? "text-ink-900 " : undefined}
      />
      {unreadCount > 0 && (
        <span
          aria-hidden="true"
          className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-semibold text-white ring-2 ring-paper "
        >
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </button>
  );
};

export default NotificationBell;
