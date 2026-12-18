import React, { useCallback, useEffect, useState } from "react";
import { useT } from "../../../i18n";
import { getAffiliateCommissions } from "../../../api/affiliatePortalApi";
import {
  Badge,
  Card,
  C,
  EmptyState,
  ErrorBox,
  Loading,
  PageHeader,
  Pagination,
  TYPE_SCALE,
  formatDate,
  money,
} from "../../updatedDashboard/ui";

const STATUS_TONE = {
  pending: "warn",
  payable: "blue",
  paid: "green",
  clawed_back: "red",
};

const FILTERS = ["all", "pending", "payable", "paid", "clawed_back"];
const FILTER_KEY = {
  all: "affiliate.commissions.filterAll",
  pending: "affiliate.commissions.filterPending",
  payable: "affiliate.commissions.filterPayable",
  paid: "affiliate.commissions.filterPaid",
  clawed_back: "affiliate.commissions.filterClawedBack",
};

const cents = (value) => money((Number(value) || 0) / 100);

export default function AffiliateCommissions() {
  const t = useT();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAffiliateCommissions({
        page,
        limit: 20,
        ...(status !== "all" ? { status } : {}),
      });
      setRows(data?.data || []);
      setMeta(data?.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err?.response?.data?.message || String(err?.message || err));
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    load();
  }, [load]);

  const rate = "1%";

  return (
    <div>
      <PageHeader
        title={t("affiliate.commissions.title")}
        subtitle={t("affiliate.commissions.subtitle", { rate })}
      />

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        {FILTERS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setStatus(value);
              setPage(1);
            }}
            aria-pressed={status === value}
            className="ga-btn"
            style={{
              minHeight: 44,
              background: status === value ? C.text : "transparent",
              color: status === value ? C.white : C.text,
              border: `1px solid ${C.border}`,
            }}
          >
            {t(FILTER_KEY[value])}
          </button>
        ))}
      </div>

      {error && <ErrorBox>{error}</ErrorBox>}

      <Card>
        {loading ? (
          <Loading />
        ) : rows.length === 0 ? (
          <EmptyState
            title={t("affiliate.commissions.title")}
            text={t("affiliate.commissions.empty")}
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: TYPE_SCALE.body }}>
              <thead>
                <tr>
                  {[
                    t("affiliate.commissions.colDate"),
                    t("affiliate.commissions.colService"),
                    t("affiliate.commissions.colOrderAmount"),
                    t("affiliate.commissions.colCommission"),
                    t("affiliate.commissions.colStatus"),
                  ].map((label) => (
                    <th
                      key={label}
                      style={{
                        textAlign: "left",
                        padding: "10px 16px",
                        borderBottom: `1px solid ${C.border}`,
                        fontSize: TYPE_SCALE.meta,
                        color: C.muted,
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted, whiteSpace: "nowrap" }}>
                      {formatDate(row.date)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      {row.serviceTitle || "—"}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                      {cents(row.orderGrossCents)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontVariantNumeric: "tabular-nums", fontWeight: 600, whiteSpace: "nowrap" }}>
                      {cents(row.amountCents)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      <Badge tone={STATUS_TONE[row.status] || "gray"}>
                        {t(`affiliate.status.${row.status}`)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && rows.length > 0 && (
          <Pagination
            page={meta.page}
            pages={meta.totalPages}
            onPrevious={() => setPage((p) => Math.max(1, p - 1))}
            onNext={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
          />
        )}
      </Card>

      <p style={{ margin: "10px 2px 0", fontSize: TYPE_SCALE.meta, color: C.muted, lineHeight: 1.5 }}>
        {t("affiliate.commissions.privacyNote")}
      </p>
    </div>
  );
}
