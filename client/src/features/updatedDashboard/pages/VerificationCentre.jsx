import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  ShieldCheck,
  Upload,
  ExternalLink,
  HelpCircle,
  Building2,
  Award,
  User,
  Loader2,
} from "lucide-react";
import {
  downloadVerificationAsset,
  getVerificationProfile,
  submitVerification,
  updateVerification,
} from "../../../api/providerPortalApi";
import { useMeta } from "../../../contexts/MetadataContext";
import { useT } from "../../../i18n";
import { downloadBlob } from "../../../utils/downloadBlob";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Field,
  Select,
  EmptyState,
  Loading,
  ErrorBox,
  errorText,
  C,
} from "../ui";

const STATUS = {
  approved: {
    labelKey: "provider.status.approved",
    tone: "green",
    icon: CheckCircle2,
  },
  pending: {
    labelKey: "provider.status.underReview",
    tone: "blue",
    icon: Clock,
  },
  rejected: {
    labelKey: "provider.status.rejected",
    tone: "red",
    icon: AlertCircle,
  },
  adminRequest: {
    labelKey: "provider.verification.requested",
    tone: "warn",
    icon: AlertCircle,
  },
};

const TYPE_KEY = {
  identity: "provider.verification.typeIdentity",
  category: "provider.verification.typeCategory",
  badge: "provider.verification.typeBadge",
};

const TYPE_ICON = {
  identity: User,
  category: Building2,
  badge: Award,
};

// Typed credentials accepted by the server quality gates. The keys must match
// server/src/configs/qualityGates.js.
const CREDENTIALS = {
  teaching_certificate: "Teaching certificate (Goethe/TELC/TestDaF)",
  examiner_certification: "Examiner certification (Goethe/TELC/TestDaF)",
  germanistics_degree: "Germanistics degree (DaF/DaZ)",
  exam_center_accreditation: "Exam centre accreditation",
  coaching_credentials: "ICF/EMCC credential",
  coaching_case_studies: "Coaching case studies",
  sworn_translator_appointment: "Court appointment (Bestallungsurkunde)",
  translation_degree: "Translation degree",
  recruitment_license: "Recruitment licence",
  recruitment_track_record: "Placement track record",
  visa_legal_license: "Legal licence/business registration",
  visa_success_documents: "Anonymised visa-granted documents",
  recognition_cases: "Defizitbescheid/Approbation cases",
  recognition_business_registration: "Business registration",
  relocation_residency_proof: "Proof of residence in Germany",
  relocation_experience: "Relocation experience",
  admission_placements: "Admission placements",
  admission_language_proof: "C1/TestDaF certificate",
};

const CREDENTIAL_KEYS = Object.keys(CREDENTIALS);

