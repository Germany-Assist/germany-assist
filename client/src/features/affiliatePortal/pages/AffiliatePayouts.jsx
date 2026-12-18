import React, { useCallback, useEffect, useState } from "react";
import { useT } from "../../../i18n";
import {
  getAffiliatePayouts,
  updateAffiliatePayoutMethod,
} from "../../../api/affiliatePortalApi";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  C,
  EmptyState,
  ErrorBox,
  Field,
  Input,
  Loading,
  PageHeader,
  TYPE_SCALE,
  formatDate,
  money,
  useSnack,
} from "../../updatedDashboard/ui";

const STATUS_TONE = {
  pending: "warn",
  processing: "blue",
  paid: "green",
  failed: "red",
  skipped: "gray",
};

const cents = (value) => money((Number(value) || 0) / 100);

export default function AffiliatePayouts() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ bank: "", iban: "", holder: "" });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getAffiliatePayouts();
      setData(result);
      setForm((prev) => ({
        bank: result?.payoutMethod?.bank || prev.bank,
        holder: result?.payoutMethod?.holder || prev.holder,
        // The API returns a masked IBAN; never prefill it into the input.
        iban: "",
      }));
    } catch (err) {
      setError(err?.response?.data?.message || String(err?.message || err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      await updateAffiliatePayoutMethod(form);
      showSnack(t("affiliate.payouts.saved"));
      await load();
    } catch (err) {
      setFormError(err?.response?.data?.message || String(err?.message || err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!data) return null;

  const minimum = cents(data.payoutMinimumCents);
  const progressPct = Math.min(
    100,
    Math.round(
      ((Number(data.pendingBalanceCents) || 0) /
        Math.max(1, Number(data.payoutMinimumCents) || 1)) *
        100,
    ),
  );

  return (
    <div>
      <PageHeader
        title={t("affiliate.payouts.title")}
        subtitle={t("affiliate.payouts.subtitle")}
      />
      {snack}

      {/* Threshold progress + honest rollover copy (D5). */}
      <Card style={{ marginBottom: 16 }}>
        <CardHeader title={t("affiliate.payouts.thresholdTitle")} />
        <div style={{ padding: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 8,
              flexWrap: "wrap",
              fontSize: TYPE_SCALE.meta,
              fontWeight: 600,
              color: C.text,
              marginBottom: 6,
            }}
          >
            <span>
              {t("affiliate.payouts.progressLabel", {
                amount: cents(data.pendingBalanceCents),
                minimum,
              })}
            </span>
            <span style={{ color: C.muted }}>{progressPct}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t("affiliate.payouts.thresholdTitle")}
            style={{ height: 8, borderRadius: 99, background: C.soft, overflow: "hidden" }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: "100%",
                background: C.green,
                borderRadius: 99,
                transition: "width 0.3s ease",
              }}
            />
          </div>
          <p style={{ margin: "8px 0 0", fontSize: TYPE_SCALE.meta, color: C.muted, lineHeight: 1.5 }}>
            {t("affiliate.payouts.thresholdBody", { minimum })}
          </p>
        </div>
      </Card>

      {/* Payout method form (D4/D5) — same shape as provider Settings. */}
      <Card style={{ marginBottom: 16 }}>
        <CardHeader
          title={t("affiliate.payouts.methodTitle")}
          subtitle={t("affiliate.payouts.methodHint")}
        />
        <form onSubmit={save} style={{ padding: 16, display: "grid", gap: 12 }}>
          {formError && <ErrorBox>{formError}</ErrorBox>}
          <Field label={t("affiliate.payouts.bank")}>
            <Input
              value={form.bank}
              onChange={(e) => setForm({ ...form, bank: e.target.value })}
              autoComplete="organization"
            />
          </Field>
          <Field label={t("affiliate.payouts.iban")} required hint={t("affiliate.payouts.sepaNote")}>
            <Input
              value={form.iban}
              onChange={(e) => setForm({ ...form, iban: e.target.value })}
              placeholder={data.payoutMethod?.iban || "DE00 0000 0000 0000 0000 00"}
              autoComplete="off"
              spellCheck={false}
              required
            />
          </Field>
          <Field label={t("affiliate.payouts.holder")} required>
            <Input
              value={form.holder}
              onChange={(e) => setForm({ ...form, holder: e.target.value })}
              autoComplete="name"
              required
            />
          </Field>
          <div>
            <Button type="submit" loading={saving} disabled={saving}>
              {saving ? t("affiliate.payouts.saving") : t("affiliate.payouts.save")}
            </Button>
          </div>
        </form>
      </Card>

      {/* Payout history — read-only (D4). */}
      <Card>
        <CardHeader title={t("affiliate.payouts.historyTitle")} />
        {data.batches.length === 0 ? (
          <EmptyState
            title={t("affiliate.payouts.historyTitle")}
            text={t("affiliate.payouts.emptyHistory", { minimum })}
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: TYPE_SCALE.body }}>
              <thead>
                <tr>
                  {[
                    t("affiliate.payouts.colPeriod"),
                    t("affiliate.payouts.colAmount"),
                    t("affiliate.payouts.colStatus"),
                    t("affiliate.payouts.colReference"),
                    t("affiliate.payouts.colDate"),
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
                {data.batches.map((row) => (
                  <tr key={row.id}>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontFamily: "var(--font-mono)", fontSize: 12, whiteSpace: "nowrap" }}>
                      {row.periodMonth}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontVariantNumeric: "tabular-nums", fontWeight: 600, whiteSpace: "nowrap" }}>
                      {cents(row.amountCents)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      <Badge tone={STATUS_TONE[row.status] || "gray"}>
                        {t(`affiliate.status.${row.status}`)}
                      </Badge>
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontFamily: "var(--font-mono)", fontSize: 12, color: C.muted }}>
                      {row.reference || "—"}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted, whiteSpace: "nowrap" }}>
                      {formatDate(row.paidAt || row.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
