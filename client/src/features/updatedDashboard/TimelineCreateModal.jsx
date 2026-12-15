import React, { useMemo, useState } from "react";
import { createNewTimeline } from "../../api/serviceProviderApis";
import { useT } from "../../i18n";
import {
  Modal,
  Field,
  Input,
  Button,
  ErrorBox,
  errorText,
} from "./ui";

const EMPTY_FORM = {
  label: "",
  price: "",
  maxParticipants: "",
  deadlineDate: "",
  startDate: "",
  endDate: "",
};

export default function TimelineCreateModal({
  open,
  onClose,
  serviceId,
  onCreated,
}) {
  const t = useT();
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const validation = useMemo(() => {
    const errors = {};
    const { label, price, maxParticipants, deadlineDate, startDate, endDate } =
      form;
    if (label.trim().length < 3 || label.trim().length > 100) {
      errors.label = t("client.timelineModal.errorLabel");
    }
    if (!price || Number(price) < 1) {
      errors.price = t("client.timelineModal.errorPrice");
    }
    if (!maxParticipants || Number(maxParticipants) < 1) {
      errors.maxParticipants = t("client.timelineModal.errorParticipants");
    }
    if (!deadlineDate) {
      errors.deadlineDate = t("client.timelineModal.errorDeadline");
    }
    if (deadlineDate && startDate && new Date(startDate) <= new Date(deadlineDate)) {
      errors.startDate = t("client.timelineModal.errorStart");
    }
    if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
      errors.endDate = t("client.timelineModal.errorEnd");
    }
    const complete = Boolean(
      label.trim() &&
        price &&
        maxParticipants &&
        deadlineDate &&
        startDate &&
        endDate,
    );
    return { errors, valid: complete && Object.keys(errors).length === 0 };
  }, [form, t]);

  const update = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }));

  const close = () => {
    if (saving) return;
    setError("");
    setForm(EMPTY_FORM);
    onClose?.();
  };

  const submit = async () => {
    if (!validation.valid || saving) return;
    setSaving(true);
    setError("");
    try {
      await createNewTimeline({
        serviceId,
        label: form.label.trim(),
        price: Number(form.price),
        maxParticipants: Number(form.maxParticipants),
        deadlineDate: form.deadlineDate,
        startDate: form.startDate,
        endDate: form.endDate,
      });
      setForm(EMPTY_FORM);
      await onCreated?.();
      onClose?.();
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      preventClose={saving}
      title={t("client.timelineModal.title")}
      subtitle={t("client.timelineModal.subtitle")}
      width={520}
    >
      <ErrorBox>{error}</ErrorBox>
      <div style={{ display: "grid", gap: "11px" }}>
        <Field
          label={t("client.timelineModal.batchLabel")}
          required
          hint={validation.errors.label}
        >
          <Input
            value={form.label}
            maxLength={100}
            placeholder={t("client.timelineModal.labelPlaceholder")}
            onChange={(event) => update("label", event.target.value)}
          />
        </Field>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "10px",
          }}
        >
          <Field
            label={t("client.timelineModal.price")}
            required
            hint={validation.errors.price}
          >
            <Input
              type="number"
              min={1}
              step="0.01"
              value={form.price}
              onChange={(event) => update("price", event.target.value)}
            />
          </Field>
          <Field
            label={t("client.timelineModal.capacity")}
            required
            hint={validation.errors.maxParticipants}
          >
            <Input
              type="number"
              min={1}
              placeholder={t("client.timelineModal.capacityPlaceholder")}
              value={form.maxParticipants}
              onChange={(event) =>
                update("maxParticipants", event.target.value)
              }
            />
          </Field>
        </div>
        <Field
          label={t("client.timelineModal.deadline")}
          required
          hint={validation.errors.deadlineDate}
        >
          <Input
            type="date"
            value={form.deadlineDate}
            aria-invalid={Boolean(validation.errors.deadlineDate)}
            onChange={(event) => update("deadlineDate", event.target.value)}
          />
        </Field>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "10px",
          }}
        >
          <Field
            label={t("client.timelineModal.startDate")}
            required
            hint={validation.errors.startDate}
          >
            <Input
              type="date"
              value={form.startDate}
              aria-invalid={Boolean(validation.errors.startDate)}
              onChange={(event) => update("startDate", event.target.value)}
            />
          </Field>
          <Field
            label={t("client.timelineModal.endDate")}
            required
            hint={validation.errors.endDate}
          >
            <Input
              type="date"
              value={form.endDate}
              aria-invalid={Boolean(validation.errors.endDate)}
              onChange={(event) => update("endDate", event.target.value)}
            />
          </Field>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: "8px",
          marginTop: "18px",
          flexWrap: "wrap",
        }}
      >
        <Button variant="secondary" onClick={close} disabled={saving}>
          {t("common.cancel")}
        </Button>
        <Button
          loading={saving}
          disabled={!validation.valid}
          onClick={submit}
        >
          {t("client.timelineModal.create")}
        </Button>
      </div>
    </Modal>
  );
}