const CREDENTIALS_BY_CATEGORY = {
  "german-language": [
    "teaching_certificate",
    "examiner_certification",
    "germanistics_degree",
    "exam_center_accreditation",
  ],
  "career-coaching": ["coaching_credentials", "coaching_case_studies"],
  "translation-services": [
    "sworn_translator_appointment",
    "translation_degree",
  ],
  "recruitment-services": ["recruitment_license", "recruitment_track_record"],
  "visa-immigration": ["visa_legal_license", "visa_success_documents"],
  "certificate-recognition": [
    "recognition_cases",
    "recognition_business_registration",
  ],
  "relocation-services": [
    "relocation_residency_proof",
    "relocation_experience",
  ],
  "university-student-services": [
    "admission_placements",
    "admission_language_proof",
  ],
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;

function statusMeta(status) {
  return (
    STATUS[status] || {
      labelKey: status || "provider.status.unknown",
      tone: "gray",
      icon: Clock,
    }
  );
}

function latestByType(requests) {
  const map = {};
  requests.forEach((request) => {
    if (!map[request.type]) map[request.type] = request;
  });
  return map;
}

export default function VerificationCentre() {
  const t = useT();
  const { categories } = useMeta();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    type: "identity",
    relatedId: "",
    credentialKey: "",
    isPrimary: true,
    files: [],
  });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [fileKey, setFileKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getVerificationProfile();
      setRequests(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const latest = useMemo(() => latestByType(requests), [requests]);
  const identityApproved = latest.identity?.status === "approved";

  const actionNeeded = useMemo(() => {
    if (requests.length === 0) {
      return t("provider.verification.noneSubmitted");
    }
    if (!latest.identity) {
      return t("provider.verification.identityMissing");
    }
    const flagged = Object.values(latest).filter((request) =>
      ["rejected", "adminRequest"].includes(request.status),
    );
    if (flagged.length > 0) {
      const notes = flagged
        .map((request) => request.adminNote)
        .filter(Boolean)
        .join(" · ");
      return notes
        ? t("provider.verification.reviewerNotes", { notes })
        : t("provider.verification.reviewerGeneric");
    }
    return "";
  }, [requests, latest, t]);

  const identityStatus = latest.identity
    ? statusMeta(latest.identity.status)
    : null;
  const categoryRequests = requests.filter(
    (request) => request.type === "category",
  );

  const existingForType = latest[form.type];

  const selectedCategory = (categories || []).find(
    (category) => category.id === form.relatedId,
  );
  // Category credentials are the only submission: approving one awards the
  // matching qualification badge automatically, so there is no badge form.
  const credentialOptions =
    form.type === "category"
      ? CREDENTIALS_BY_CATEGORY[selectedCategory?.title] ||
        (selectedCategory ? CREDENTIAL_KEYS : [])
      : [];

  // One category is primary, a second can be secondary. The server stores
  // isPrimary on each category request.
  const activeCategoryRequests = categoryRequests.filter((request) =>
    ["pending", "approved", "adminRequest"].includes(request.status),
  );
  const existingPrimaryCategory = activeCategoryRequests.find(
    (request) => request.isPrimary !== false,
  );
  const primaryLocked = Boolean(existingPrimaryCategory);

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    const files = Array.isArray(form.files) ? form.files.filter(Boolean) : [];
    if (files.length === 0) {
      setFormError(t("provider.verification.chooseFile"));
      return;
    }
    const tooLarge = files.find((file) => file.size > MAX_FILE_BYTES);
    if (tooLarge) {
      setFormError(
        t(
          "provider.verification.fileTooLargeNamed",
          "{name} is larger than 5 MB.",
          {
            name: tooLarge.name,
          },
        ),
      );
      return;
    }
    if (form.type !== "identity" && !form.relatedId.trim()) {
      setFormError(t("provider.verification.relatedRequired"));
      return;
    }
    if (form.type === "category" && !identityApproved) {
      setFormError(t("provider.verification.identityFirst"));
      return;
    }
    if (form.type === "category" && !form.credentialKey) {
      setFormError(
        t(
          "provider.verification.credentialRequired",
          "Select which credential you are submitting for this category.",
        ),
      );
      return;
    }

    const body = new FormData();
    files.forEach((file) => {
      const fieldName = file.type.startsWith("image/")
        ? "verificationImage"
        : "verificationDocument";
      body.append(fieldName, file);
    });
    body.append("type", form.type);
    if (form.relatedId.trim()) body.append("relatedId", form.relatedId.trim());
    if (form.credentialKey) body.append("credentialKey", form.credentialKey);
    if (form.type === "category") {
      body.append(
        "isPrimary",
        primaryLocked || form.isPrimary === false ? "false" : "true",
      );
    }

    setSubmitting(true);
    try {
      if (existingForType && existingForType.status === "adminRequest") {
        await updateVerification(body);
        setSuccessMessage(t("provider.verification.replacementUploaded"));
      } else {
        await submitVerification(body);
        setSuccessMessage(t("provider.verification.submitted"));
      }
      setForm({
        type: form.type,
        relatedId: "",
        credentialKey: "",
        isPrimary: true,
        files: [],
      });
      setFileKey((value) => value + 1);
      await load();
      window.dispatchEvent(new Event("ga:verification-updated"));
    } catch (err) {
      setFormError(errorText(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      <PageHeader
        title={t("provider.nav.verificationCentre")}
        subtitle={t("provider.verification.subtitle")}
      />

      <ErrorBox>{error}</ErrorBox>

      {!error && actionNeeded && (
        <div
          style={{
            display: "flex",
            gap: "10px",
            alignItems: "flex-start",
            background: "rgb(var(--c-amber-600) / 0.07)",
            border: "1px solid rgb(var(--c-amber-600) / 0.20)",
            borderRadius: "10px",
            padding: "11px 14px",
            marginBottom: "16px",
            color: C.warn,
            fontSize: "12.5px",
            lineHeight: 1.5,
          }}
        >
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: "1px" }} />
          <div style={{ flex: 1 }}>{actionNeeded}</div>
          {requests.length === 0 && (
            <a
              href="#verification-upload"
              style={{ color: C.warn, fontWeight: 600, whiteSpace: "nowrap" }}
            >
              {t("provider.verification.uploadNow")}
            </a>
          )}
        </div>
      )}

      {loading ? (
        <Loading label={t("provider.verification.loading")} />
      ) : (
        <>
          {!error && (
            <>
              <div
                className="ga-grid-3"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: "10px",
                  marginBottom: "16px",
                }}
              >
                <SummaryCard
                  icon={ShieldCheck}
                  title={t("provider.verification.typeIdentity")}
                  value={
                    identityStatus ? (
                      <Badge tone={identityStatus.tone}>
                        {t(identityStatus.labelKey)}
                      </Badge>
                    ) : (
                      <Badge tone="gray">
                        {t("provider.status.notSubmitted")}
                      </Badge>
                    )
                  }
                  hint={
                    requests.length === 0
                      ? t("provider.verification.noDocuments")
                      : t("provider.verification.requestsOnRecord", {
                          count: requests.filter(
                            (request) => request.type === "identity",
                          ).length,
                        })
                  }
                />
                <SummaryCard
                  icon={Building2}
                  title={t("provider.verification.typeCategory")}
                  value={
                    categoryRequests.length > 0 ? (
                      <Badge tone={statusMeta(categoryRequests[0].status).tone}>
                        {t(statusMeta(categoryRequests[0].status).labelKey)}
                      </Badge>
                    ) : (
                      <Badge tone="gray">
                        {t("provider.status.notSubmitted")}
                      </Badge>
                    )
                  }
                  hint={t("provider.verification.requestsOnRecord", {
                    count: categoryRequests.length,
                  })}
                />
                <SummaryCard
                  icon={Award}
                  title={t("provider.verification.badgesCardTitle", "Badges")}
                  value={
                    <Badge tone="green">
                      {t("provider.verification.badgesAutomatic", "Automatic")}
                    </Badge>
                  }
                  hint={t(
                    "provider.verification.badgesCardHint",
                    "Awarded automatically when a credential is approved.",
                  )}
                />
              </div>

              <Card style={{ marginBottom: "14px" }}>
                <CardHeader
                  title={t("provider.verification.requestsTitle")}
                  subtitle={t("provider.verification.requestsHint")}
                  actions={
                    <Button variant="secondary" onClick={load}>
                      {t("provider.common.refresh")}
                    </Button>
                  }
                />
                {requests.length === 0 ? (
                  <EmptyState
                    title={t("provider.verification.emptyTitle")}
                    text={t("provider.verification.emptyText")}
                  />
                ) : (
                  <div>
                    {requests.map((request) => (
                      <RequestCard key={request.id} request={request} />
                    ))}
                  </div>
                )}
              </Card>
            </>
          )}

          <div
            style={{
              display: "flex",
              gap: "8px",
              alignItems: "flex-start",
              background: C.light,
              border: `1px solid ${C.border}`,
              borderRadius: "9px",
              padding: "10px 12px",
              marginBottom: "14px",
              fontSize: "11.5px",
              color: C.muted,
              lineHeight: 1.5,
            }}
          >
            <HelpCircle
              size={14}
              color={C.blue}
              style={{ flexShrink: 0, marginTop: "1px" }}
            />
            <span>{t("provider.verification.formatsInfo")}</span>
          </div>

          <Card id="verification-upload" style={{ scrollMarginTop: "76px" }}>
            <CardHeader
              title={
                existingForType?.status === "adminRequest"
                  ? t("provider.verification.replacementTitle")
                  : t("provider.verification.uploadTitle")
              }
              subtitle={t("provider.verification.uploadHint")}
            />
            <form
              onSubmit={submit}
              style={{
                padding: "14px 16px",
                display: "grid",
                gap: "11px",
                maxWidth: "560px",
              }}
            >
              <ErrorBox>{formError}</ErrorBox>
              {successMessage && (
                <div
                  style={{
                    background: "rgb(var(--c-emerald-600) / 0.08)",
                    border: "1px solid rgb(var(--c-emerald-600) / 0.20)",
                    borderRadius: "8px",
                    padding: "9px 12px",
                    color: C.green,
                    fontSize: "12px",
                  }}
                >
                  {successMessage}
                </div>
              )}
              <Field label={t("provider.verification.typeLabel")} required>
                <Select
                  value={form.type}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      type: event.target.value,
                      relatedId: "",
                      credentialKey: "",
                      isPrimary: !primaryLocked,
                    })
                  }
                >
                  <option value="identity">
                    {t("provider.verification.typeIdentity")}
                  </option>
                  <option value="category" disabled={!identityApproved}>
                    {t("provider.verification.typeCategory")}
                  </option>
                </Select>
                {!identityApproved && (
                  <div
                    style={{
                      marginTop: "6px",
                      fontSize: "11.5px",
                      color: C.muted,
                      lineHeight: 1.5,
                    }}
                  >
                    {t("provider.verification.identityFirst")}
                  </div>
                )}
              </Field>
              {form.type === "category" && (
                <Field
                  label={t("provider.verification.categoryLabel")}
                  required
                  hint={t("provider.verification.relatedIdHint")}
                >
                  <Select
                    value={form.relatedId}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        relatedId: event.target.value,
                        credentialKey: "",
                        isPrimary: !primaryLocked,
                      })
                    }
                  >
                    <option value="">
                      {t("provider.verification.selectCategory")}
                    </option>
                    {(categories || []).map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.label || category.title}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              {form.type !== "identity" && credentialOptions.length > 0 && (
                <Field
                  label={t(
                    "provider.verification.credentialLabel",
                    "Credential you are submitting",
                  )}
                  required
                  hint={t(
                    "provider.verification.credentialHint",
                    "Accepted for this category: {credentials}",
                    {
                      credentials: credentialOptions
                        .map((key) => CREDENTIALS[key])
                        .join(" · "),
                    },
                  )}
                >
                  <Select
                    value={form.credentialKey}
                    onChange={(event) =>
                      setForm({ ...form, credentialKey: event.target.value })
                    }
                  >
                    <option value="">
                      {t(
                        "provider.verification.selectCredential",
                        "Select a credential",
                      )}
                    </option>
                    {credentialOptions.map((key) => (
                      <option key={key} value={key}>
                        {CREDENTIALS[key]}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              {form.type === "category" && (
                <div
                  style={{ fontSize: "11.5px", color: C.muted, lineHeight: 1.5 }}
                >
                  {t(
                    "provider.verification.badgesAutomaticNote",
                    "You don't need a separate badge request. We award matching badges automatically when a credential is approved.",
                  )}
                </div>
              )}
              {form.type === "category" && (
                <Field
                  label={t(
                    "provider.verification.categoryRoleLabel",
                    "Category role",
                  )}
                  hint={t(
                    "provider.verification.categoryRoleHint",
                    "Your first category is primary. You can add a second category as secondary.",
                  )}
                >
                  <Select
                    value={form.isPrimary ? "primary" : "secondary"}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        isPrimary: event.target.value === "primary",
                      })
                    }
                  >
                    <option value="primary" disabled={primaryLocked}>
                      {t(
                        "provider.verification.categoryPrimary",
                        "Primary category",
                      )}
                    </option>
                    <option value="secondary">
                      {t(
                        "provider.verification.categorySecondary",
                        "Secondary category",
                      )}
                    </option>
                  </Select>
                </Field>
              )}
              {form.type === "category" && primaryLocked && (
                <div
                  style={{
                    fontSize: "11.5px",
                    color: C.muted,
                    lineHeight: 1.5,
                  }}
                >
                  {t(
                    "provider.verification.primaryTaken",
                    "A primary category is already on record, so this request is submitted as your secondary category.",
                  )}
                </div>
              )}
              <Field
                label={t("provider.verification.document")}
                required
                hint={t("provider.verification.documentHint")}
              >
                <input
                  key={fileKey}
                  className="ga-input"
                  type="file"
                  multiple
                  aria-label={t("provider.verification.documentAria")}
                  accept=".pdf,.jpg,.jpeg,.png,image/jpeg,image/png,application/pdf"
                  onChange={(event) =>
                    setForm({
                      ...form,
                      files: Array.from(event.target.files || []),
                    })
                  }
                />
              </Field>
              {form.files?.length > 0 && (
                <div
                  style={{
                    fontSize: "11.5px",
                    color: C.muted,
                    display: "grid",
                    gap: "3px",
                  }}
                >
                  <strong style={{ color: C.text }}>
                    {t(
                      "provider.verification.selectedCount",
                      "{count} document(s) ready to upload",
                      {
                        count: form.files.length,
                      },
                    )}
                  </strong>
                  {form.files.map((file) => (
                    <span key={`${file.name}-${file.size}`}>
                      {t("provider.verification.selected", {
                        name: file.name,
                        size: Math.round(file.size / 1024),
                      })}
                    </span>
                  ))}
                </div>
              )}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Button type="submit" icon={Upload} loading={submitting}>
                  {existingForType?.status === "adminRequest"
                    ? t("provider.verification.uploadReplacement")
                    : t("provider.verification.submit")}
                </Button>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => {
                    setForm({
                      type: "identity",
                      relatedId: "",
                      credentialKey: "",
                      isPrimary: true,
                      files: [],
                    });
                    setFormError("");
                    setSuccessMessage("");
                    setFileKey((value) => value + 1);
                  }}
                >
                  {t("provider.verification.clear")}
                </Button>
              </div>
            </form>
          </Card>
        </>
      )}
    </div>
  );
}

