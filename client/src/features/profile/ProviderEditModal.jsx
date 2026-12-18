import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Lock, X } from "lucide-react";
import ModalPortal from "../../components/ui/ModalPortal";
import { useDialogA11y } from "../../components/ui/useDialogA11y";
import { updateProviderProfile } from "../../api/providerPortalApi";
import { getMyProviderTypeRequest } from "../../api/providerTypeRequestsApi";
import { useT } from "../../i18n";
import {
  Button,
  Field,
  InlineNotice,
  Input,
  Select,
  Textarea,
  errorText,
  formatDate,
} from "../Dashboard/clientUi";
import { ProfilePhotoButton, initialsOf } from "./profileUi";
import TimezoneSelect from "../events/TimezoneSelect";
import CountrySelect from "../auth/components/CountrySelect";
import CitySelect from "../auth/components/CitySelect";

const EMPTY_VALUES = {
  name: "",
  about: "",
  phoneNumber: "",
  email: "",
  type: "freelancer",
  legalName: "",
  registrationNumber: "",
  vatId: "",
  legalAddress: "",
  city: "",
  country: "",
  timezone: "",
};

function valuesFromProvider(provider) {
  return {
    name: provider?.name || "",
    about: provider?.about || "",
    phoneNumber: provider?.phoneNumber || "",
    email: provider?.email || "",
    type: provider?.type || "freelancer",
    legalName: provider?.legalName || "",
    registrationNumber: provider?.registrationNumber || "",
    vatId: provider?.vatId || "",
    legalAddress: provider?.legalAddress || "",
    city: provider?.city || "",
    country: provider?.country || "",
    timezone: provider?.timezone || "Europe/Berlin",
  };
}

const FIELD_IDS = {
  name: "provider-edit-name",
  about: "provider-edit-about",
  email: "provider-edit-email",
  phoneNumber: "provider-edit-phone",
};

