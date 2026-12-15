import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Clock3,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import {
  fetchClientVerification,
  submitClientVerification,
} from "../../../../api/clientUserApis";
import { downloadVerificationAsset } from "../../../../api/providerPortalApi";
import { downloadBlob } from "../../../../utils/downloadBlob";
import { useT } from "../../../../i18n/index.jsx";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorState,
  LoadingState,
  PageHeader,
  errorText,
} from "../../clientUi";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const ACCEPT_ATTRIBUTE =
  ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

const STATUS_CONFIG = {
  approved: {
    tone: "green",
    labelKey: "client.verification.status.approved",
    label: "Verified",
    titleKey: "client.verification.panel.approvedTitle",
    title: "Your identity is verified",
    helpKey: "client.verification.panel.approvedHelp",
    help: "You can book services as a verified client. Nothing else is needed.",
    Icon: ShieldCheck,
  },
  pending: {
    tone: "amber",
    labelKey: "client.verification.status.pending",
    label: "Under review",
    titleKey: "client.verification.panel.pendingTitle",
    title: "Your documents are with our team",
    helpKey: "client.verification.panel.pendingHelp",
    help: "A person reviews identity requests. You do not need to do anything while the review is open — check this page for the status.",
    Icon: Clock3,
  },
  rejected: {
    tone: "red",
    labelKey: "client.verification.status.rejected",
    label: "Not approved",
    titleKey: "client.verification.panel.rejectedTitle",
    title: "This request was not approved",
    helpKey: "client.verification.panel.rejectedHelp",
    help: "Read the reviewer's note below, then send new documents.",
    Icon: ShieldAlert,
  },
  adminRequest: {
    tone: "indigo",
    labelKey: "client.verification.status.adminRequest",
    label: "More information needed",
    titleKey: "client.verification.panel.adminRequestTitle",
    title: "The reviewer needs something else",
    helpKey: "client.verification.panel.adminRequestHelp",
    help: "Read the note below and send a clear photo or scan that answers it.",
    Icon: ShieldAlert,
  },
};

const NO_REQUEST = {
  tone: "slate",
  labelKey: "client.verification.status.notStarted",
  label: "Not started",
  titleKey: "client.verification.panel.notStartedTitle",
  title: "Confirm that it is you",
  helpKey: "client.verification.panel.notStartedHelp",
  help: "Send a photo of your passport or national ID and a selfie. We only use them to confirm your identity.",
  Icon: ShieldCheck,
};

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function validateFile(file, t) {
  if (file.size > MAX_FILE_SIZE) {
    return t(
      "client.verification.errorTooLarge",
      "This file is larger than 5 MB. Choose a smaller one.",
    );
  }
  const typeAllowed = ACCEPTED_TYPES.includes(file.type);
  const extensionAllowed = /\.(pdf|jpe?g|png)$/i.test(file.name || "");
  if (!typeAllowed && !extensionAllowed) {
    return t(
      "client.verification.errorType",
      "Use a PDF, JPG or PNG file.",
    );
  }
  return "";
}