function SummaryCard({ icon, title, value, hint }) {
  const Icon = icon;
  return (
    <Card style={{ padding: "14px 16px", display: "grid", gap: "7px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <div
          style={{
            width: "30px",
            height: "30px",
            borderRadius: "8px",
            background: C.soft,
            color: C.blue,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon size={15} />
        </div>
        <div style={{ fontSize: "12px", fontWeight: 600 }}>{title}</div>
      </div>
      <div>{value}</div>
      <div style={{ fontSize: "10.5px", color: C.muted }}>{hint}</div>
    </Card>
  );
}

function RequestCard({ request }) {
  const t = useT();
  const { categories } = useMeta();
  const [downloading, setDownloading] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const meta = statusMeta(request.status);
  const StatusIcon = meta.icon;
  const TypeIcon = TYPE_ICON[request.type] || FileText;
  const assets = Array.isArray(request.assets) ? request.assets : [];
  const categoryLabel =
    request.type === "category"
      ? (categories || []).find((category) => category.id === request.relatedId)
          ?.label
      : null;

  const handleDownload = async (asset) => {
    if (!asset?.id) return;
    setDownloading(asset.id);
    setDownloadError("");
    try {
      const blob = await downloadVerificationAsset(request.id, asset.id);
      downloadBlob(blob, asset.label || t("provider.verification.openDocument"));
    } catch (err) {
      setDownloadError(errorText(err, t));
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div
      style={{
        padding: "13px 16px",
        borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
        display: "flex",
        gap: "11px",
        alignItems: "flex-start",
      }}
    >
      <div
        style={{
          width: "34px",
          height: "34px",
          borderRadius: "9px",
          background: C.soft,
          color: C.blue,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <TypeIcon size={16} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            gap: "8px",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <span style={{ fontSize: "12.5px", fontWeight: 600 }}>
            {TYPE_KEY[request.type] ? t(TYPE_KEY[request.type]) : request.type}
          </span>
          {categoryLabel && (
            <span style={{ fontSize: "11px", color: C.muted }}>
              {t("provider.verification.forCategory", {
                category: categoryLabel,
              })}
            </span>
          )}
          {request.credentialKey && (
            <span style={{ fontSize: "11px", color: C.muted }}>
              {CREDENTIALS[request.credentialKey] || request.credentialKey}
            </span>
          )}
          {request.type === "category" &&
            (request.isPrimary === true || request.isPrimary === false) && (
              <Badge tone={request.isPrimary === false ? "gray" : "blue"}>
                {request.isPrimary === false
                  ? t(
                      "provider.verification.categorySecondary",
                      "Secondary category",
                    )
                  : t(
                      "provider.verification.categoryPrimary",
                      "Primary category",
                    )}
              </Badge>
            )}
          <Badge tone={meta.tone}>
            <StatusIcon size={10} /> {t(meta.labelKey)}
          </Badge>
        </div>

        {request.adminNote && (
          <div
            style={{
              marginTop: "6px",
              fontSize: "11.5px",
              color: request.status === "approved" ? C.muted : C.warn,
              background:
                request.status === "approved"
                  ? "transparent"
                  : "rgb(var(--c-amber-600) / 0.07)",
              border:
                request.status === "approved"
                  ? "none"
                  : "1px solid rgb(var(--c-amber-600) / 0.16)",
              borderRadius: "7px",
              padding: request.status === "approved" ? 0 : "6px 9px",
              lineHeight: 1.5,
            }}
          >
            {t("provider.verification.reviewerNote", {
              note: request.adminNote,
            })}
          </div>
        )}

        <div
          style={{
            display: "flex",
            gap: "6px",
            flexWrap: "wrap",
            marginTop: "8px",
          }}
        >
          {assets.length === 0 ? (
            <span style={{ fontSize: "11px", color: C.muted }}>
              {t("provider.verification.noAttachment")}
            </span>
          ) : (
            assets.map((asset, index) => (
              <button
                key={asset.id ?? `${asset.url}-${index}`}
                type="button"
                onClick={() => handleDownload(asset)}
                disabled={downloading === asset.id}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  maxWidth: "260px",
                  minHeight: "36px",
                  padding: "5px 8px",
                  borderRadius: "7px",
                  border: `1px solid ${C.border}`,
                  background: "rgb(var(--paper))",
                  color: C.blue,
                  fontSize: "11px",
                  textAlign: "left",
                  cursor: "pointer",
                }}
                aria-label={t("provider.verification.downloadDocument", "Download document")}
              >
                {downloading === asset.id ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <FileText size={12} />
                )}
                <span
                  style={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {asset.label ||
                    asset.url?.split("/").pop() ||
                    t("provider.verification.openDocument")}
                </span>
                <ExternalLink size={11} />
              </button>
            ))
          )}
        </div>
        {downloadError && (
          <div
            role="alert"
            style={{ fontSize: "11px", color: C.red, marginTop: "6px" }}
          >
            {downloadError}
          </div>
        )}

        {request.status === "adminRequest" && (
          <div style={{ fontSize: "11px", color: C.muted, marginTop: "7px" }}>
            {t("provider.verification.replacementHint")}
          </div>
        )}
      </div>
    </div>
  );
}
