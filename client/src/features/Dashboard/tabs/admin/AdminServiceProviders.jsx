import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  Building2,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Star,
} from "lucide-react";
import adminApis from "../../../../api/adminApis";
import { getErrorMessage } from "../../../../api/errorMessages";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InlineNotice,
  Input,
  LoadingState,
  PageHeader,
  buttonClasses,
} from "../../../Dashboard/clientUi";
import { Modal } from "../../../updatedDashboard/ui";

const FILTERS = ["all", "verified", "unverified"];

export default function AdminServiceProvider() {
  const t = useT();
  const location = useLocation();
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const isChildRoute =
    /^\/dashboard\/(?:providers|service-providers)\/(?:create|new|verification|type-requests)\/?$/.test(
      location.pathname,
    );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await adminApis.getAllServiceProviders();
      setProviders(Array.isArray(response) ? response : response?.data || []);
    } catch (err) {
      setError(getErrorMessage(err, t("admin.common.couldNotLoad")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (!isChildRoute) load();
  }, [load, isChildRoute]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return providers.filter((provider) => {
      if (filter === "verified" && !provider.isVerified) return false;
      if (filter === "unverified" && provider.isVerified) return false;
      if (!needle) return true;
      return [
        provider.name,
        provider.type,
        provider.city,
        provider.country,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [providers, search, filter]);

  const removeProvider = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setNotice(null);
    try {
      await adminApis.deleteServiceProvider(deleteTarget.id);
      setNotice({
        tone: "success",
        message: t("admin.providers.deleted", undefined, {
          name: deleteTarget.name,
        }),
      });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, t("admin.providers.deleteError")));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (isChildRoute) return <Outlet />;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("route.service-providers")}
        description={t("admin.providers.subtitle")}
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              {t("admin.common.refresh")}
            </Button>
            <Link
              to="/dashboard/service-providers/new"
              className={buttonClasses("primary")}
            >
              <Plus size={16} aria-hidden="true" />
              {t("admin.providers.new")}
            </Link>
          </>
        }
      />

      {notice && <InlineNotice tone={notice.tone}>{notice.message}</InlineNotice>}
      {error && <ErrorState message={error} onRetry={load} />}

      <Card className="space-y-4 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full max-w-md">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("admin.providers.searchPlaceholder")}
              aria-label={t("admin.providers.searchPlaceholder")}
              className="pl-10"
            />
          </div>
          <div role="group" aria-label={t("admin.providers.filterLabel")} className="flex flex-wrap gap-2">
            {FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={`min-h-10 rounded-full border px-4 text-xs font-semibold transition ${
                  filter === value
                    ? "border-solid bg-solid text-white"
                    : "border-ink-300 bg-white text-ink-600 hover:border-brand-600 hover:text-ink-950"
                }`}
              >
                {t(`admin.providers.filter.${value}`)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingState label={t("common.loading")} rows={3} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={t("admin.providers.emptyTitle")}
            description={t("admin.providers.emptyDescription")}
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-paper-line">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-paper-line bg-paper-subtle text-xs font-semibold text-ink-500">
                  <th className="px-4 py-3">{t("admin.providers.table.provider")}</th>
                  <th className="px-4 py-3">{t("admin.providers.table.type")}</th>
                  <th className="px-4 py-3">{t("admin.providers.table.location")}</th>
                  <th className="px-4 py-3">{t("admin.providers.table.rating")}</th>
                  <th className="px-4 py-3">{t("admin.common.status")}</th>
                  <th className="px-4 py-3 text-right">{t("admin.common.action")}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((provider) => (
                  <tr
                    key={provider.id}
                    className="border-b border-paper-line/70 last:border-0"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-ink-950">
                        {provider.name}
                      </div>
                      <div className="max-w-[320px] truncate text-xs text-ink-500">
                        {provider.about || "—"}
                      </div>
                      <div className="font-mono text-xs text-ink-500">
                        #{provider.id}
                      </div>
                    </td>
                    <td className="px-4 py-3 capitalize text-ink-600">
                      {provider.type || "—"}
                    </td>
                    <td className="px-4 py-3 text-ink-600">
                      {[provider.city, provider.country]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 tabular-nums text-ink-700">
                        <Star size={12} className="text-amber-500" aria-hidden="true" />
                        {Number(provider.rating || 0).toFixed(1)}
                        <span className="text-xs text-ink-400">
                          ({provider.totalReviews || 0})
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={provider.isVerified ? "green" : "amber"}>
                        {provider.isVerified
                          ? t("home.verified")
                          : t("admin.status.unverified")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link
                          to={`/service-provider/${provider.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-ink-300 bg-white px-3 text-xs font-medium text-ink-700 hover:border-brand-600 hover:text-ink-950"
                        >
                          <ExternalLink size={12} aria-hidden="true" />
                          {t("admin.common.view")}
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(provider)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-rose-600 bg-rose-50 px-3 text-xs font-medium text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          {t("admin.common.delete")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && visible.length > 0 && (
          <p className="text-xs text-ink-500">
            {t("admin.providers.count", undefined, {
              shown: visible.length,
              total: providers.length,
            })}
          </p>
        )}
      </Card>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title={t("admin.providers.deleteTitle")}
        subtitle={deleteTarget?.name}
        width={440}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            <ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>
              {t("admin.providers.deleteWarning", undefined, {
                name: deleteTarget?.name || "",
              })}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              {t("common.cancel")}
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              onClick={removeProvider}
            >
              {t("admin.providers.confirmDelete")}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