function UploadField({
  id,
  name,
  label,
  hint,
  file,
  error,
  onSelect,
  onClear,
  t,
}) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-ink-900">
          {label}
        </label>
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-500">
          {t("client.verification.fileTypes", "PDF, JPG or PNG · max 5 MB")}
        </span>
      </div>
      <p id={hintId} className="mt-1 text-xs leading-5 text-ink-500">
        {hint}
      </p>
      <div
        className={`mt-2 flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2.5 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink-900 ${
          error
            ? "border-rose-300 bg-rose-50"
            : "border-paper-line bg-paper-subtle"
        }`}
      >
        <FileText
          size={16}
          aria-hidden="true"
          className={file ? "text-brand-800" : "text-ink-400"}
        />
        <span
          aria-live="polite"
          className="min-w-0 flex-1 truncate text-[12.5px] text-ink-700"
        >
          {file
            ? file.name
            : t("client.verification.noFile", "No file selected")}
        </span>
        {file && (
          <span className="font-mono text-[10.5px] text-ink-500">
            {formatFileSize(file.size)}
          </span>
        )}
        <label
          htmlFor={id}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-ink-300 bg-white px-3 text-[12.5px] font-medium text-ink-900 transition-colors hover:border-brand-600 hover:bg-brand-50 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink-900"
        >
          <Upload size={13} aria-hidden="true" />
          {file
            ? t("client.verification.changeFile", "Change file")
            : t("client.verification.chooseFile", "Choose file")}
        </label>
        {file && (
          <button
            type="button"
            onClick={onClear}
            aria-label={t(
              "client.verification.removeFileAria",
              "Remove {name}",
              { name: file.name },
            )}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-white hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <X size={15} aria-hidden="true" />
          </button>
        )}
        <input
          id={id}
          name={name}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          required
          onChange={onSelect}
          aria-describedby={`${hintId}${error ? ` ${errorId}` : ""}`}
          aria-invalid={error ? true : undefined}
          className="sr-only"
        />
      </div>
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 text-xs leading-5 text-rose-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export default function ClientVerification() {
  const t = useT();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [files, setFiles] = useState({
    verificationDocument: null,
    verificationImage: null,
  });
  const [fileErrors, setFileErrors] = useState({
    verificationDocument: "",
    verificationImage: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState("");
  const [downloadingAssetId, setDownloadingAssetId] = useState(null);
  const [downloadError, setDownloadError] = useState("");

  const handleAssetDownload = async (requestId, asset) => {
    if (!asset?.id) return;
    setDownloadingAssetId(asset.id);
    setDownloadError("");
    try {
      const blob = await downloadVerificationAsset(requestId, asset.id);
      downloadBlob(
        blob,
        asset.label ||
          t("client.verification.documentFallback", "Document"),
      );
    } catch (err) {
      setDownloadError(
        errorText(
          err,
          t(
            "client.verification.downloadError",
            "We could not download that document. Try again.",
          ),
          t,
        ),
      );
    } finally {
      setDownloadingAssetId(null);
    }
  };

  const load = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError("");
      }
      try {
        const response = await fetchClientVerification();
        const list = Array.isArray(response?.data) ? response.data : [];
        setRequests(list);
        return list;
      } catch (err) {
        if (!silent) {
          setError(
            errorText(
              err,
              t(
                "client.verification.loadError",
                "We could not load your verification status.",
              ),
              t,
            ),
          );
        }
        return null;
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const request = useMemo(() => {
    if (!requests.length) return null;
    return requests.find((item) => item.type === "identity") || requests[0];
  }, [requests]);

  const status = request?.status || null;
  const config = (status && STATUS_CONFIG[status]) || NO_REQUEST;
  const isPending = status === "pending";
  const isApproved = status === "approved";
  const canSubmit = isApproved ? false : status !== "pending";

  const setFile = (field, file) => {
    setSuccess("");
    setSubmitError("");
    if (!file) {
      setFiles((current) => ({ ...current, [field]: null }));
      setFileErrors((current) => ({ ...current, [field]: "" }));
      return;
    }
    const message = validateFile(file, t);
    if (message) {
      setFiles((current) => ({ ...current, [field]: null }));
      setFileErrors((current) => ({ ...current, [field]: message }));
      return;
    }
    setFiles((current) => ({ ...current, [field]: file }));
    setFileErrors((current) => ({ ...current, [field]: "" }));
  };

  const clearFile = (field) => {
    setFiles((current) => ({ ...current, [field]: null }));
    setFileErrors((current) => ({ ...current, [field]: "" }));
    const input = document.getElementById(field);
    if (input) input.value = "";
  };

  const handleSelect = (field) => (event) => {
    const input = event.target;
    const file = input.files?.[0] || null;
    setFile(field, file);
    // Clear the native input when the file is rejected so the same file can be
    // picked again after the user resizes or re-exports it.
    if (file && validateFile(file, t)) input.value = "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitError("");
    setSuccess("");

    const missing = t(
      "client.verification.bothRequired",
      "Add both a passport or ID and a selfie before sending.",
    );
    if (!files.verificationDocument || !files.verificationImage) {
      setSubmitError(missing);
      return;
    }
    const documentError = validateFile(files.verificationDocument, t);
    const selfieError = validateFile(files.verificationImage, t);
    if (documentError || selfieError) {
      setFileErrors({
        verificationDocument: documentError,
        verificationImage: selfieError,
      });
      setSubmitError(missing);
      return;
    }

    const formData = new FormData();
    formData.append("verificationDocument", files.verificationDocument);
    formData.append("verificationImage", files.verificationImage);

    setSubmitting(true);
    try {
      await submitClientVerification(formData);
      setFiles({ verificationDocument: null, verificationImage: null });
      setFileErrors({ verificationDocument: "", verificationImage: "" });
      const refreshed = await load(true);
      if (refreshed) {
        setSuccess(
          t(
            "client.verification.submitSuccess",
            "Documents sent. Check this page for the review status.",
          ),
        );
      } else {
        setSubmitError(
          t(
            "client.verification.refreshAfterSubmitError",
            "Your documents were sent, but the status could not be refreshed. Reload the page to see the latest status.",
          ),
        );
      }
    } catch (err) {
      setSubmitError(
        errorText(
          err,
          t(
            "client.verification.submitError",
            "We could not send your documents. Try again.",
          ),
          t,
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const canSend = Boolean(
    files.verificationDocument &&
      files.verificationImage &&
      !fileErrors.verificationDocument &&
      !fileErrors.verificationImage,
  );

  const refresh = () => {
    setSuccess("");
    setSubmitError("");
    setReloadKey((key) => key + 1);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("client.verification.title", "Identity verification")}
        description={t(
          "client.verification.description",
          "Send a photo of your passport or national ID and a selfie so we can confirm it is you.",
        )}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={loading}
            onClick={refresh}
          >
            {t("client.common.refresh", "Refresh")}
          </Button>
        }
      />

      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800"
        >
          {success}
        </div>
      )}

      {loading ? (
        <LoadingState
          label={t(
            "client.verification.loading",
            "Loading your verification status…",
          )}
          rows={2}
        />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : (
        <>
          <Card>
            <CardHeader
              title={t(config.titleKey, config.title)}
              actions={
                <Badge tone={config.tone}>
                  <config.Icon size={11} aria-hidden="true" />
                  {t(config.labelKey, config.label)}
                </Badge>
              }
            />
            <div className="space-y-4 p-5">
              <p className="max-w-2xl text-[13.5px] leading-relaxed text-ink-600">
                {t(config.helpKey, config.help)}
              </p>

              {request?.adminNote && (
                <div className="rounded-xl border border-paper-line bg-paper-subtle px-4 py-3">
                  <p className="meta">
                    {t(
                      "client.verification.adminNoteLabel",
                      "Reviewer note",
                    )}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-ink-800">
                    {request.adminNote}
                  </p>
                </div>
              )}

              {request?.assets?.length > 0 && (
                <div>
                  <p className="meta">
                    {t(
                      "client.verification.submittedLabel",
                      "What you sent",
                    )}
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {request.assets.map((asset, index) => (
                      <li key={`${asset.id || asset.url}-${index}`}>
                        <button
                          type="button"
                          onClick={() => handleAssetDownload(request.id, asset)}
                          disabled={downloadingAssetId === asset.id}
                          className="inline-flex max-w-full min-h-11 items-center gap-2 rounded-lg border border-paper-line bg-white px-3 text-[12.5px] text-ink-700 hover:border-ink-300 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:opacity-60"
                        >
                          {downloadingAssetId === asset.id ? (
                            <Loader2
                              size={14}
                              className="shrink-0 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Download
                              size={14}
                              aria-hidden="true"
                              className="shrink-0 text-ink-500"
                            />
                          )}
                          <span className="min-w-0 truncate">
                            {asset.label ||
                              t(
                                "client.verification.documentFallback",
                                "Document {number}",
                                { number: index + 1 },
                              )}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {downloadError && (
                    <p role="alert" className="mt-2 text-xs text-rose-700">
                      {downloadError}
                    </p>
                  )}
                </div>
              )}

              {isPending && (
                <p className="text-[12.5px] leading-relaxed text-ink-500">
                  {t(
                    "client.verification.pendingNoResubmit",
                    "You cannot send new documents while a review is open.",
                  )}
                </p>
              )}
            </div>
          </Card>

          {canSubmit && (
            <Card>
              <CardHeader
                title={
                  status === "rejected" || status === "adminRequest"
                    ? t(
                        "client.verification.formTitleResubmit",
                        "Send new documents",
                      )
                    : t(
                        "client.verification.formTitle",
                        "Send your documents",
                      )
                }
                description={t(
                  "client.verification.formDescription",
                  "Use clear, well-lit files with nothing covering your face or the document.",
                )}
              />
              <form onSubmit={handleSubmit} className="p-5">
                <div className="grid gap-5 lg:grid-cols-2">
                  <UploadField
                    id="verificationDocument"
                    name="verificationDocument"
                    label={t(
                      "client.verification.documentLabel",
                      "Passport or national ID",
                    )}
                    hint={t(
                      "client.verification.documentHint",
                      "The photo page, with all four corners visible.",
                    )}
                    file={files.verificationDocument}
                    error={fileErrors.verificationDocument}
                    onSelect={handleSelect("verificationDocument")}
                    onClear={() => clearFile("verificationDocument")}
                    t={t}
                  />
                  <UploadField
                    id="verificationImage"
                    name="verificationImage"
                    label={t("client.verification.selfieLabel", "Selfie")}
                    hint={t(
                      "client.verification.selfieHint",
                      "Your face, looking at the camera. No hat or sunglasses.",
                    )}
                    file={files.verificationImage}
                    error={fileErrors.verificationImage}
                    onSelect={handleSelect("verificationImage")}
                    onClear={() => clearFile("verificationImage")}
                    t={t}
                  />
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12.5px] leading-relaxed text-rose-800"
                  >
                    {submitError}
                  </div>
                )}

                <div className="mt-5 flex flex-col gap-3 border-t border-paper-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[12px] text-ink-500">
                    {t(
                      "client.verification.bothRequiredHint",
                      "Both files are needed before you can send.",
                    )}
                  </p>
                  <Button
                    type="submit"
                    loading={submitting}
                    disabled={!canSend}
                    icon={ShieldCheck}
                  >
                    {submitting
                      ? t("client.verification.submitting", "Sending…")
                      : t("client.verification.submit", "Send for review")}
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
