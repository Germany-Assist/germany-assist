import React from "react";
import MultiUseTable from "../../ui/dashboard/MultiUseTable";
import { useT } from "../../../i18n/index.jsx";

export default function NotificationsTable({
  notifications,
  loading,
  pagination,
  onPageChange,
  onView,
  selectedIds,
  toggleSelectNotification,
  toggleSelectAll,
}) {
  const t = useT();
  // update the date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();

    const isToday = date.toDateString() === now.toDateString();

    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);

    const isYesterday = date.toDateString() === yesterday.toDateString();

    if (isToday) {
      return t("client.table.today", null, {
        time: date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
    }

    if (isYesterday) {
      return t("client.table.yesterday", null, {
        time: date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
    }

    return date.toLocaleDateString([], {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };
  const columns = [
    {
      header: (
        <input
          type="checkbox"
          checked={
            notifications.length > 0 &&
            selectedIds.length === notifications.length
          }
          onChange={(e) => toggleSelectAll(e.target.checked)}
          aria-label={t("client.table.selectAllNotifications")}
          className="w-4 h-4"
        />
      ),
      key: "select",
      render: (row) => (
        <input
          type="checkbox"
          checked={selectedIds?.includes(row.id)}
          onChange={() => toggleSelectNotification(row.id)}
          aria-label={t("client.table.selectNotification", null, {
            label: row.message || row.id,
          })}
          className="w-4 h-4"
        />
      ),
    },
    {
      header: t("client.table.message"),
      key: "message",
    },
    {
      header: t("client.table.date"),
      key: "createdAt",
      render: (row) => (
        <span className="whitespace-nowrap">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      header: t("client.table.action"),
      key: "action",
      align: "right",
      render: (row) => (
        <div className="">
          <button
            onClick={() => onView(row)}
            disabled={row.isRead}
            className={`
 inline-flex min-h-8 items-center rounded-full border px-3 text-[11.5px] font-medium transition-colors
 ${
   !row.isRead
     ? "border-ink-900 bg-ink-900 text-white hover:bg-ink-700"
     : "cursor-not-allowed border-paper-line bg-paper-subtle text-ink-400"
 }
 `}
          >
            {t("client.table.view")}
          </button>
        </div>
      ),
    },
  ];

  return (
    <MultiUseTable
      columns={columns}
      data={notifications}
      loading={loading}
      pagination={pagination}
      onPageChange={onPageChange}
      rowClassName={(row) => (!row.isRead ? "bg-paper-subtle" : "")}
      emptyMessage={t("client.table.noNotifications")}
    />
  );
}
