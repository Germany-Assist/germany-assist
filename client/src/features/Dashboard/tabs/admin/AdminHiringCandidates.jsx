import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { MapPin, Search, ShieldCheck } from "lucide-react";
import { useT } from "../../../../i18n";
import { searchAdminHiringCandidates } from "../../../../api/adminHiringApi";
import {
  Avatar,
  Badge,
  Card,
  C,
  EmptyState,
  ErrorBox,
  Field,
  Input,
  Loading,
  PageHeader,
  Pagination,
  Select,
  TYPE_SCALE,
  errorText,
} from "../../../updatedDashboard/ui";

const BACKGROUNDS = ["student", "job_seeker", "skilled_worker", "ausbildung", "other"];
const READINESS = ["exploring", "preparing", "ready_to_apply", "already_moving"];
const LEVELS = ["none", "a1", "a2", "b1", "b2", "c1", "c2"];

const READINESS_TONE = {
  exploring: "gray",
  preparing: "warn",
  ready_to_apply: "green",
  already_moving: "blue",
};

/**
 * Admin candidate search (ADR 0017 §3.2.4, D4). The same opted-in pool and
 * filters employers see, plus the admin-only "contacted by N employers"
 * filter. Every search and profile open is audit-logged server-side; contact
 * details are never shown on this surface.
 */
