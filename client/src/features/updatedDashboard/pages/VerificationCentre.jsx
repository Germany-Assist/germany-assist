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
} from "lucide-react";
import {
  getVerificationProfile,
  submitVerification,
  updateVerification,
} from "../../../api/providerPortalApi";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Field,
  Input,
  Select,
  EmptyState,
  Loading,
  ErrorBox,
  errorText,
  C,
} from "../ui";

const STATUS = {
  approved: { label: "Approved", tone: "green", icon: CheckCircle2 },
  pending: { label: "Under review", tone: "blue", icon: Clock },
  rejected: { label: "Rejected", tone: "red", icon: AlertCircle },
  adminRequest: { label: "New document requested", tone: "warn", icon: AlertCircle },
};

const TYPE_LABEL = {
  identity: "Identity verification",
  category: "Category verification",
  badge: "Badge verification",
};

const TYPE_ICON = {
  identity: User,
  category: Building2,
  badge: Award,
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;

function statusMeta(status) {
  return STATUS[status] || { label: status || "Unknown", tone: "gray", icon: Clock };
}

function isImageUrl(url = "") {
  return /\.(png|jpe?g|webp|gif)(\?|$)/i.test(url);
}

function latestByType(requests) {
  const map = {};
  requests.forEach((request) => {
    if (!map[request.type]) map[request.type] = request;
  });
  return map;
}

export default function VerificationCentre() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ type: "identity", relatedId: "", file: null });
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
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const latest = useMemo(() => latestByType(requests), [requests]);

  const actionNeeded = useMemo(() => {
    if (requests.length === 0) {
      return "You have not submitted any verification documents yet.";
    }
    if (!latest.identity) {
      return "Identity verification has not been submitted yet.";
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
        ? `A reviewer needs an update: ${notes}`
        : "A reviewer needs an updated document for one of your verification requests.";
    }
    return "";
  }, [requests, latest]);

  const identityStatus = latest.identity ? statusMeta(latest.identity.status) : null;
  const categoryRequests = requests.filter((request) => request.type === "category");
  const badgeRequests = requests.filter((request) => request.type === "badge");

  const existingForType = latest[form.type];

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    if (!form.file) {
      setFormError("Choose a PDF, JPG or PNG document to upload.");
      return;
    }
    if (form.file.size > MAX_FILE_BYTES) {
      setFormError("The file is larger than 5 MB. Please upload a smaller document.");
      return;
    }
    if (form.type !== "identity" && !form.relatedId.trim()) {
      setFormError(
        "Category and badge requests need the related ID. You can leave it empty for identity verification.",
      );
      return;
    }

    const body = new FormData();
    const fieldName = form.file.type.startsWith("image/")
      ? "verificationImage"
      : "verificationDocument";
    body.append(fieldName, form.file);
    body.append("type", form.type);
    if (form.relatedId.trim()) body.append("relatedId", form.relatedId.trim());

    setSubmitting(true);
    try {
      if (existingForType && existingForType.status === "adminRequest") {
        await updateVerification(body);
        setSuccessMessage("Replacement document uploaded. It is back under review.");
      } else {
        await submitVerification(body);
        setSuccessMessage("Verification document submitted. Our team will review it.");
      }
      setForm({ type: form.type, relatedId: "", file: null });
      setFileKey((value) => value + 1);
      await load();
      window.dispatchEvent(new Event("ga:verification-updated"));
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      <PageHeader
        title="Verification Centre"
        subtitle="The documents and statuses below come directly from your verification requests. Nothing is simulated."
      />

      <ErrorBox>{error}</ErrorBox>

      {!error && actionNeeded && (
        <div
          style={{
            display: "flex",
            gap: "10px",
            alignItems: "flex-start",
            background: "rgba(217,119,6,0.07)",
            border: "1px solid rgba(217,119,6,0.20)",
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
              Upload now →
            </a>
          )}
        </div>
      )}

      {loading ? (
        <Loading label="Loading verification requests…" />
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
              title="Identity verification"
              value={
                identityStatus ? (
                  <Badge tone={identityStatus.tone}>{identityStatus.label}</Badge>
                ) : (
                  <Badge tone="gray">Not submitted</Badge>
                )
              }
              hint={
                requests.length === 0
                  ? "No documents on file"
                  : `${requests.filter((request) => request.type === "identity").length} request(s) on record`
              }
            />
            <SummaryCard
              icon={Building2}
              title="Category verification"
              value={
                categoryRequests.length > 0 ? (
                  <Badge tone={statusMeta(categoryRequests[0].status).tone}>
                    {statusMeta(categoryRequests[0].status).label}
                  </Badge>
                ) : (
                  <Badge tone="gray">Not submitted</Badge>
                )
              }
              hint={`${categoryRequests.length} request(s) on record`}
            />
            <SummaryCard
              icon={Award}
              title="Badge verification"
              value={
                badgeRequests.length > 0 ? (
                  <Badge tone={statusMeta(badgeRequests[0].status).tone}>
                    {statusMeta(badgeRequests[0].status).label}
                  </Badge>
                ) : (
                  <Badge tone="gray">Not submitted</Badge>
                )
              }
              hint={`${badgeRequests.length} request(s) on record`}
            />
          </div>

          <Card style={{ marginBottom: "14px" }}>
            <CardHeader
              title="Your verification requests"
              subtitle="Each entry shows the real status returned by the verification service."
              actions={
                <Button variant="secondary" onClick={load}>
                  Refresh
                </Button>
              }
            />
            {requests.length === 0 ? (
              <EmptyState
                title="Nothing submitted yet"
                text="Once you upload an identity document it will appear here with its real review status."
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
            <HelpCircle size={14} color={C.blue} style={{ flexShrink: 0, marginTop: "1px" }} />
            <span>
              Accepted formats: PDF, JPG or PNG · maximum 5 MB. The verification API
              exposes the document label and status but not a separate document type,
              so the label shown below comes from the uploaded asset.
            </span>
          </div>

          <Card id="verification-upload" style={{ scrollMarginTop: "76px" }}>
            <CardHeader
              title={existingForType?.status === "adminRequest" ? "Send a replacement document" : "Submit a verification document"}
              subtitle="Upload identity, category or badge documents. Files are sent as multipart form data."
            />
            <form onSubmit={submit} style={{ padding: "14px 16px", display: "grid", gap: "11px", maxWidth: "560px" }}>
              <ErrorBox>{formError}</ErrorBox>
              {successMessage && (
                <div
                  style={{
                    background: "rgba(5,150,105,0.08)",
                    border: "1px solid rgba(5,150,105,0.20)",
                    borderRadius: "8px",
                    padding: "9px 12px",
                    color: C.green,
                    fontSize: "12px",
                  }}
                >
                  {successMessage}
                </div>
              )}
              <Field label="Verification type" required>
                <Select
                  value={form.type}
                  onChange={(event) =>
                    setForm({ ...form, type: event.target.value, relatedId: "" })
                  }
                >
                  <option value="identity">Identity verification</option>
                  <option value="category">Category verification</option>
                  <option value="badge">Badge verification</option>
                </Select>
              </Field>
              {form.type !== "identity" && (
                <Field
                  label="Related category / badge ID"
                  required
                  hint="Use the ID shown for the category or badge you are verifying. Category requests require an approved identity request first."
                >
                  <Input
                    value={form.relatedId}
                    onChange={(event) => setForm({ ...form, relatedId: event.target.value })}
                    placeholder="Paste the related ID"
                  />
                </Field>
              )}
              <Field
                label="Document"
                required
                hint="PDF, JPG or PNG · maximum 5 MB."
              >
                <input
                  key={fileKey}
                  className="ga-input"
                  type="file"
                  aria-label="Verification document"
                  accept=".pdf,.jpg,.jpeg,.png,image/jpeg,image/png,application/pdf"
                  onChange={(event) =>
                    setForm({ ...form, file: event.target.files?.[0] || null })
                  }
                />
              </Field>
              {form.file && (
                <div style={{ fontSize: "11.5px", color: C.muted }}>
                  Selected: <strong style={{ color: C.text }}>{form.file.name}</strong>{" "}
                  ({Math.round(form.file.size / 1024)} KB)
                </div>
              )}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Button type="submit" icon={Upload} loading={submitting}>
                  {existingForType?.status === "adminRequest"
                    ? "Upload replacement"
                    : "Submit for review"}
                </Button>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => {
                    setForm({ type: "identity", relatedId: "", file: null });
                    setFormError("");
                    setSuccessMessage("");
                    setFileKey((value) => value + 1);
                  }}
                >
                  Clear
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
  const meta = statusMeta(request.status);
  const StatusIcon = meta.icon;
  const TypeIcon = TYPE_ICON[request.type] || FileText;
  const assets = Array.isArray(request.assets) ? request.assets : [];

  return (
    <div
      style={{
        padding: "13px 16px",
        borderBottom: `1px solid rgba(2,76,238,0.06)`,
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
        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: "12.5px", fontWeight: 600 }}>
            {TYPE_LABEL[request.type] || request.type}
          </span>
          <Badge tone={meta.tone}>
            <StatusIcon size={10} /> {meta.label}
          </Badge>
        </div>

        {request.adminNote && (
          <div
            style={{
              marginTop: "6px",
              fontSize: "11.5px",
              color: request.status === "approved" ? C.muted : C.warn,
              background:
                request.status === "approved" ? "transparent" : "rgba(217,119,6,0.07)",
              border:
                request.status === "approved" ? "none" : "1px solid rgba(217,119,6,0.16)",
              borderRadius: "7px",
              padding: request.status === "approved" ? 0 : "6px 9px",
              lineHeight: 1.5,
            }}
          >
            Reviewer note: {request.adminNote}
          </div>
        )}

        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "8px" }}>
          {assets.length === 0 ? (
            <span style={{ fontSize: "11px", color: C.muted }}>
              No document is attached to this request.
            </span>
          ) : (
            assets.map((asset, index) => (
              <a
                key={`${asset.url}-${index}`}
                href={asset.url}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  maxWidth: "260px",
                  padding: "5px 8px",
                  borderRadius: "7px",
                  border: `1px solid ${C.border}`,
                  background: "#fff",
                  color: C.blue,
                  fontSize: "11px",
                  textDecoration: "none",
                }}
              >
                {isImageUrl(asset.url) ? (
                  <img
                    src={asset.url}
                    alt={asset.label || "Verification document"}
                    style={{ width: "24px", height: "24px", objectFit: "cover", borderRadius: "4px" }}
                  />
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
                  {asset.label || asset.url?.split("/").pop() || "Open document"}
                </span>
                <ExternalLink size={11} />
              </a>
            ))
          )}
        </div>

        {request.status === "adminRequest" && (
          <div style={{ fontSize: "11px", color: C.muted, marginTop: "7px" }}>
            Upload the requested replacement in the form below.
          </div>
        )}
      </div>
    </div>
  );
}
