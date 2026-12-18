import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, FileText, Trash2, X } from "lucide-react";
import ModalPortal from "../../components/ui/ModalPortal";
import { useDialogA11y } from "../../components/ui/useDialogA11y";
import {
  getMyProviderTypeRequest,
  submitProviderTypeRequest,
} from "../../api/providerTypeRequestsApi";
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

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_FILES = ".pdf,.jpg,.jpeg,.png";

const EMPTY_FORM = {
  requestedType: "company",
  legalName: "",
  registrationNumber: "",
  vatId: "",
  legalAddress: "",
  notes: "",
};

/**
 * Freelancer → company/school requests never happen through the plain profile
 * update: this modal collects the legal details and supporting documents and
 * sends them for admin review. It also surfaces the status of the provider's
 * latest request (pending / rejected with reason / approved).
 */
export default function CompanyUpgradeRequestModal({
  open,
  provider,
  onClose,
  onSubmitted,
}) {
  const t = useT();
  const dialogRef = useRef(null);
  const titleId = React.useId();
  const [form, setForm] = useState(EMPTY_FORM);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [existing, setExisting] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [statusError, setStatusError] = useState("");

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    setStatusError("");
    try {
      const response = await getMyProviderTypeRequest();
      setExisting(response?.data || null);
    } catch (err) {
      setStatusError(
        errorText(
          err,
          t("provider.typeRequest.loadError"),
          t,
        ),
      );
    } finally {
      setLoadingStatus(false);
    }
  }, [t]);

  useEffect(() => {
    if (!open) return;
    setForm({
      ...EMPTY_FORM,
      legalName: provider?.legalName || "",
      registrationNumber: provider?.registrationNumber || "",
      vatId: provider?.vatId || "",
      legalAddress: provider?.legalAddress || "",
    });
    setFiles([]);
    setErrors({});
    setServerError("");
    setSubmitting(false);
    setSubmitted(false);
    setExisting(null);
    loadStatus();
  }, [open, provider, loadStatus]);

  const requestClose = () => {
    if (submitting) return;
    onClose?.();
  };

  useDialogA11y(open, requestClose, dialogRef);

  if (!open) return null;

  const updateField = (key) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) {
      setErrors((current) => ({ ...current, [key]: "" }));
    }
  };

  const addFiles = (event) => {
    const chosen = Array.from(event.target.files || []);
    event.target.value = "";
    if (chosen.length === 0) return;
    const nextErrors = { ...errors };
    const accepted = [];
    for (const file of chosen) {
      if (file.size > MAX_FILE_BYTES) {
        nextErrors.documents = t("provider.typeRequest.fileTooLarge");
        continue;
      }
      accepted.push(file);
    }
    setErrors(nextErrors);
    setFiles((current) => [...current, ...accepted].slice(0, 5));
  };

  const removeFile = (index) => {
    setFiles((current) => current.filter((_, i) => i !== index));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.legalName.trim()) {
      nextErrors.legalName = t("provider.typeRequest.legalNameRequired");
    }
    if (!form.legalAddress.trim()) {
      nextErrors.legalAddress = t("provider.typeRequest.legalAddressRequired");
    }
    if (form.requestedType === "company") {
      if (!form.registrationNumber.trim()) {
        nextErrors.registrationNumber = t(
          "provider.typeRequest.registrationNumberRequired",
        );
      }
      if (!form.vatId.trim()) {
        nextErrors.vatId = t("provider.typeRequest.vatIdRequired");
      }
    }
    if (files.length === 0) {
      nextErrors.documents = t("provider.typeRequest.documentsRequired");
    }
    return nextErrors;
  };

  const submit = async () => {
    if (submitting) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    setServerError("");
    if (Object.keys(nextErrors).some((key) => nextErrors[key])) return;
    setSubmitting(true);
    try {
      await submitProviderTypeRequest(
        {
          requestedType: form.requestedType,
          legalName: form.legalName.trim(),
          registrationNumber: form.registrationNumber.trim(),
          vatId: form.vatId.trim(),
          legalAddress: form.legalAddress.trim(),
          notes: form.notes.trim(),
        },
        files,
      );
      setSubmitted(true);
      onSubmitted?.();
    } catch (err) {
      setServerError(
        errorText(err, t("provider.typeRequest.submitError"), t),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const pendingRequest = existing?.status === "pending" ? existing : null;
  const rejectedRequest = existing?.status === "rejected" ? existing : null;
  const approvedRequest = existing?.status === "approved" ? existing : null;
  const showForm = !pendingRequest && !approvedRequest && !submitted;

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
                {t("provider.typeRequest.title")}
              </h2>
              <p className="mt-1 text-[13px] leading-5 text-ink-500">
                {t("provider.typeRequest.subtitle")}
              </p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              disabled={submitting}
              aria-label={t("provider.ui.closeDialog")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-600 transition hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
            <div className="space-y-5">
              {statusError && (
                <InlineNotice tone="error">
                  <span className="flex items-start gap-2">
                    <AlertCircle
                      size={16}
                      className="mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    {statusError}
                  </span>
                </InlineNotice>
              )}

              {loadingStatus && (
                <p role="status" className="text-[13px] text-ink-500">
                  {t("provider.typeRequest.loadingStatus")}
                </p>
              )}

              {pendingRequest && (
                <InlineNotice tone="warning">
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {t("provider.typeRequest.statusPendingTitle")}
                    </p>
                    <p>
                      {t("provider.typeRequest.statusPendingBody", {
                        date: formatDate(pendingRequest.createdAt),
                      })}
                    </p>
                  </div>
                </InlineNotice>
              )}

              {approvedRequest && (
                <InlineNotice tone="success">
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {t("provider.typeRequest.statusApprovedTitle")}
                    </p>
                    <p>{t("provider.typeRequest.statusApprovedBody")}</p>
                  </div>
                </InlineNotice>
              )}

              {rejectedRequest && showForm && (
                <InlineNotice tone="error">
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {t("provider.typeRequest.statusRejectedTitle")}
                    </p>
                    {rejectedRequest.rejectionReason && (
                      <p>
                        <span className="font-medium">
                          {t("provider.typeRequest.rejectionReasonLabel")}:{" "}
                        </span>
                        {rejectedRequest.rejectionReason}
                      </p>
                    )}
                    <p>{t("provider.typeRequest.resubmitHint")}</p>
                  </div>
                </InlineNotice>
              )}

              {submitted && (
                <InlineNotice tone="success">
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {t("provider.typeRequest.successTitle")}
                    </p>
                    <p>{t("provider.typeRequest.successBody")}</p>
                  </div>
                </InlineNotice>
              )}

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

              {showForm && (
                <>
                  <Field
                    label={t("provider.typeRequest.typeLabel")}
                    required
                  >
                    <Select
                      id="type-request-type"
                      value={form.requestedType}
                      onChange={updateField("requestedType")}
                    >
                      <option value="company">
                        {t("provider.profile.registeredCompany", "Company")}
                      </option>
                      <option value="school">
                        {t("provider.profile.school", "School")}
                      </option>
                    </Select>
                  </Field>

                  <Field
                    label={t("provider.profile.legalName")}
                    required
                    error={errors.legalName}
                  >
                    <Input
                      id="type-request-legal-name"
                      value={form.legalName}
                      onChange={updateField("legalName")}
                      maxLength={200}
                      autoComplete="organization"
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label={t("provider.profile.registrationNumber")}
                      required={form.requestedType === "company"}
                      hint={t("provider.typeRequest.registrationNumberHint")}
                      error={errors.registrationNumber}
                    >
                      <Input
                        id="type-request-registration"
                        value={form.registrationNumber}
                        onChange={updateField("registrationNumber")}
                        maxLength={80}
                      />
                    </Field>
                    <Field
                      label={t("provider.profile.vatId")}
                      required={form.requestedType === "company"}
                      hint={t("provider.typeRequest.vatIdHint")}
                      error={errors.vatId}
                    >
                      <Input
                        id="type-request-vat"
                        value={form.vatId}
                        onChange={updateField("vatId")}
                        maxLength={40}
                      />
                    </Field>
                  </div>

                  <Field
                    label={t("provider.profile.legalAddress")}
                    required
                    error={errors.legalAddress}
                  >
                    <Input
                      id="type-request-address"
                      value={form.legalAddress}
                      onChange={updateField("legalAddress")}
                      maxLength={255}
                      autoComplete="street-address"
                    />
                  </Field>

                  <Field
                    label={t("provider.typeRequest.notesLabel")}
                    hint={t("provider.typeRequest.notesHint")}
                  >
                    <Textarea
                      id="type-request-notes"
                      value={form.notes}
                      onChange={updateField("notes")}
                      maxLength={2000}
                      rows={3}
                    />
                  </Field>

                  <Field
                    label={t("provider.typeRequest.documentsLabel")}
                    required
                    hint={t("provider.typeRequest.documentsHint")}
                    error={errors.documents}
                  >
                    <div className="space-y-2">
                      <label
                        htmlFor="type-request-documents"
                        className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-ink-300 bg-white px-4 py-2.5 text-[13px] font-medium text-ink-900 transition hover:border-brand-600 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink-900"
                      >
                        <FileText size={16} aria-hidden="true" />
                        {t("provider.typeRequest.addDocuments")}
                      </label>
                      <input
                        id="type-request-documents"
                        type="file"
                        multiple
                        accept={ACCEPTED_FILES}
                        onChange={addFiles}
                        className="sr-only"
                      />
                      {files.length > 0 && (
                        <ul className="space-y-1.5">
                          {files.map((file, index) => (
                            <li
                              key={`${file.name}-${index}`}
                              className="flex items-center gap-2 rounded-lg border border-paper-line bg-paper-subtle px-3 py-2"
                            >
                              <FileText
                                size={14}
                                className="shrink-0 text-ink-500"
                                aria-hidden="true"
                              />
                              <span className="min-w-0 flex-1 truncate text-[13px] text-ink-800">
                                {file.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeFile(index)}
                                aria-label={t(
                                  "provider.typeRequest.removeDocument",
                                  { name: file.name },
                                )}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-500 transition hover:bg-paper-muted hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink-900"
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </Field>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-paper-line bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <Button variant="secondary" onClick={requestClose} disabled={submitting}>
              {t("common.cancel")}
            </Button>
            {showForm && (
              <Button onClick={submit} loading={submitting} disabled={submitting}>
                {submitting
                  ? t("provider.typeRequest.submitting")
                  : t("provider.typeRequest.submit")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