export default function AdminHiringCandidates() {
  const t = useT();
  const location = useLocation();
  // Child route (/dashboard/hiring/candidates/:id) renders the 360° detail
  // through the Outlet — same pattern as the other admin list/detail pairs.
  const isChildRoute = /^\/dashboard\/hiring\/candidates\/.+/.test(location.pathname);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filters, setFilters] = useState({
    background: "",
    germanLevel: "",
    englishLevel: "",
    city: "",
    readiness: "",
    minIntroductions: "",
  });
  const [page, setPage] = useState(1);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(debounceRef.current);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 12 };
      if (debouncedSearch) params.search = debouncedSearch;
      for (const [key, value] of Object.entries(filters)) {
        if (value) params[key] = value;
      }
      setData(await searchAdminHiringCandidates(params));
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, filters, t]);

  useEffect(() => {
    if (!isChildRoute) load();
  }, [load, isChildRoute]);

  if (isChildRoute) return <Outlet />;

  const setFilter = (key) => (e) => {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: e.target.value }));
  };

  const clearFilters = () => {
    setSearch("");
    setFilters({ background: "", germanLevel: "", englishLevel: "", city: "", readiness: "", minIntroductions: "" });
    setPage(1);
  };

  const hasFilters = debouncedSearch || Object.values(filters).some(Boolean);
  const candidates = data?.data || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  return (
    <div>
      <PageHeader
        title={t("admin.hiring.candidates.title")}
        subtitle={t("admin.hiring.candidates.subtitle")}
      />
      {error && <ErrorBox>{error}</ErrorBox>}

      <Card style={{ marginBottom: 16 }}>
        <div style={{ padding: 16, display: "grid", gap: 12 }}>
          <Field label={t("admin.hiring.candidates.searchLabel")}>
            <div style={{ position: "relative" }}>
              <Search
                size={15}
                style={{ position: "absolute", top: 11, insetInlineStart: 10, color: C.muted }}
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder={t("employer.candidates.searchPlaceholder")}
                style={{ paddingInlineStart: 32 }}
              />
            </div>
          </Field>
          <div
            style={{
              display: "grid",
              gap: 12,
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            }}
          >
            <Field label={t("employer.candidates.filterBackground")}>
              <Select value={filters.background} onChange={setFilter("background")}>
                <option value="">{t("employer.candidates.all")}</option>
                {BACKGROUNDS.map((value) => (
                  <option key={value} value={value}>
                    {t(`employer.background.${value}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("employer.candidates.filterReadiness")}>
              <Select value={filters.readiness} onChange={setFilter("readiness")}>
                <option value="">{t("employer.candidates.all")}</option>
                {READINESS.map((value) => (
                  <option key={value} value={value}>
                    {t(`employer.readiness.${value}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("employer.candidates.filterGermanLevel")}>
              <Select value={filters.germanLevel} onChange={setFilter("germanLevel")}>
                <option value="">{t("employer.candidates.all")}</option>
                {LEVELS.map((value) => (
                  <option key={value} value={value}>
                    {t(`employer.level.${value}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("employer.candidates.filterCity")}>
              <Input
                value={filters.city}
                onChange={setFilter("city")}
                placeholder={t("employer.candidates.all")}
              />
            </Field>
            <Field label={t("admin.hiring.candidates.minIntroductions")}>
              <Select value={filters.minIntroductions} onChange={setFilter("minIntroductions")}>
                <option value="">{t("employer.candidates.all")}</option>
                {[1, 2, 3, 5].map((value) => (
                  <option key={value} value={String(value)}>
                    {t("admin.hiring.candidates.minIntroductionsOption", { count: value })}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: TYPE_SCALE.meta, color: C.muted }} aria-live="polite">
              {t("employer.candidates.resultsCount", { count: meta.total })}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                style={{
                  background: "none",
                  border: "none",
                  color: C.blue,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontSize: TYPE_SCALE.meta,
                  padding: 0,
                  minHeight: 36,
                }}
              >
                {t("employer.candidates.clearFilters")}
              </button>
            )}
          </div>
        </div>
      </Card>

      {loading && !data ? (
        <Loading />
      ) : candidates.length === 0 ? (
        <Card>
          <EmptyState
            title={t("employer.candidates.emptyTitle")}
            text={t("employer.candidates.emptyBody")}
          />
        </Card>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
              gap: 12,
              marginBottom: 16,
            }}
          >
            {candidates.map((candidate) => (
              <Card key={candidate.id} style={{ padding: 16, display: "grid", gap: 10 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <Avatar src={candidate.photo} name={candidate.name || ""} size={44} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: TYPE_SCALE.body }}>
                      {candidate.name || "—"}
                    </div>
                    <div
                      style={{
                        fontSize: TYPE_SCALE.meta,
                        color: C.muted,
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <MapPin size={12} aria-hidden="true" />
                      {candidate.headline || candidate.city || "—"}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {candidate.readiness && (
                    <Badge tone={READINESS_TONE[candidate.readiness] || "gray"}>
                      {t(`employer.readiness.${candidate.readiness}`)}
                    </Badge>
                  )}
                  {candidate.germanLevel && candidate.germanLevel !== "none" && (
                    <Badge tone="gray">
                      {t("admin.hiring.candidates.germanShort")} {t(`employer.level.${candidate.germanLevel}`)}
                    </Badge>
                  )}
                  {candidate.englishLevel && candidate.englishLevel !== "none" && (
                    <Badge tone="gray">
                      {t("admin.hiring.candidates.englishShort")} {t(`employer.level.${candidate.englishLevel}`)}
                    </Badge>
                  )}
                  {candidate.identityVerified && (
                    <Badge tone="green">
                      <ShieldCheck size={11} aria-hidden="true" /> {t("employer.candidates.verified")}
                    </Badge>
                  )}
                </div>
                <Link
                  to={`/dashboard/hiring/candidates/${candidate.id}`}
                  style={{
                    fontSize: TYPE_SCALE.meta,
                    color: C.blue,
                    fontWeight: 600,
                    display: "inline-flex",
                    alignItems: "center",
                    minHeight: 36,
                  }}
                >
                  {t("admin.hiring.candidates.view360")}
                </Link>
              </Card>
            ))}
          </div>
          <Card>
            <Pagination
              page={meta.page}
              pages={meta.totalPages}
              loading={loading}
              onPrevious={() => setPage((p) => Math.max(1, p - 1))}
              onNext={() => setPage((p) => p + 1)}
            />
          </Card>
        </>
      )}

      <p style={{ fontSize: TYPE_SCALE.meta, color: C.muted, marginTop: 12 }}>
        {t("admin.hiring.candidates.auditNote")}
      </p>
    </div>
  );
}
