import React, { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useT } from "../../../i18n";
import { useAuth } from "../../../contexts/AuthContext";
import { getEmployerProfile, updateEmployerProfile } from "../../../api/employerPortalApi";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorBox,
  Field,
  Input,
  Loading,
  PageHeader,
  Textarea,
  useSnack,
  errorText,
} from "../../updatedDashboard/ui";

export default function EmployerProfile() {
  const t = useT();
  const { user } = useAuth();
  const { snack, showSnack } = useSnack();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isRoot = user?.role === "employer_root";

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const profile = await getEmployerProfile();
      setForm({
        companyName: profile.companyName || "",
        about: profile.about || "",
        website: profile.website || "",
        logoUrl: profile.logoUrl || "",
        city: profile.city || "",
        industry: profile.industry || "",
        isVerified: profile.isVerified,
      });
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await updateEmployerProfile(form);
      showSnack(t("employer.profile.saved"));
      load();
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;
  if (!form) return <ErrorBox>{error}</ErrorBox>;

  return (
    <div>
      {snack}
      <PageHeader
        title={t("employer.profile.title")}
        subtitle={t("employer.profile.subtitle")}
        actions={
          <Badge tone={form.isVerified ? "green" : "warn"}>
            {form.isVerified ? (
              <>
                <ShieldCheck size={12} aria-hidden="true" /> {t("employer.profile.verified")}
              </>
            ) : (
              t("employer.profile.notVerified")
            )}
          </Badge>
        }
      />
      {error && <ErrorBox>{error}</ErrorBox>}

      <Card>
        <CardHeader title={t("employer.profile.title")} />
        <form onSubmit={submit} style={{ padding: 16, display: "grid", gap: 14 }}>
          <Field label={t("employer.profile.companyName")} required>
            <Input value={form.companyName} onChange={set("companyName")} required maxLength={200} disabled={!isRoot} />
          </Field>
          <Field label={t("employer.profile.about")}>
            <Textarea value={form.about} onChange={set("about")} rows={5} disabled={!isRoot} />
          </Field>
          <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
            <Field label={t("employer.profile.website")}>
              <Input type="url" value={form.website} onChange={set("website")} disabled={!isRoot} />
            </Field>
            <Field label={t("employer.profile.logoUrl")}>
              <Input type="url" value={form.logoUrl} onChange={set("logoUrl")} disabled={!isRoot} />
            </Field>
            <Field label={t("employer.profile.city")}>
              <Input value={form.city} onChange={set("city")} maxLength={120} disabled={!isRoot} />
            </Field>
            <Field label={t("employer.profile.industry")}>
              <Input value={form.industry} onChange={set("industry")} maxLength={120} disabled={!isRoot} />
            </Field>
          </div>
          {isRoot && (
            <div>
              <Button type="submit" variant="primary" loading={saving}>
                {saving ? t("employer.profile.saving") : t("employer.profile.save")}
              </Button>
            </div>
          )}
        </form>
      </Card>
    </div>
  );
}
