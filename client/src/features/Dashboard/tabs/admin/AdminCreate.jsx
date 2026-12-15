import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ShieldCheck, UserPlus } from "lucide-react";
import { createAdmin } from "../../../../api/adminApis";
import { getErrorMessage } from "../../../../api/errorMessages";
import { useT } from "../../../../i18n";
import {
  Button,
  Card,
  CardHeader,
  ErrorState,
  Field,
  InlineNotice,
  Input,
  PageHeader,
  buttonClasses,
} from "../../../Dashboard/clientUi";

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
};

export default function AdminCreate() {
  const t = useT();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);

  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const validate = () => {
    if (form.firstName.trim().length < 2)
      return t("admin.createAdmin.validation.firstName");
    if (form.lastName.trim().length < 2)
      return t("admin.createAdmin.validation.lastName");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return t("admin.createAdmin.validation.email");
    if (form.password.length < 8)
      return t("admin.createAdmin.validation.passwordLength");
    if (
      !/[A-Z]/.test(form.password) ||
      !/[a-z]/.test(form.password) ||
      !/[0-9]/.test(form.password) ||
      !/[^a-zA-Z0-9]/.test(form.password)
    )
      return t("admin.createAdmin.validation.passwordStrength");
    return "";
  };

  const submit = async (event) => {
    event?.preventDefault?.();
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
      };
      const response = await createAdmin(payload);
      setCreated(response?.user || { email: payload.email });
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(getErrorMessage(err, t("admin.createAdmin.error")));
    } finally {
      setSaving(false);
    }
  };

  if (created) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <PageHeader
          title={t("admin.createAdmin.title")}
          description={t("admin.createAdmin.subtitle")}
        />
        <InlineNotice tone="success">
          {t("admin.createAdmin.success", undefined, {
            email: created.email || form.email,
          })}
        </InlineNotice>
        <Card className="p-5">
          <p className="text-sm leading-6 text-ink-600">
            {t("admin.createAdmin.successHint")}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/dashboard/users" className={buttonClasses("primary")}>
              {t("admin.createAdmin.backToUsers")}
            </Link>
            <Button
              variant="secondary"
              onClick={() => setCreated(null)}
            >
              {t("admin.createAdmin.createAnother")}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        title={t("admin.createAdmin.title")}
        description={t("admin.createAdmin.subtitle")}
        actions={
          <Button
            variant="secondary"
            icon={ArrowLeft}
            onClick={() => navigate("/dashboard/users")}
          >
            {t("admin.createAdmin.backToUsers")}
          </Button>
        }
      />

      {error && <ErrorState title={t("admin.createAdmin.errorTitle")} message={error} />}

      <Card>
        <CardHeader
          title={t("admin.createAdmin.formTitle")}
          description={t("admin.createAdmin.formHint")}
        />
        <form onSubmit={submit} className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("common.firstName")} required>
              <Input
                value={form.firstName}
                onChange={(event) => update("firstName", event.target.value)}
                autoComplete="given-name"
                required
              />
            </Field>
            <Field label={t("common.lastName")} required>
              <Input
                value={form.lastName}
                onChange={(event) => update("lastName", event.target.value)}
                autoComplete="family-name"
                required
              />
            </Field>
          </div>
          <Field label={t("common.email")} required>
            <Input
              type="email"
              value={form.email}
              onChange={(event) => update("email", event.target.value)}
              autoComplete="email"
              required
            />
          </Field>
          <Field
            label={t("common.phone")}
            hint={t("admin.createAdmin.phoneHint")}
          >
            <Input
              value={form.phone}
              onChange={(event) => update("phone", event.target.value)}
              autoComplete="tel"
            />
          </Field>
          <Field
            label={t("common.password")}
            required
            hint={t("admin.createAdmin.passwordHint")}
          >
            <Input
              type="password"
              value={form.password}
              onChange={(event) => update("password", event.target.value)}
              autoComplete="new-password"
              required
            />
          </Field>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/dashboard/users")}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" icon={UserPlus} loading={saving}>
              {t("admin.createAdmin.submit")}
            </Button>
          </div>
        </form>
      </Card>

      <div className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
        <ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>{t("admin.createAdmin.securityNote")}</p>
      </div>
    </div>
  );
}
