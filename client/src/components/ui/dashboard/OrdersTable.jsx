import React from "react";
import { Search, Filter, Download } from "lucide-react";
import { useT } from "../../../i18n/index.jsx";
import { statusLabel } from "../../../features/Dashboard/clientUi";

const statusStyles = {
  pending: {
    bg: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
  },
  active: { bg: "border-paper-line bg-white text-ink-700", dot: "bg-solid" },
  completed: {
    bg: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dot: "bg-emerald-500",
  },
  disputed: { bg: "border-red-200 bg-red-50 text-red-700", dot: "bg-red-500" },
};

function StatusBadge({ status }) {
  const t = useT();
  const style = statusStyles[status] || statusStyles.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold ${style.bg}`}
    >
      <span className={`w-1 h-1 rounded-full ${style.dot}`} />
      {statusLabel(status, t)}
    </span>
  );
}

export function OrdersTable({
  data = [],
  loading = false,
  emptyMessage,
  onRowClick,
  filterConfig = {},
  showFilters = true,
}) {
  const t = useT();
  const { status = "all", search = "" } = filterConfig;

  const handleSearch = () => {
    // TODO: implement search
  };

  const handleExport = () => {
    const headers = [
      t("client.table.service"),
      t("client.table.client"),
      t("client.table.orderId"),
      t("client.table.date"),
      t("client.table.due"),
      t("client.table.amount"),
      t("client.orders.status"),
    ];
    const rows = data.map((row) => [
      row.service,
      row.client,
      row.orderId,
      row.date,
      row.due,
      row.amount,
      row.status,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  const filterTabs = [
    { value: "all", label: t("client.table.all") },
    { value: "active", label: t("client.status.active") },
    { value: "pending", label: t("client.status.pending") },
    { value: "completed", label: t("client.status.completed") },
    { value: "disputed", label: t("home.disputed") },
  ];

  if (loading) {
    return (
      <div className="animate-pulse rounded-2xl border border-paper-line bg-white p-4">
        <div className="mb-4 h-7 w-32 rounded bg-ink-100" />
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="mb-2 h-11 rounded bg-paper-subtle" />
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-paper-line bg-white">
      {/* Filters */}
      {showFilters && (
        <div className="border-b border-paper-line p-4 ">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-1 rounded-full border border-ink-300 bg-white p-1">
              {filterTabs.map((tab) => (
                <button
                  key={tab.value}
                  className={`rounded-full px-3 py-1.5 text-xs transition-colors ${
                    (status || "all") === tab.value
                      ? "bg-solid font-medium text-white"
                      : "text-ink-500 hover:text-ink-950"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1"></div>

            {/* Search */}
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                aria-hidden="true"
              />
              <input
                type="text"
                placeholder={t("client.table.searchOrders")}
                value={search}
                onChange={handleSearch}
                className="field h-10 w-48 pl-8 pr-3 text-[12.5px]"
              />
            </div>

            {/* Filter Button */}
            <button className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-ink-300 bg-white px-3 text-xs text-ink-600 transition-colors hover:border-brand-600 hover:text-ink-950">
              <Filter className="w-4 h-4" />
              {t("client.table.filter")}
            </button>

            {/* Export Button */}
            <button
              onClick={handleExport}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-ink-300 bg-white px-3 text-xs text-ink-600 transition-colors hover:border-brand-600 hover:text-ink-950"
            >
              <Download className="w-4 h-4" />
              {t("client.table.export")}
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-paper-line ">
              <th className="px-4 py-3 text-left text-xs font-semibold text-ink-500">
                {t("client.table.service")}
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-ink-500">
                {t("client.table.client")}
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-ink-500">
                {t("client.table.orderId")}
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-ink-500">
                {t("client.table.date")}
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-ink-500">
                {t("client.table.due")}
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-ink-500">
                {t("client.table.amount")}
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-ink-500">
                {t("client.orders.status")}
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-ink-500">
                {t("client.table.action")}
              </th>
            </tr>
          </thead>
          <tbody>
            {!data.length ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-12 text-center text-[13px] text-ink-500"
                >
                  {emptyMessage ?? t("client.table.noOrders")}
                </td>
              </tr>
            ) : (
              data.map((row, idx) => (
                <tr
                  key={row.id || idx}
                  onClick={() => onRowClick?.(row)}
                  className={`cursor-pointer border-b border-paper-line/70 transition-colors hover:bg-paper-subtle ${
                    row.isNew ? "bg-amber-50/40" : ""
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="text-[13px] font-medium text-ink-950 ">
                      {row.service}
                      {row.isNew && (
                        <span className="ml-2 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-xs font-semibold text-amber-700">
                          {t("client.table.new")}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-ink-500">{row.sub}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-[13px] font-medium text-ink-950 ">
                      {row.client}
                    </div>
                    <div className="text-xs text-ink-500 tabular-nums">
                      {row.clientId}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink-500">
                    {row.orderId}
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums text-ink-700">
                    {row.date}
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums text-amber-700">
                    {row.due}
                  </td>
                  <td className="px-4 py-3 text-[12.5px] font-medium tabular-nums text-ink-950">
                    {row.amount}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-medium text-ink-900 cursor-pointer hover:underline">
                      {t("client.table.review")}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default OrdersTable;
