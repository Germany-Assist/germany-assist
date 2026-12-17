import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Inbox, Search } from "lucide-react";
import { fetchAdminSupportReports } from "../../../../api/supportApi";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Input,
  LoadingState,
  PageHeader,
  Pagination,
  Select,
  formatDateTime,
  roleLabel,
} from "../../clientUi";

const CATEGORIES = [
  "account",
  "payment",
  "order",
  "technical",
  "abuse",
  "other",
];

const CATEGORY_KEYS = {
  account: "admin.supportReports.category.account",
  payment: "admin.supportReports.category.payment",
  order: "admin.supportReports.category.order",
  technical: "admin.supportReports.category.technical",
  abuse: "admin.supportReports.category.abuse",
  other: "admin.supportReports.category.other",
};

const TABS = [
  {
    key: "all",
    labelKey: "admin.supportReports.tab.all",
    countKey: "all",
  },
  {
    key: "received",
    labelKey: "admin.supportReports.tab.received",
    countKey: "received",
  },
  {
    key: "in_review",
    labelKey: "admin.supportReports.tab.inReview",
    countKey: "in_review",
  },
  {
    key: "resolved",
    labelKey: "admin.supportReports.tab.resolved",
    countKey: "resolved",
  },
];

const STATUS_TONES = {
  received: "amber",
  in_review: "indigo",
  resolved: "green",
};

const STATUS_KEYS = {
  received: "admin.supportReports.status.received",
  in_review: "admin.supportReports.status.in_review",
  resolved: "admin.supportReports.status.resolved",
};

function supportStatusLabel(status, t) {
  const key = STATUS_KEYS[status];
  return key ? t(key) : status || "";
}

function SupportStatusBadge({ status }) {
  const t = useT();
  return (
    <Badge tone={STATUS_TONES[status] || "slate"}>
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />
      {supportStatusLabel(status, t)}
    </Badge>
  );
}

function categoryLabel(category, t) {
  const key = CATEGORY_KEYS[category];
  return key
    ? t(key)
    : t("admin.supportReports.category.other");
}

