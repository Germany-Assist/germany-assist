import React, { useEffect, useState, useCallback } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  User,
  ShieldCheck,
  Mail,
  Calendar,
  ExternalLink,
  UserPlus,
  Phone,
  Building2,
  GraduationCap,
} from "lucide-react";
import MultiUseTable from "../../../../components/ui/dashboard/MultiUseTable";
import TransactionCell from "../../../../components/ui/dashboard/TransactionCell";
import ActionGroup from "../../../../components/ui/dashboard/ActionGroup";
import FilterContainer from "../../../../components/ui/dashboard/FilterContainer";
import adminApis from "../../../../api/adminApis";
import { getErrorMessage } from "../../../../api/errorMessages";
import { useT } from "../../../../i18n";
import { useProfile } from "../../../../contexts/ProfileContext";
import {
  Badge,
  formatDateTime,
  roleLabel,
  statusLabel,
} from "../../clientUi";
import { Modal } from "../../../updatedDashboard/ui";

const PROVIDER_TYPE_KEYS = {
  freelancer: "admin.users.providerType.freelancer",
  company: "admin.users.providerType.company",
  school: "admin.users.providerType.school",
};

function ProviderTypeIcon({ type }) {
  if (type === "company") return <Building2 size={11} aria-hidden="true" />;
  if (type === "school") return <GraduationCap size={11} aria-hidden="true" />;
  return <User size={11} aria-hidden="true" />;
}

