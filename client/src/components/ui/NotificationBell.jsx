import React from "react";
import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../../contexts/NotificationContext";
import { useProfile } from "../../contexts/ProfileContext";
import { useT } from "../../i18n";

const isProvider = (role) =>
  role === "service_provider_root" || role === "service_provider_rep";

const NotificationBell = ({ className = "" }) => {
  const t = useT();
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();
  const { profile } = useProfile();

  const notificationsPath = isProvider(profile?.role)
    ? "/updated-dashboard/notifications"
    : "/dashboard/notifications";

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
      className={`relative inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white ${className}`}
    >
      <Bell
        size={22}
        aria-hidden="true"
        className={
          unreadCount > 0 ? "text-sky-700 dark:text-sky-400" : undefined
        }
      />
      {unreadCount > 0 && (
        <span
          aria-hidden="true"
          className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-950"
        >
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </button>
  );
};

export default NotificationBell;