export default function AdminSupportReports() {
  const t = useT();
  const location = useLocation();
  const isChildRoute = /^\/dashboard\/support-reports\/.+/.test(
    location.pathname,
  );
  const [tab, setTab] = useState("all");
  const [category, setCategory] = useState("");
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
      const response = await fetchAdminSupportReports({
        status: tab === "all" ? undefined : tab,
        category: category || undefined,
        q: searchQuery || undefined,
        page,
        limit: 20,
      });
      if (requestId !== requestRef.current) return;
      setRows(Array.isArray(response?.data) ? response.data : []);
      setMeta((current) => ({
        ...current,
        ...(response?.meta || {}),
        page: response?.meta?.page || page,
      }));
    } catch {
      if (requestId !== requestRef.current) return;
      setError(t("admin.supportReports.loadError"));
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [tab, category, searchQuery, page, t]);

  useEffect(() => {
    if (!isChildRoute) load();
  }, [load, isChildRoute]);

  if (isChildRoute) return <Outlet />;

  const counts = meta?.counts || {};
  const hasFilters =
    tab !== "all" || Boolean(category) || Boolean(searchQuery);

  const clearFilters = () => {
    setTab("all");
    setCategory("");
    setSearchInput("");
    setSearchQuery("");
    setPage(1);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(1);
  };

  const reporterName = (reporter) =>
    reporter?.name ||
    reporter?.email ||
    t("admin.supportReports.reporterFallback");

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <PageHeader
        title={t("admin.supportReports.title")}
        description={t("admin.supportReports.subtitle")}
      />

      <div className="space-y-3">
        <div
          role="group"
          aria-label={t("admin.supportReports.title")}
          className="flex flex-wrap gap-2"
        >
          {TABS.map((item) => {
            const active = tab === item.key;
            const count =
              counts?.[item.countKey] ??
              (item.key === "all" ? meta?.total ?? 0 : 0);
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
                    ? "border-solid bg-solid text-white"
                    : "border-ink-300 bg-white text-ink-700 hover:border-brand-600 hover:text-ink-950"
                }`}
              >
                <span>{t(item.labelKey)}</span>
                <span
                  className={`rounded-full px-1.5 text-xs tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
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
            label={t("admin.supportReports.searchLabel")}
            className="min-w-0 flex-1"
          >
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t("admin.supportReports.searchPlaceholder")}
            />
          </Field>
          <Field
            label={t("admin.supportReports.categoryLabel")}
            className="sm:w-56"
          >
            <Select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
            >
              <option value="">
                {t("admin.supportReports.category.all")}
              </option>
              {CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {categoryLabel(value, t)}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="submit" icon={Search}>
            {t("admin.supportReports.searchSubmit")}
          </Button>
        </form>
      </div>

      {loading ? (
        <LoadingState label={t("admin.supportReports.loading")} rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={Inbox}
            title={
              hasFilters
                ? t("admin.supportReports.emptyFilteredTitle")
                : t("admin.supportReports.emptyTitle")
            }
            description={
              hasFilters
                ? t("admin.supportReports.emptyFilteredBody")
                : t("admin.supportReports.emptyBody")
            }
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={clearFilters}>
                  {t("admin.supportReports.clearFilters")}
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <caption className="sr-only">
                  {t("admin.supportReports.table.caption")}
                </caption>
                <thead>
                  <tr className="border-b border-paper-line text-[12px] text-ink-500">
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.supportReports.column.reference")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.supportReports.column.subject")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.supportReports.column.reporter")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.supportReports.column.provider")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.supportReports.column.created")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("admin.supportReports.column.status")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-paper-line align-top last:border-b-0"
                    >
                      <td className="whitespace-nowrap px-4 py-2">
                        <Link
                          to={`/dashboard/support-reports/${row.id}`}
                          aria-label={t(
                            "admin.supportReports.openReport",
                            null,
                            { reference: row.reference },
                          )}
                          dir="ltr"
                          className="inline-flex min-h-11 items-center font-mono text-[12.5px] font-medium text-brand-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                        >
                          {row.reference}
                        </Link>
                      </td>
                      <td className="max-w-[260px] px-4 py-3">
                        <span className="block break-words font-medium text-ink-950">
                          {row.subject}
                        </span>
                        <span className="mt-0.5 block text-xs text-ink-500">
                          {categoryLabel(row.category, t)}
                        </span>
                      </td>
                      <td className="max-w-[240px] px-4 py-3">
                        <span className="block break-words text-ink-900">
                          {reporterName(row.reporter)}
                        </span>
                        {row.reporter?.email && (
                          <span className="mt-0.5 block break-all text-xs text-ink-500">
                            {row.reporter.email}
                          </span>
                        )}
                        {row.reporter?.role && (
                          <span className="mt-0.5 block text-xs text-ink-500">
                            {roleLabel(row.reporter.role, t)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-ink-700">
                        {row.providerName ||
                          t("admin.supportReports.providerFallback")}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-600">
                        {formatDateTime(row.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <SupportStatusBadge status={row.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-3 md:hidden">
            {rows.map((row) => (
              <Card key={row.id} as="article" className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to={`/dashboard/support-reports/${row.id}`}
                    aria-label={t("admin.supportReports.openReport", null, {
                      reference: row.reference,
                    })}
                    dir="ltr"
                    className="inline-flex min-h-11 items-center font-mono text-[13px] font-medium text-brand-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                  >
                    {row.reference}
                  </Link>
                  <SupportStatusBadge status={row.status} />
                </div>
                <p className="mt-1 break-words text-[14px] font-medium text-ink-950">
                  {row.subject}
                </p>
                <p className="mt-0.5 text-xs text-ink-500">
                  {categoryLabel(row.category, t)}
                </p>
                <dl className="mt-3 grid gap-1.5 text-[13px]">
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="text-ink-500">
                      {t("admin.supportReports.column.reporter")}
                    </dt>
                    <dd className="min-w-0 break-words text-ink-900">
                      {reporterName(row.reporter)}
                      {row.reporter?.email ? ` · ${row.reporter.email}` : ""}
                      {row.reporter?.role
                        ? ` · ${roleLabel(row.reporter.role, t)}`
                        : ""}
                    </dd>
                  </div>
                  {row.providerName && (
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="text-ink-500">
                        {t("admin.supportReports.column.provider")}
                      </dt>
                      <dd className="min-w-0 break-words text-ink-900">
                        {row.providerName}
                      </dd>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="text-ink-500">
                      {t("admin.supportReports.column.created")}
                    </dt>
                    <dd className="text-ink-900">
                      {formatDateTime(row.createdAt)}
                    </dd>
                  </div>
                </dl>
              </Card>
            ))}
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
