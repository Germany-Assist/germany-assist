import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Inbox, Search, UserX } from "lucide-react";
import { fetchAdminAccountDeletions } from "../../../../api/adminAccountDeletionApi";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Input,
  LinkButton,
  LoadingState,
  PageHeader,
  Pagination,
  formatDateTime,
  roleLabel,
} from "../../clientUi";

const TABS = [
  { key: "scheduled", labelKey: "admin.accountDeletions.tab.scheduled" },
  { key: "blocked", labelKey: "admin.accountDeletions.tab.blocked" },
  { key: "completed", labelKey: "admin.accountDeletions.tab.completed" },
  { key: "cancelled", labelKey: "admin.accountDeletions.tab.cancelled" },
];

const STATUS_TONES = {
  scheduled: "amber",
  blocked: "red",
  completed: "green",
  cancelled: "slate",
};

const STATUS_KEYS = {
  scheduled: "admin.accountDeletions.status.scheduled",
  blocked: "admin.accountDeletions.status.blocked",
  completed: "admin.accountDeletions.status.completed",
  cancelled: "admin.accountDeletions.status.cancelled",
};

const REASON_KEYS = {
  no_longer_needed: "admin.accountDeletions.reason.noLongerNeeded",
  privacy_concern: "admin.accountDeletions.reason.privacyConcern",
  too_expensive: "admin.accountDeletions.reason.tooExpensive",
  switched_service: "admin.accountDeletions.reason.switchedService",
  other: "admin.accountDeletions.reason.other",
};

function statusLabel(status, t) {
  const key = STATUS_KEYS[status];
  return key ? t(key) : status || "";
}

function reasonLabel(category, t) {
  const key = REASON_KEYS[category];
  return key ? t(key) : t("admin.accountDeletions.reason.other");
}

function formatTimeRemaining(ms, status, t) {
  if (status !== "scheduled") return "—";
  const numeric = Number(ms);
  if (ms === null || ms === undefined || !Number.isFinite(numeric)) return "—";
  if (numeric <= 0) return t("admin.accountDeletions.time.dueNow");
  const totalMinutes = Math.floor(numeric / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) {
    return t("admin.accountDeletions.duration.daysHours", { days, hours });
  }
  if (hours > 0) {
    return t("admin.accountDeletions.duration.hoursMinutes", {
      hours,
      minutes,
    });
  }
  if (minutes > 0) {
    return t("admin.accountDeletions.duration.minutes", { minutes });
  }
  return t("admin.accountDeletions.duration.underMinute");
}

function DeletionStatusBadge({ status }) {
  const t = useT();
  return (
    <Badge tone={STATUS_TONES[status] || "slate"}>
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />
      {statusLabel(status, t)}
    </Badge>
  );
}

