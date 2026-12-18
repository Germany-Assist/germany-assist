import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useT } from "../../../i18n";
import {
  createEmployerJobPost,
  getEmployerJobPost,
  updateEmployerJobPost,
} from "../../../api/employerPortalApi";
import {
  Button,
  Card,
  CardHeader,
  ErrorBox,
  Field,
  Input,
  Loading,
  PageHeader,
  Select,
  Textarea,
  useSnack,
  errorText,
} from "../../updatedDashboard/ui";

const EMPLOYMENT_TYPES = ["full_time", "part_time", "contract", "internship", "ausbildung"];
const LEVELS = ["none", "a1", "a2", "b1", "b2", "c1", "c2"];
const STATUSES = ["draft", "active", "paused", "closed"];

const EMPTY = {
  title: "",
  description: "",
  professionCategory: "",
  employmentType: "full_time",
  location: "",
  salaryMin: "",
  salaryMax: "",
  germanLevelRequired: "none",
  englishLevelRequired: "none",
  status: "draft",
};

export default function EmployerJobPostEditor() {
  const t = useT();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { snack, showSnack } = useSnack();

  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!isEdit) return;
    setLoading(true);
    setError("");
    try {
      const post = await getEmployerJobPost(id);
      setForm({
        title: post.title || "",
        description: post.description || "",
        professionCategory: post.professionCategory || "",
        employmentType: post.employmentType || "full_time",
        location: post.location || "",
        salaryMin: post.salaryMin ?? "",
        salaryMax: post.salaryMax ?? "",
        germanLevelRequired: post.germanLevelRequired || "none",
        englishLevelRequired: post.englishLevelRequired || "none",
        status: post.status || "draft",
      });
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [id, isEdit, t]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      ...form,
      salaryMin: form.salaryMin === "" ? null : Number(form.salaryMin),
      salaryMax: form.salaryMax === "" ? null : Number(form.salaryMax),
    };
    try {
      if (isEdit) {
        await updateEmployerJobPost(id, payload);
      } else {
        await createEmployerJobPost(payload);
      }
      showSnack(t("employer.jobPostEditor.save"));
      navigate("/dashboard/job-posts");
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <div>
      {snack}
      <PageHeader
        title={t(isEdit ? "employer.jobPostEditor.editTitle" : "employer.jobPostEditor.createTitle")}
      />
      {error && <ErrorBox>{error}</ErrorBox>}

      <Card>
        <CardHeader title={t("employer.jobPostEditor.createTitle")} />
        <form onSubmit={submit} style={{ padding: 16, display: "grid", gap: 14 }}>
          <Field label={t("employer.jobPostEditor.title")} required>
            <Input value={form.title} onChange={set("title")} required maxLength={200} />
          </Field>
          <Field label={t("employer.jobPostEditor.description")} required>
            <Textarea value={form.description} onChange={set("description")} required rows={6} />
          </Field>
          <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
            <Field label={t("employer.jobPostEditor.professionCategory")}>
              <Input value={form.professionCategory} onChange={set("professionCategory")} maxLength={120} />
            </Field>
            <Field label={t("employer.jobPostEditor.employmentType")}>
              <Select value={form.employmentType} onChange={set("employmentType")}>
                {EMPLOYMENT_TYPES.map((value) => (
                  <option key={value} value={value}>
                    {t(`employer.jobPostEditor.employmentType.${value}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("employer.jobPostEditor.location")}>
              <Input value={form.location} onChange={set("location")} maxLength={120} />
            </Field>
            <Field label={t("employer.jobPostEditor.salaryMin")}>
              <Input type="number" min="0" value={form.salaryMin} onChange={set("salaryMin")} />
            </Field>
            <Field label={t("employer.jobPostEditor.salaryMax")}>
              <Input type="number" min="0" value={form.salaryMax} onChange={set("salaryMax")} />
            </Field>
            <Field label={t("employer.jobPostEditor.germanLevel")}>
              <Select value={form.germanLevelRequired} onChange={set("germanLevelRequired")}>
                {LEVELS.map((value) => (
                  <option key={value} value={value}>
                    {t(`employer.level.${value}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("employer.jobPostEditor.englishLevel")}>
              <Select value={form.englishLevelRequired} onChange={set("englishLevelRequired")}>
                {LEVELS.map((value) => (
                  <option key={value} value={value}>
                    {t(`employer.level.${value}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("employer.jobPostEditor.status")}>
              <Select value={form.status} onChange={set("status")}>
                {STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {t(`employer.status.${value}`)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button type="submit" variant="primary" loading={saving}>
              {saving ? t("employer.jobPostEditor.saving") : t("employer.jobPostEditor.save")}
            </Button>
            <Button type="button" variant="secondary" onClick={() => navigate("/dashboard/job-posts")}>
              {t("employer.jobPostEditor.cancel")}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