export default function AdminUsers() {
  const t = useT();
  const location = useLocation();
  const { profile } = useProfile();
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [verifyingId, setVerifyingId] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    search: "",
    isVerified: undefined,
  });
  const isChildRoute = /^\/dashboard\/users\/create\/?$/.test(location.pathname);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== undefined && v !== ""),
      );
      const response = await adminApis.getAllUsers(cleanParams);
      if (Array.isArray(response)) {
        setUsers(response);
        setMeta({ page: 1, totalPages: 1, total: response.length });
      } else if (response) {
        setUsers(response.data || []);
        setMeta({
          page: response.page || 1,
          totalPages: response.totalPages || 1,
          total: response.total || 0,
        });
      }
    } catch (err) {
      setNotice({
        tone: "error",
        message:
          err?.response?.data?.message || t("admin.users.loadError"),
      });
    } finally {
      setLoading(false);
    }
  }, [filters, t]);

  useEffect(() => {
    if (!isChildRoute) fetchUsers();
  }, [fetchUsers, isChildRoute]);

  const handleVerify = async (user) => {
    setVerifyingId(user.id);
    setNotice(null);
    try {
      await adminApis.verifyUser(user.id);
      setNotice({
        tone: "success",
        message: t("admin.users.verifiedNotice", undefined, {
          name:
            [user.firstName, user.lastName].filter(Boolean).join(" ") ||
            user.email,
        }),
      });
      setSelectedUser((current) =>
        current && current.id === user.id
          ? { ...current, isVerified: true }
          : current,
      );
      await fetchUsers();
    } catch (err) {
      setNotice({
        tone: "error",
        message: getErrorMessage(err, t("admin.users.verifyError")),
      });
    } finally {
      setVerifyingId(null);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const userColumns = [
    {
      header: t("admin.users.table.identity"),
      render: (user) => (
        <TransactionCell
          id={
            (user.firstName &&
              user.lastName &&
              `${user.firstName} ${user.lastName}`) ||
            user.username ||
            t("admin.users.anonymous")
          }
          subtext={`UID: ${user.id?.substring(0, 8)}...`}
          icon={User}
        />
      ),
    },
    {
      header: t("admin.users.table.providerType"),
      render: (user) => {
        const key = PROVIDER_TYPE_KEYS[user.providerType];
        if (!key) {
          return <span className="text-xs text-ink-400">—</span>;
        }
        return (
          <Badge tone="slate">
            <ProviderTypeIcon type={user.providerType} />
            {t(key)}
          </Badge>
        );
      },
    },
    {
      header: t("admin.users.table.contact"),
      render: (user) => (
        <div className="flex flex-col">
          <div className="flex items-center gap-1 text-sm font-semibold italic">
            <Mail size={12} className="text-zinc-500" />
            {user.email}
          </div>
          <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-tight">
            {user.phoneNumber || t("admin.users.noPhone")}
          </span>
        </div>
      ),
    },
    {
      header: t("admin.common.status"),
      render: (user) => (
        <div className="flex items-center gap-2">
          {user.isVerified ? (
            <div className="flex items-center gap-1.5 text-ink-700 bg-ink-500/10 px-3 py-1 rounded-full border border-blue-500/20">
              <ShieldCheck size={12} />
              <span className="text-[9px] font-semibold uppercase">
                {t("home.verified")}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-zinc-500 bg-zinc-500/10 px-3 py-1 rounded-full border border-zinc-500/20">
              <span className="text-[9px] font-semibold uppercase">
                {t("admin.status.unverified")}
              </span>
            </div>
          )}
        </div>
      ),
    },
    {
      header: t("admin.users.table.joined"),
      render: (user) => (
        <div className="flex items-center gap-2 text-zinc-400">
          <Calendar size={12} />
          <span className="text-[10px] font-bold uppercase">
            {user.createdAt
              ? new Date(user.createdAt).toLocaleDateString()
              : "N/A"}
          </span>
        </div>
      ),
    },
    {
      header: t("admin.common.action"),
      align: "right",
      render: (user) => (
        <ActionGroup
          actions={[
            {
              label: t("admin.users.verify"),
              show: !user.isVerified,
              loading: verifyingId === user.id,
              disabled: verifyingId === user.id,
              onClick: () => handleVerify(user),
              variant: "emerald",
            },
            {
              label: t("admin.common.view"),
              show: true,
              onClick: () => setSelectedUser(user),
              variant: "outline",
              icon: <ExternalLink size={12} />,
            },
          ]}
        />
      ),
    },
  ];

  if (isChildRoute) return <Outlet />;

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-5">
      {/* HEADER */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-4xl font-semibold italic tracking-tight uppercase break-words">
            {t("admin.users.title")}
          </h1>
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
            {t("admin.users.subtitle")}
          </p>
        </div>
        {profile?.role === "super_admin" && (
          <Link
            to="/dashboard/users/create"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-solid px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <UserPlus size={15} aria-hidden="true" />
            {t("route.create-new-admin")}
          </Link>
        )}
      </div>

      {notice && (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${
            notice.tone === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {notice.message}
        </div>
      )}

      {/* SEARCH & FILTERS */}
      <FilterContainer
        searchValue={filters.search}
        onSearchChange={(val) => handleFilterChange("search", val)}
        placeholder={t("admin.users.searchPlaceholder")}
      >
        <div className="flex flex-wrap gap-2 pt-2">
          <FilterToggle
            label={t("admin.users.allUsers")}
            active={filters.isVerified === undefined}
            onClick={() => handleFilterChange("isVerified", undefined)}
          />
          <FilterToggle
            label={t("admin.status.unverified")}
            active={filters.isVerified === false}
            onClick={() => handleFilterChange("isVerified", false)}
          />
          <FilterToggle
            label={t("home.verified")}
            active={filters.isVerified === true}
            onClick={() => handleFilterChange("isVerified", true)}
          />
        </div>
      </FilterContainer>

      {/* TABLE */}
      <div className="relative">
        <MultiUseTable
          columns={userColumns}
          data={users}
          loading={loading}
          pagination={meta}
          onPageChange={(p) =>
            setFilters((prev) => ({ ...prev, page: p }))
          }
        />
      </div>

      <Modal
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={t("admin.users.detailsTitle")}
        subtitle={selectedUser?.email || undefined}
        width={520}
      >
        {selectedUser && (
          <div className="space-y-3 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <UserDetailRow
                icon={User}
                label={t("admin.users.table.identity")}
                value={
                  [selectedUser.firstName, selectedUser.lastName]
                    .filter(Boolean)
                    .join(" ") || selectedUser.username || "—"
                }
              />
              <UserDetailRow
                icon={ShieldCheck}
                label={t("admin.common.status")}
                value={`${statusLabel(
                  selectedUser.isVerified ? "approved" : "pending",
                  t,
                )}${selectedUser.identityVerified ? ` · ${t("admin.users.identityVerified")}` : ""}`}
              />
              <UserDetailRow
                icon={Mail}
                label={t("common.email")}
                value={selectedUser.email || "—"}
              />
              <UserDetailRow
                icon={Phone}
                label={t("common.phone")}
                value={selectedUser.phoneNumber || t("admin.users.noPhone")}
              />
              <UserDetailRow
                icon={Calendar}
                label={t("admin.users.table.joined")}
                value={
                  selectedUser.createdAt
                    ? formatDateTime(selectedUser.createdAt)
                    : "—"
                }
              />
              <UserDetailRow
                icon={User}
                label={t("admin.users.role")}
                value={roleLabel(selectedUser.role, t)}
              />
              {PROVIDER_TYPE_KEYS[selectedUser.providerType] && (
                <UserDetailRow
                  icon={Building2}
                  label={t("admin.users.table.providerType")}
                  value={t(PROVIDER_TYPE_KEYS[selectedUser.providerType])}
                />
              )}
            </div>
            <p className="break-all font-mono text-xs text-ink-500">
              UID: {selectedUser.id}
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              {!selectedUser.isVerified && (
                <button
                  type="button"
                  onClick={() => handleVerify(selectedUser)}
                  disabled={verifyingId === selectedUser.id}
                  className="inline-flex min-h-10 items-center rounded-full border border-emerald-200 bg-emerald-50 px-4 text-xs font-semibold text-emerald-800 disabled:opacity-50"
                >
                  {t("admin.users.verify")}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="inline-flex min-h-10 items-center rounded-full border border-paper-line bg-white px-4 text-xs font-semibold text-ink-600"
              >
                {t("common.close")}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const UserDetailRow = ({ icon: Icon, label, value }) => (
  <div className="rounded-xl border border-paper-line bg-paper-subtle px-3 py-2">
    <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-500">
      {Icon && <Icon size={12} aria-hidden="true" />}
      {label}
    </span>
    <span className="mt-1 block break-words text-sm font-medium text-ink-950">
      {value}
    </span>
  </div>
);

const FilterToggle = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`px-5 py-2.5 rounded-xl text-[9px] font-semibold uppercase border transition-all ${
      active
        ? "bg-zinc-900 text-white border-zinc-900 "
        : "bg-white text-zinc-400 border-zinc-200 hover:border-zinc-400"
    }`}
  >
    {label}
  </button>
);