export default function ProviderEditModal({
  open,
  provider,
  saving: savingFromParent,
  onClose,
  onSaved,
  onRequestTypeChange,
}) {
  const t = useT();
  const dialogRef = useRef(null);
  const titleId = React.useId();
  const [form, setForm] = useState(EMPTY_VALUES);
  const [initialForm, setInitialForm] = useState(EMPTY_VALUES);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [discardAction, setDiscardAction] = useState(null);
  const [myTypeRequest, setMyTypeRequest] = useState(null);
  const busy = saving || Boolean(savingFromParent);

  // Freelancer → company/school changes are gated behind the verified type
  // request flow, so the type select is locked for freelancer accounts and
  // the current request status is shown instead.
  const isFreelancer = provider?.type === "freelancer";
  const pendingTypeRequest =
    myTypeRequest?.status === "pending" ? myTypeRequest : null;

  useEffect(() => {
    if (!open || !isFreelancer) {
      setMyTypeRequest(null);
      return undefined;
    }
    let cancelled = false;
    getMyProviderTypeRequest()
      .then((response) => {
        if (!cancelled) setMyTypeRequest(response?.data || null);
      })
      .catch(() => {
        if (!cancelled) setMyTypeRequest(null);
      });
    return () => {
      cancelled = true;
    };
  }, [open, isFreelancer]);

  useEffect(() => {
    if (!open) return;
    const next = valuesFromProvider(provider);
    setForm(next);
    setInitialForm(next);
    setPhotoFile(null);
    setPhotoPreview("");
    setPhotoError("");
    setErrors({});
    setServerError("");
    setConfirmDiscard(false);
  }, [open, provider]);

  useEffect(() => {
    if (!photoPreview) return undefined;
    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const dirty = useMemo(
    () =>
      Boolean(photoFile) ||
      Object.keys(initialForm).some(
        (key) => String(form[key] ?? "") !== String(initialForm[key] ?? ""),
      ),
    [form, initialForm, photoFile],
  );

  const requestClose = () => {
    if (busy) return;
    if (confirmDiscard) {
      setConfirmDiscard(false);
      setDiscardAction(null);
      return;
    }
    if (dirty) {
      setDiscardAction("close");
      setConfirmDiscard(true);
      return;
    }
    onClose?.();
  };

  // The type request flow is a navigation action too: unsaved edits must not
  // be lost silently, so it goes through the same discard confirmation.
  const requestTypeChange = () => {
    if (busy) return;
    if (dirty) {
      setDiscardAction("typeRequest");
      setConfirmDiscard(true);
      return;
    }
    onRequestTypeChange?.();
  };

  const confirmDiscardAndContinue = () => {
    const action = discardAction;
    setConfirmDiscard(false);
    setDiscardAction(null);
    if (action === "typeRequest") {
      onRequestTypeChange?.();
    } else {
      onClose?.();
    }
  };

  useDialogA11y(open, requestClose, dialogRef);

  if (!open) return null;

  const initials = initialsOf(provider?.name || "GA");
  const previewSrc = photoPreview || provider?.image || "";

  const updateField = (key) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) {
      setErrors((current) => ({ ...current, [key]: "" }));
    }
  };

  const handlePhotoFile = (file) => {
    setPhotoFile(file);
    setPhotoError("");
    setPhotoPreview(URL.createObjectURL(file));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim()) {
      nextErrors.name = t("provider.profile.nameRequired");
    }
    const email = String(form.email || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = t(
        "provider.profile.businessEmailInvalid",
        "Enter a valid business email address.",
      );
    }
    const bio = String(form.about || "").trim();
    if (bio && (bio.length < 10 || bio.length > 600)) {
      nextErrors.about = t(
        "provider.profile.bioLength",
        "Bio must be between 10 and 600 characters.",
      );
    }
    const phone = String(form.phoneNumber || "").trim();
    if (phone && !/^\+?[0-9()\-\s]{7,20}$/.test(phone)) {
      nextErrors.phoneNumber = t(
        "provider.profile.phoneInvalid",
        "Enter a valid phone number, for example +49 30 1234567.",
      );
    }
    return nextErrors;
  };

  const save = async () => {
    if (busy) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    setServerError("");
    const firstError = Object.keys(nextErrors).find((key) => nextErrors[key]);
    if (firstError) {
      const target = document.getElementById(FIELD_IDS[firstError]);
      target?.focus?.();
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        about: form.about.trim(),
        phoneNumber: form.phoneNumber.trim(),
        email: form.email.trim(),
        type: form.type,
        legalName: form.legalName.trim(),
        registrationNumber: form.registrationNumber.trim(),
        vatId: form.vatId.trim(),
        legalAddress: form.legalAddress.trim(),
        city: form.city.trim(),
        country: form.country.trim(),
        timezone: String(form.timezone || "").trim(),
      };
      const updated = await updateProviderProfile(payload, photoFile);
      setPhotoFile(null);
      setPhotoPreview("");
      onSaved?.(updated);
    } catch (err) {
      // Server backstop: a freelancer account cannot switch type directly,
      // even if the locked select was bypassed. Point to the request flow.
      if (
        err?.response?.status === 403 &&
        isFreelancer &&
        form.type !== provider?.type
      ) {
        setServerError(t("provider.typeRequest.gateError"));
      } else {
        setServerError(errorText(err, t("provider.profile.updateError", "Could not update your profile. Try again."), t));
      }
    } finally {
      setSaving(false);
    }
  };

  const bioLength = form.about.length;

  return (
    <ModalPortal>
      <div
        className="ga-modal-overlay fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto bg-ink-950/60 p-3 sm:p-6"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) requestClose();
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="flex max-h-[calc(100dvh-24px)] w-full max-w-[680px] flex-col overflow-hidden rounded-2xl border border-paper-line bg-white shadow-lift outline-none sm:max-h-[calc(100dvh-48px)]"
        >
          <div className="flex shrink-0 items-start gap-3 border-b border-paper-line px-5 py-4 sm:px-6">
            <div className="min-w-0 flex-1">
              <h2
                id={titleId}
                className="text-[17px] font-semibold tracking-[-0.01em] text-ink-950"
              >
                {t("provider.profile.edit")}
              </h2>
              <p className="mt-1 text-[13px] leading-5 text-ink-500">
                {t("provider.profile.editHint")}
              </p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              disabled={busy}
              aria-label={t("provider.ui.closeDialog")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-600 transition hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
            <div className="space-y-6">
              {serverError && (
                <InlineNotice tone="error">
                  <span className="flex items-start gap-2">
                    <AlertCircle
                      size={16}
                      className="mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    {serverError}
                  </span>
                </InlineNotice>
              )}

              <section className="space-y-4" aria-labelledby="provider-edit-public-heading">
                <h3
                  id="provider-edit-public-heading"
                  className="text-[13px] font-semibold text-ink-950"
                >
                  {t("provider.profile.sectionPublic", "Public profile")}
                </h3>

                <div className="flex flex-col gap-4 rounded-xl border border-paper-line bg-paper-subtle p-4 sm:flex-row sm:items-center">
                  <div
                    aria-hidden={!previewSrc}
                    className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-solid text-lg font-semibold text-white"
                  >
                    {previewSrc ? (
                      <img
                        src={previewSrc}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span aria-hidden="true">{initials}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-ink-900">
                      {t("provider.profile.photoLabel")}
                    </p>
                    <ProfilePhotoButton
                      id="provider-profile-photo"
                      onFile={handlePhotoFile}
                      onError={setPhotoError}
                      label={
                        photoFile
                          ? t("provider.profile.changePhoto")
                          : t("provider.profile.uploadPhoto")
                      }
                      hint={t("provider.profile.photoHint")}
                      error={photoError}
                      typeError={t("provider.profile.photoTypeError")}
                      sizeError={t("provider.profile.photoSizeError")}
                      accept="image/jpeg,image/png,image/webp"
                      className="mt-2"
                    />
                  </div>
                </div>

                <Field
                  label={t("provider.profile.displayName")}
                  required
                  error={errors.name}
                >
                  <Input
                    id="provider-edit-name"
                    data-autofocus
                    value={form.name}
                    onChange={updateField("name")}
                    maxLength={200}
                    autoComplete="organization"
                  />
                </Field>

                <Field
                  label={t("provider.profile.bioLabel")}
                  hint={
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span>{t("provider.profile.bioHint")}</span>
                      <span className="font-mono text-[12px] text-ink-500">
                        {bioLength}/600
                      </span>
                    </span>
                  }
                  error={errors.about}
                >
                  <Textarea
                    id="provider-edit-about"
                    value={form.about}
                    onChange={updateField("about")}
                    maxLength={600}
                    rows={5}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label={t("provider.profile.providerType")}
                    hint={
                      isFreelancer
                        ? t("provider.typeRequest.lockedHint")
                        : undefined
                    }
                  >
                    <Select
                      id="provider-edit-type"
                      value={form.type}
                      onChange={updateField("type")}
                      disabled={isFreelancer}
                      aria-describedby={
                        isFreelancer ? "provider-edit-type-notice" : undefined
                      }
                    >
                      <option value="freelancer">
                        {t("provider.profile.freelancer", "Freelancer")}
                      </option>
                      <option value="company">
                        {t("provider.profile.registeredCompany", "Company")}
                      </option>
                      <option value="school">
                        {t("provider.profile.school", "School")}
                      </option>
                    </Select>
                  </Field>
                  <CitySelect
                    id="provider-edit-city"
                    name="city"
                    label={t("provider.profile.city", "City")}
                    value={form.city}
                    country={form.country}
                    onChange={(city) =>
                      setForm((current) => ({ ...current, city }))
                    }
                    placeholder={t("common.cityPlaceholder")}
                    menuPortalTarget={
                      typeof document !== "undefined" ? document.body : undefined
                    }
                  />
                  <CountrySelect
                    id="provider-edit-country"
                    name="country"
                    label={t("provider.profile.country", "Country")}
                    value={form.country}
                    onChange={(country) =>
                      setForm((current) => ({
                        ...current,
                        country: country || "",
                      }))
                    }
                    placeholder={t("common.countryPlaceholder")}
                    emitLabel
                    menuPortalTarget={
                      typeof document !== "undefined" ? document.body : undefined
                    }
                  />
                </div>

                {isFreelancer && (
                  <div id="provider-edit-type-notice">
                    <InlineNotice tone="warning">
                      <div className="space-y-2">
                        <p className="flex items-center gap-2 font-semibold">
                          <Lock size={14} aria-hidden="true" />
                          {t("provider.typeRequest.editNoticeTitle")}
                        </p>
                        <p className="leading-5">
                          {pendingTypeRequest
                            ? t("provider.typeRequest.editNoticePending", {
                                date: formatDate(pendingTypeRequest.createdAt),
                              })
                            : t("provider.typeRequest.editNoticeBody")}
                        </p>
                        <div>
                          <Button
                            variant="secondary"
                            onClick={requestTypeChange}
                          >
                            {pendingTypeRequest
                              ? t("provider.typeRequest.viewRequest")
                              : t("provider.typeRequest.button")}
                          </Button>
                        </div>
                      </div>
                    </InlineNotice>
                  </div>
                )}
              </section>

              <section
                className="space-y-4 border-t border-paper-line pt-6"
                aria-labelledby="provider-edit-legal-heading"
              >
                <div>
                  <h3
                    id="provider-edit-legal-heading"
                    className="text-[13px] font-semibold text-ink-950"
                  >
                    {t(
                      "provider.profile.sectionContactLegal",
                      "Contact & legal",
                    )}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-ink-500">
                    {t("provider.profile.legalPrivateHint")}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label={t("provider.profile.businessEmail", "Business email")}
                    required
                    hint={t(
                      "provider.profile.businessEmailHint",
                      "Used for business contact and invoices. This is separate from the email you sign in with; your login email is managed in Settings.",
                    )}
                    error={errors.email}
                  >
                    <Input
                      id="provider-edit-email"
                      type="email"
                      value={form.email}
                      onChange={updateField("email")}
                      autoComplete="email"
                    />
                  </Field>
                  <Field
                    label={t("provider.profile.phone")}
                    hint={t(
                      "provider.profile.phoneHint",
                      "Include your country code, for example +49 30 1234567.",
                    )}
                    error={errors.phoneNumber}
                  >
                    <Input
                      id="provider-edit-phone"
                      type="tel"
                      value={form.phoneNumber}
                      onChange={updateField("phoneNumber")}
                      maxLength={20}
                      autoComplete="tel"
                    />
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label={t(
                      "provider.profile.legalName",
                      "Registered legal name",
                    )}
                  >
                    <Input
                      id="provider-edit-legal-name"
                      value={form.legalName}
                      onChange={updateField("legalName")}
                      maxLength={200}
                      autoComplete="organization"
                    />
                  </Field>
                  <Field
                    label={t(
                      "provider.profile.registrationNumber",
                      "Registration number",
                    )}
                  >
                    <Input
                      id="provider-edit-registration"
                      value={form.registrationNumber}
                      onChange={updateField("registrationNumber")}
                      maxLength={80}
                    />
                  </Field>
                  <Field label={t("provider.profile.vatId", "VAT ID")}>
                    <Input
                      id="provider-edit-vat"
                      value={form.vatId}
                      onChange={updateField("vatId")}
                      maxLength={40}
                    />
                  </Field>
                  <Field
                    label={t(
                      "provider.profile.legalAddress",
                      "Registered address",
                    )}
                  >
                    <Input
                      id="provider-edit-address"
                      value={form.legalAddress}
                      onChange={updateField("legalAddress")}
                      maxLength={255}
                      autoComplete="street-address"
                    />
                  </Field>
                </div>

                <Field
                  label={t("provider.profile.timezone")}
                  hint={t(
                    "provider.profile.timezoneSharedHint",
                    "Also used for notifications and scheduling in Settings.",
                  )}
                >
                  <TimezoneSelect
                    id="provider-edit-timezone"
                    value={form.timezone}
                    onChange={(value) =>
                      setForm((current) => ({ ...current, timezone: value }))
                    }
                  />
                </Field>
              </section>
            </div>
          </div>

          {confirmDiscard ? (
            <div className="flex shrink-0 flex-col gap-3 border-t border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-[13px] leading-5 text-amber-900">
                {t(
                  "provider.profile.discardChanges",
                  "Discard your unsaved profile changes?",
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setConfirmDiscard(false);
                    setDiscardAction(null);
                  }}
                >
                  {t("provider.profile.keepEditing", "Keep editing")}
                </Button>
                <Button variant="danger" onClick={confirmDiscardAndContinue}>
                  {t("provider.profile.discardConfirm", "Discard changes")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-paper-line bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              <Button variant="secondary" onClick={requestClose} disabled={busy}>
                {t("common.cancel")}
              </Button>
              <Button onClick={save} loading={busy} disabled={busy}>
                {busy ? t("provider.profile.saving") : t("common.save")}
              </Button>
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  );
}
