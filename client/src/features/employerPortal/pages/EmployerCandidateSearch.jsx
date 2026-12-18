import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Search, MapPin, ShieldCheck } from "lucide-react";
import { useT } from "../../../i18n";
import { searchEmployerCandidates } from "../../../api/employerPortalApi";
import {
  Badge,
  Button,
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
} from "../../updatedDashboard/ui";

const BACKGROUNDS = ["student", "job_seeker", "skilled_worker", "ausbildung", "other"];
const READINESS = ["exploring", "preparing", "ready_to_apply", "already_moving"];
const OBJECTIVES = ["study", "work", "ausbildung", "relocation"];
const LEVELS = ["none", "a1", "a2", "b1", "b2", "c1", "c2", "native"];

const READINESS_TONE = {
  exploring: "gray",
  preparing: "warn",
  ready_to_apply: "green",
  already_moving: "blue",
};

export default function EmployerCandidateSearch() {
  const t = useT();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    background: "",
    germanLevel: "",
    englishLevel: "",
    city: "",
    readiness: "",
    nationality: "",
    objective: "",
  });
  const [page, setPage] = useState(1);
  const debounceRef = useRef(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");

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
      setData(await searchEmployerCandidates(params));
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, filters, t]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (key) => (e) => {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: e.target.value }));
  };

  const clearFilters = () => {
    setSearch("");
    setFilters({ background: "", germanLevel: "", englishLevel: "", city: "", readiness: "", nationality: "", objective: "" });
    setPage(1);
  };

  const hasFilters = debouncedSearch || Object.values(filters).some(Boolean);
  const candidates = data?.data || [];

  return (
    <div>
      <PageHeader
        title={t("employer.candidates.title")}
        subtitle={t("employer.candidates.subtitle")}
      />

      <Card style={{ marginBottom: 16 }}>
        <div style={{ padding: 16, display: "grid", gap: 12 }}>
          <Field label={t("employer.candidates.searchPlaceholder")}>
            <div style={{ position: "relative" }}>
              <Search size={15} style={{ position: "absolute", top: 11, insetInlineStart: 10, color: C.muted }} aria-hidden="true" />
              <Input
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder={t("employer.candidates.searchPlaceholder")}
                style={{ paddingInlineStart: 32 }}
                aria-label={t("employer.candidates.searchPlaceholder")}
              />
            </div>
          </Field>
          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
            <Field label={t("employer.candidates.filterBackground")}>
              <Select value={filters.background} onChange={setFilter("background")}>
                <option value="">{t("employer.candidates.all")}</option>
                {BACKGROUNDS.map((v) => (
                  <option key={v} value={v}>{t(`employer.background.${v}`)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("employer.candidates.filterGermanLevel")}>
              <Select value={filters.germanLevel} onChange={setFilter("germanLevel")}>
                <option value="">{t("employer.candidates.all")}</option>
                {LEVELS.map((v) => (
                  <option key={v} value={v}>{t(`employer.level.${v}`)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("employer.candidates.filterEnglishLevel")}>
              <Select value={filters.englishLevel} onChange={setFilter("englishLevel")}>
                <option value="">{t("employer.candidates.all")}</option>
                {LEVELS.map((v) => (
                  <option key={v} value={v}>{t(`employer.level.${v}`)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("employer.candidates.filterReadiness")}>
              <Select value={filters.readiness} onChange={setFilter("readiness")}>
                <option value="">{t("employer.candidates.all")}</option>
                {READINESS.map((v) => (
                  <option key={v} value={v}>{t(`employer.readiness.${v}`)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("employer.candidates.filterObjective")}>
              <Select value={filters.objective} onChange={setFilter("objective")}>
                <option value="">{t("employer.candidates.all")}</option>
                {OBJECTIVES.map((v) => (
                  <option key={v} value={v}>{t(`employer.objective.${v}`)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("employer.candidates.filterCity")}>
              <Input value={filters.city} onChange={setFilter("city")} placeholder={t("employer.candidates.filterCity")} />
            </Field>
          </div>
        </div>
      </Card>

      {error && <ErrorBox>{error}</ErrorBox>}

      {loading && !data ? (
        <Loading />
      ) : candidates.length === 0 ? (
        <Card>
          <EmptyState
            title={t("employer.candidates.emptyTitle")}
            text={t("employer.candidates.emptyBody")}
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={clearFilters}>
                  {t("employer.candidates.clearFilters")}
                </Button>
              ) : null
            }
          />
        </Card>
      ) : (
        <>
          <p role="status" style={{ fontSize: TYPE_SCALE.meta, color: C.muted, margin: "0 0 12px" }}>
            {t("employer.candidates.resultsCount", { count: data.meta.total })}
          </p>
          <div
            style={{
              display: "grid",
              gap: 12,
              gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
              opacity: loading ? 0.6 : 1,
            }}
          >
            {candidates.map((candidate) => (
              <Card key={candidate.id} style={{ display: "flex", flexDirection: "column", gap: 10, padding: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {candidate.photo ? (
                    <img
                      src={candidate.photo}
                      alt={candidate.name || ""}
                      style={{ width: 44, height: 44, borderRadius: "999px", objectFit: "cover" }}
                      loading="lazy"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: "999px",
                        background: C.soft,
                        color: C.text,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                      }}
                    >
                      {(candidate.firstName?.[0] || "")+(candidate.lastName?.[0] || "")}
                    </div>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: C.text, display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{candidate.name}</span>
                      {candidate.identityVerified && (
                        <ShieldCheck size={14} color={C.green} aria-label={t("employer.candidates.verified")} />
                      )}
                    </div>
                    <div style={{ fontSize: TYPE_SCALE.meta, color: C.muted, display: "flex", alignItems: "center", gap: 4 }}>
                      <MapPin size={12} aria-hidden="true" />
                      {candidate.headline || candidate.city || "—"}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {candidate.germanLevel && (
                    <Badge tone="gray">{t("employer.candidateProfile.german")} {t(`employer.level.${candidate.germanLevel}`)}</Badge>
                  )}
                  {candidate.englishLevel && (
                    <Badge tone="gray">{t("employer.candidateProfile.english")} {t(`employer.level.${candidate.englishLevel}`)}</Badge>
                  )}
                  {candidate.readiness && (
                    <Badge tone={READINESS_TONE[candidate.readiness] || "gray"}>
                      {t(`employer.readiness.${candidate.readiness}`)}
                    </Badge>
                  )}
                </div>
                <div style={{ marginTop: "auto" }}>
                  <Button to={`/dashboard/candidates/${candidate.id}`} variant="secondary">
                    {t("employer.candidates.viewProfile")}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
          {data.meta.totalPages > 1 && (
            <div style={{ marginTop: 16 }}>
              <Pagination
                page={data.meta.page}
                pages={data.meta.totalPages}
                onPrevious={() => setPage((p) => Math.max(1, p - 1))}
                onNext={() => setPage((p) => Math.min(data.meta.totalPages, p + 1))}
                loading={loading}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