export default function AdminAccountDeletions() {
  const t = useT();
  const location = useLocation();
  const isChildRoute = /^\/dashboard\/account-deletions\/.+/.test(
    location.pathname,
  );
  const [tab, setTab] = useState("scheduled");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
    counts: {},
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError("");
    try {
      const response = await fetchAdminAccountDeletions({
        status: tab,
        search: searchQuery || undefined,
        page,
        limit: 20,
      });
      if (requestId !== requestRef.current) return;
      setRows(Array.isArray(response?.data) ? response.data : []);
      setMeta((current) => ({
        ...current,
        ...(response?.meta || {}),
        page: response?.meta?.page || page,
        counts: {
          ...(current.counts || {}),
          ...(response?.meta?.counts || {}),
        },
      }));
    } catch {
      if (requestId !== requestRef.current) return;
      setError(t("admin.accountDeletions.loadError"));
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [tab, searchQuery, page, t]);

  useEffect(() => {
    if (!isChildRoute) load();
  }, [load, isChildRoute]);

  if (isChildRoute) return <Outlet />;

  const counts = meta?.counts || {};
  const hasFilters = tab !== "scheduled" || Boolean(searchQuery);

  const clearFilters = () => {
    setTab("scheduled");
    setSearchInput("");
    setSearchQuery("");
    setPage(1);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(1);
  };

  const displayName = (user) =>
    user?.name || user?.email || t("admin.accountDeletions.userFallback");

  const blockersCount = (row) => {
    if (typeof row.blockersCount === "number") return row.blockersCount;
    return Array.isArray(row.blockers) ? row.blockers.length : 0;
  };

  const detailPath = (row) =>
    `/dashboard/account-deletions/${encodeURIComponent(row.id)}`;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <PageHeader
        title={t("admin.accountDeletions.title")}
        description={t("admin.accountDeletions.subtitle")}
      />

      <div className="space-y-3">
        <div
          role="group"
          aria-label={t("admin.accountDeletions.tabsLabel")}
          className="flex flex-wrap gap-2"
        >
          {TABS.map((item) => {
            const active = tab === item.key;
            const count = counts?.[item.key] ?? 0;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setTab(item.key);
                  setPage(1);
                }}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                  active
                    ? "border-solid bg-solid text-on-solid"
                    : "border-ink-300 bg-white text-ink-700 hover:border-brand-600 hover:text-ink-950"
                }`}
              >
                <span>{t(item.labelKey)}</span>
                <span
                  className={`rounded-full px-1.5 text-xs tabular-nums ${
                    active
                      ? "bg-on-solid/15 text-on-solid"
                      : "bg-paper-subtle text-ink-600"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <form
          role="search"
          onSubmit={submitSearch}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <Field
            label={t("admin.accountDeletions.searchLabel")}
            className="min-w-0 flex-1"
          >
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t("admin.accountDeletions.searchPlaceholder")}
            />
          </Field>
          <Button type="submit" icon={Search}>
            {t("admin.accountDeletions.searchSubmit")}
          </Button>
        </form>
      </div>

      {loading ? (
        <LoadingState label={t("admin.accountDeletions.loading")} rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={hasFilters ? Inbox : UserX}
            title={
              hasFilters
                ? t("admin.accountDeletions.emptyFilteredTitle")
                : t("admin.accountDeletions.emptyTitle")
            }
            description={
              hasFilters
                ? t("admin.accountDeletions.emptyFilteredBody")
                : t("admin.accountDeletions.emptyBody")
            }
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={clearFilters}>
                  {t("admin.accountDeletions.clearFilters")}
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-start text-[13px]">
                <caption className="sr-only">
                  {t("admin.accountDeletions.table.caption")}
                </caption>
                <thead>
                  <tr className="border-b border-paper-line text-[12px] text-ink-500">
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.accountDeletions.column.account")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.accountDeletions.column.requested")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.accountDeletions.column.scheduledFor")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.accountDeletions.column.timeRemaining")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.accountDeletions.column.reason")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.accountDeletions.column.blockers")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.accountDeletions.column.status")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const user = row.user || {};
                    const name = displayName(user);
                    const remaining = formatTimeRemaining(
                      row.timeRemainingMs,
                      row.status,
                      t,
                    );
                    return (
                      <tr
                        key={row.id}
                        className="border-b border-paper-line align-top last:border-b-0"
                      >
                        <td className="max-w-[240px] px-4 py-3">
                          <Link
                            to={detailPath(row)}
                            aria-label={t(
                              "admin.accountDeletions.openRequest",
                              { name },
                            )}
                            className="inline-flex min-h-11 items-center break-words text-start font-medium text-brand-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                          >
                            {name}
                          </Link>
                          {user.name && user.email && (
                            <span className="mt-0.5 block break-all text-xs text-ink-500">
                              {user.email}
                            </span>
                          )}
                          {user.role && (
                            <span className="mt-0.5 block text-xs text-ink-500">
                              {roleLabel(user.role, t)}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-ink-600">
                          {formatDateTime(row.requestedAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-ink-600">
                          {formatDateTime(row.scheduledFor)}
                        </td>
                        <td
                          className={`whitespace-nowrap px-4 py-3 tabular-nums ${
                            row.status === "scheduled" && remaining !== "—"
                              ? "text-ink-900"
                              : "text-ink-400"
                          }`}
                        >
                          {remaining}
                        </td>
                        <td className="px-4 py-3 text-ink-700">
                          {reasonLabel(row.reasonCategory, t)}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-ink-700">
                          {blockersCount(row)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <DeletionStatusBadge status={row.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-3 md:hidden">
            {rows.map((row) => {
              const user = row.user || {};
              const name = displayName(user);
              const remaining = formatTimeRemaining(
                row.timeRemainingMs,
                row.status,
                t,
              );
              return (
                <Card key={row.id} as="article" className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={detailPath(row)}
                        aria-label={t("admin.accountDeletions.openRequest", {
                          name,
                        })}
                        className="inline-flex min-h-11 items-center break-words text-start text-[14px] font-medium text-brand-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        {name}
                      </Link>
                      {user.name && user.email && (
                        <p className="break-all text-xs text-ink-500">
                          {user.email}
                        </p>
                      )}
                      {user.role && (
                        <p className="text-xs text-ink-500">
                          {roleLabel(user.role, t)}
                        </p>
                      )}
                    </div>
                    <DeletionStatusBadge status={row.status} />
                  </div>
                  <dl className="mt-3 grid gap-1.5 text-[13px]">
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-ink-500">
                        {t("admin.accountDeletions.column.requested")}
                      </dt>
                      <dd className="min-w-0 break-words text-ink-900">
                        {formatDateTime(row.requestedAt)}
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-ink-500">
                        {t("admin.accountDeletions.column.scheduledFor")}
                      </dt>
                      <dd className="min-w-0 break-words text-ink-900">
                        {formatDateTime(row.scheduledFor)}
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-ink-500">
                        {t("admin.accountDeletions.column.timeRemaining")}
                      </dt>
                      <dd
                        className={`min-w-0 break-words tabular-nums ${
                          row.status === "scheduled" && remaining !== "—"
                            ? "text-ink-900"
                            : "text-ink-400"
                        }`}
                      >
                        {remaining}
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-ink-500">
                        {t("admin.accountDeletions.column.reason")}
                      </dt>
                      <dd className="min-w-0 break-words text-ink-900">
                        {reasonLabel(row.reasonCategory, t)}
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-ink-500">
                        {t("admin.accountDeletions.column.blockers")}
                      </dt>
                      <dd className="min-w-0 break-words tabular-nums text-ink-900">
                        {blockersCount(row)}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-4">
                    <LinkButton to={detailPath(row)} variant="secondary">
                      {t("admin.accountDeletions.openRequestAction")}
                    </LinkButton>
                  </div>
                </Card>
              );
            })}
          </div>

          <Pagination
            page={meta.page || page}
            totalPages={meta.totalPages || 1}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}
