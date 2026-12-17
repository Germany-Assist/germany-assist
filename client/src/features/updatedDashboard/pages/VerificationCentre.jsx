import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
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
  getMyProviderProfile,
  getVerificationMeta,
  getVerificationProfile,
  submitVerification,
  updateVerification,
} from "../../../api/providerPortalApi";
import { getAllServices } from "../../../api/serviceProviderApis";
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
  useFieldProps,
  C,
  TYPE_SCALE,
} from "../ui";
import {
  deriveProviderEligibility,
  summarizeCategoryRequests,
} from "../providerOnboarding";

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

// The server exposes the credential catalogue and category gates through
// /verification-requests/provider/meta. This key-only list is a last-resort
// fallback for an older API or offline mock so the form still works; labels
// always come from the shared i18n dictionary (or the server catalogue).
const FALLBACK_CREDENTIAL_KEYS = [
  "teaching_certificate",
  "examiner_certification",
  "germanistics_degree",
  "exam_center_accreditation",
  "coaching_credentials",
  "coaching_case_studies",
  "sworn_translator_appointment",
  "translation_degree",
  "recruitment_license",
  "recruitment_track_record",
  "visa_legal_license",
  "visa_success_documents",
  "recognition_cases",
  "recognition_business_registration",
  "relocation_residency_proof",
  "relocation_experience",
  "admission_placements",
  "admission_language_proof",
];

const STATUS_ORDER = ["approved", "pending", "adminRequest", "rejected"];

function credentialLabel(t, key, serverLabel) {
  if (!key) return "";
  return t(
    `provider.verification.credentialNames.${key}`,
    serverLabel || String(key).replace(/_/g, " "),
  );
}

function requestTimestamp(request) {
  const value = request?.updatedAt || request?.createdAt;
  const time = value ? new Date(value).getTime() : 0;
  return Number.isNaN(time) ? 0 : time;
}

function credentialTargetKey(request) {
  return `${request?.credentialKey || ""}`;
}

function latestTargets(requests = []) {
  const sorted = [...requests].sort(
    (a, b) => requestTimestamp(b) - requestTimestamp(a),
  );
  const latest = new Map();
  sorted.forEach((request) => {
    const key = `${request.type}::${request.type === "category" ? String(request.relatedId || "") : ""}::${request.credentialKey || ""}`;
    if (!latest.has(key)) latest.set(key, request);
  });
  return [...latest.values()];
}

function countStatuses(requests = []) {
  return requests.reduce((counts, request) => {
    const status = request?.status || "unknown";
    counts[status] = (counts[status] || 0) + 1;
    return counts;
  }, {});
}

function normalizeVerificationMeta(raw) {
  const payload =
    raw?.data && !Array.isArray(raw.data) ? raw.data : raw || {};
  return {
    credentials: Array.isArray(payload.credentials) ? payload.credentials : [],
    categories: Array.isArray(payload.categories) ? payload.categories : [],
  };
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;

const CP1252_BYTES = {
  "€": 0x80, "‚": 0x82, "ƒ": 0x83, "„": 0x84, "…": 0x85, "†": 0x86,
  "‡": 0x87, "ˆ": 0x88, "‰": 0x89, "Š": 0x8a, "‹": 0x8b, "Œ": 0x8c,
  "Ž": 0x8e, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95,
  "–": 0x96, "—": 0x97, "˜": 0x98, "™": 0x99, "š": 0x9a, "›": 0x9b,
  "œ": 0x9c, "ž": 0x9e, "Ÿ": 0x9f,
};

function cleanFilename(name) {
  let text = String(name || "");
  try {
    text = text.normalize("NFC");
  } catch {
    // Older engines keep the raw name.
  }
  if (/[ÃÂâ]/.test(text)) {
    try {
      const bytes = [];
      let convertible = true;
      for (const char of Array.from(text)) {
        const code = CP1252_BYTES[char] ?? char.codePointAt(0);
        if (code === null || code > 255) {
          convertible = false;
          break;
        }
        bytes.push(code);
      }
      if (convertible) {
        const decoded = new TextDecoder("utf-8", { fatal: false }).decode(
          Uint8Array.from(bytes),
        );
        if (!decoded.includes("\uFFFD")) text = decoded;
      }
    } catch {
      // Keep the normalised name when decoding is not possible.
    }
  }
  return text.replace(/[\\/]/g, "_").trim() || "document";
}

function FileDrop({ fileKey, multiple = true, accept, onChange, ariaLabel, t }) {
  const fieldProps = useFieldProps();
  return (
    <div className="ga-file-zone">
      <input
        key={fileKey}
        {...fieldProps}
        type="file"
        multiple={multiple}
        accept={accept}
        aria-label={ariaLabel}
        onChange={onChange}
      />
      <Upload size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span style={{ display: "grid", gap: "2px", minWidth: 0 }}>
        <span style={{ fontSize: "13px", fontWeight: 600, color: C.text }}>
          {ariaLabel}
        </span>
        <span style={{ fontSize: "12px", color: C.muted, lineHeight: 1.4 }}>
          {t("provider.verification.uploadDropHint", "Up to 10 files · maximum 5 MB each")}
        </span>
      </span>
    </div>
  );
}

function statusMeta(status) {
  return (
    STATUS[status] || {
      labelKey: status || "provider.status.unknown",
      tone: "gray",
      icon: Clock,
    }
  );
}

export default function VerificationCentre() {
  const t = useT();
  const { categories } = useMeta();
  const [requests, setRequests] = useState([]);
  const [verificationMeta, setVerificationMeta] = useState({
    credentials: [],
    categories: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [provider, setProvider] = useState(null);
  const [servicesData, setServicesData] = useState(null);
  const [servicesLoaded, setServicesLoaded] = useState(false);
  const [form, setForm] = useState({
    type: "identity",
    relatedId: "",
    credentialKey: "",
    files: [],
  });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [fileKey, setFileKey] = useState(0);
  const loadRequestRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    setLoading(true);
    setError("");
    try {
      const [profileResult, metaResult, providerResult, servicesResult] =
        await Promise.allSettled([
          getVerificationProfile(),
          getVerificationMeta(),
          getMyProviderProfile(),
          getAllServices({ limit: 1, page: 1 }),
        ]);
      if (requestId !== loadRequestRef.current) return;
      if (profileResult.status === "rejected") {
        throw profileResult.reason;
      }
      const data = profileResult.value;
      setRequests(Array.isArray(data?.data) ? data.data : []);
      setProvider(
        providerResult.status === "fulfilled" ? providerResult.value || null : null,
      );
      if (servicesResult.status === "fulfilled") {
        setServicesData(servicesResult.value || null);
        setServicesLoaded(true);
      } else {
        setServicesData(null);
        setServicesLoaded(false);
      }
      if (metaResult.status === "fulfilled") {
        setVerificationMeta(normalizeVerificationMeta(metaResult.value));
      }
    } catch (err) {
      if (requestId !== loadRequestRef.current) return;
      setError(errorText(err, t));
    } finally {
      if (requestId === loadRequestRef.current) setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const latest = useMemo(() => latestTargets(requests), [requests]);
  const categoryRequests = useMemo(
    () => requests.filter((request) => request.type === "category"),
    [requests],
  );
  const latestIdentity = useMemo(
    () => latest.find((request) => request.type === "identity") || null,
    [latest],
  );
  const eligibility = useMemo(
    () => deriveProviderEligibility({ provider, verificationRequests: requests }),
    [provider, requests],
  );
  const categorySummary = useMemo(
    () => summarizeCategoryRequests(requests),
    [requests],
  );
  const hasLiveService = useMemo(() => {
    if (!servicesLoaded || !servicesData) return false;
    const counts = servicesData?.counts || {};
    const rows = Array.isArray(servicesData?.data)
      ? servicesData.data
      : Array.isArray(servicesData)
        ? servicesData
        : [];
    return (
      (Number(counts.approved) || 0) > 0 ||
      (Number(counts.paused) || 0) > 0 ||
      rows.some((service) => service?.status === "approved")
    );
  }, [servicesData, servicesLoaded]);
  const identityCanSubmit =
    !latestIdentity || String(latestIdentity.status || "") !== "approved";
  const categoryCanSubmit = useMemo(() => {
    const gates = verificationMeta.categories || [];
    if (gates.length === 0) {
      if (categoryRequests.length > 0) {
        return categoryRequests.some(
          (request) => !["pending", "approved"].includes(request.status),
        );
      }
      return (categories || []).length > 0;
    }
    return gates.some((gate) => {
      const matchedCategory = (categories || []).find(
        (category) =>
          String(category.id) === String(gate.categoryId) ||
          (category.title && category.title === gate.title),
      );
      const relatedId = String(gate.categoryId || matchedCategory?.id || "");
      const credentials =
        Array.isArray(gate.credentials) && gate.credentials.length > 0
          ? gate.credentials
          : [""];
      return credentials.some((credentialKey) => {
        const latestForCredential = latest.find(
          (request) =>
            request.type === "category" &&
            String(request.relatedId || "") === relatedId &&
            (request.credentialKey || "") === credentialKey,
        );
        return (
          !latestForCredential ||
          !["pending", "approved"].includes(latestForCredential.status)
        );
      });
    });
  }, [
    verificationMeta.categories,
    categories,
    categoryRequests,
    latest,
  ]);
  const typeOptions = useMemo(() => {
    const options = [];
    if (identityCanSubmit) {
      options.push({
        value: "identity",
        labelKey: "provider.verification.typeIdentity",
      });
    }
    if (categoryCanSubmit) {
      options.push({
        value: "category",
        labelKey: "provider.verification.typeCategory",
      });
    }
    return options;
  }, [identityCanSubmit, categoryCanSubmit]);
  const typeValues = typeOptions.map((option) => option.value).join(",");
  useEffect(() => {
    if (loading) return;
    if (!typeValues) return;
    if (!typeValues.split(",").includes(form.type)) {
      setForm((current) => ({
        ...current,
        type: typeValues.split(",")[0],
        relatedId: "",
        credentialKey: "",
        files: [],
      }));
      setFileKey((value) => value + 1);
    }
  }, [loading, typeValues, form.type]);

  const credentialLabelsByKey = useMemo(
    () =>
      new Map(
        verificationMeta.credentials.map((credential) => [
          credential.key,
          credential.label,
        ]),
      ),
    [verificationMeta.credentials],
  );

  const actionNeeded = useMemo(() => {
    if (requests.length === 0) {
      return t("provider.verification.noneSubmitted");
    }
    if (!latestIdentity) {
      return t("provider.verification.identityMissing");
    }
    const flagged = latest.filter((request) =>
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
  }, [requests, latest, latestIdentity, t]);

  const identityStatus = latestIdentity
    ? statusMeta(latestIdentity.status)
    : null;
  const identityRequests = useMemo(
    () => requests.filter((request) => request.type === "identity"),
    [requests],
  );
  const badgeRequests = useMemo(
    () => requests.filter((request) => request.type === "badge"),
    [requests],
  );

  const categoryGroups = useMemo(() => {
    const groups = new Map();
    const sorted = [...categoryRequests].sort(
      (a, b) => requestTimestamp(b) - requestTimestamp(a),
    );
    sorted.forEach((request) => {
      const key = String(request.relatedId || "");
      if (!groups.has(key)) {
        groups.set(key, {
          relatedId: request.relatedId,
          category: (categories || []).find(
            (category) => String(category.id) === key,
          ),
          requests: [],
          latestByKey: new Map(),
          latestOrder: [],
        });
      }
      const group = groups.get(key);
      group.requests.push(request);
      const credentialKey = credentialTargetKey(request);
      if (!group.latestByKey.has(credentialKey)) {
        group.latestByKey.set(credentialKey, request);
        group.latestOrder.push(credentialKey);
      }
    });
    return [...groups.values()].map((group) => {
      const latestRows = group.latestOrder.map((key) =>
        group.latestByKey.get(key),
      );
      const latestIds = new Set(latestRows.map((row) => row.id));
      return {
        ...group,
        latestRows,
        historyRows: group.requests.filter((row) => !latestIds.has(row.id)),
      };
    });
  }, [categoryRequests, categories]);

  const latestCategoryRequests = useMemo(
    () => categoryGroups.flatMap((group) => group.latestRows),
    [categoryGroups],
  );
  const categoryStatusCounts = useMemo(
    () => countStatuses(latestCategoryRequests),
    [latestCategoryRequests],
  );

  const matchesFormTarget = (request) => {
    if (request.type !== form.type) return false;
    if (form.type === "identity") return true;
    if (String(request.relatedId || "") !== String(form.relatedId || "")) {
      return false;
    }
    if (form.credentialKey) {
      return (request.credentialKey || "") === form.credentialKey;
    }
    return !request.credentialKey;
  };
  const matchingRequests = useMemo(
    () =>
      requests
        .filter(matchesFormTarget)
        .sort((a, b) => requestTimestamp(b) - requestTimestamp(a)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [requests, form.type, form.relatedId, form.credentialKey],
  );
  const blockingRequest =
    matchingRequests.find((request) =>
      ["pending", "approved"].includes(request.status),
    ) || null;
  const legacyAdminRequest =
    form.type === "category" && form.credentialKey
      ? requests
          .filter(
            (request) =>
              request.type === "category" &&
              String(request.relatedId || "") === String(form.relatedId || "") &&
              !request.credentialKey &&
              request.status === "adminRequest",
          )
          .sort((a, b) => requestTimestamp(b) - requestTimestamp(a))[0] || null
      : null;
  const resubmitTarget =
    matchingRequests.find((request) => request.status === "adminRequest") ||
    (form.credentialKey && matchingRequests.length === 0
      ? legacyAdminRequest
      : null);

  const selectedCategory = (categories || []).find(
    (category) => String(category.id) === String(form.relatedId),
  );
  const selectedGate = useMemo(() => {
    if (!selectedCategory && !form.relatedId) return null;
    return (
      verificationMeta.categories.find(
        (gate) =>
          (selectedCategory?.title &&
            String(gate.title) === String(selectedCategory.title)) ||
          (form.relatedId && String(gate.categoryId) === String(form.relatedId)),
      ) || null
    );
  }, [verificationMeta.categories, selectedCategory, form.relatedId]);
  const metaCredentialKeys = useMemo(() => {
    const keys = verificationMeta.credentials
      .map((credential) => credential.key)
      .filter(Boolean);
    return keys.length > 0 ? keys : FALLBACK_CREDENTIAL_KEYS;
  }, [verificationMeta.credentials]);
  // Category credentials are the only submission: approving one awards the
  // matching qualification badge automatically, so there is no badge form.
  const credentialOptions =
    form.type === "category" && selectedCategory
      ? selectedGate?.credentials?.length
        ? selectedGate.credentials
        : metaCredentialKeys
      : [];

  const scrollToUploadSection = useCallback(({ focus = false } = {}) => {
    window.setTimeout(() => {
      const section = document.getElementById("verification-upload");
      if (!section) return;
      const prefersReducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      section.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
      if (!focus) return;
      const focusTarget =
        section.querySelector("select, input, button, [tabindex]") || section;
      focusTarget?.focus?.({ preventScroll: true });
    }, 0);
  }, []);

  const openForm = useCallback(
    (type) => {
      setFormError("");
      setSuccessMessage("");
      setForm({
        type: type === "category" ? "category" : "identity",
        relatedId: "",
        credentialKey: "",
        files: [],
      });
      setFileKey((value) => value + 1);
      scrollToUploadSection({ focus: true });
    },
    [scrollToUploadSection],
  );

  const reselectRequest = (request) => {
    setFormError("");
    setSuccessMessage("");
    setForm({
      type: request.type === "category" ? "category" : "identity",
      relatedId: request.type === "category" ? request.relatedId || "" : "",
      credentialKey: request.credentialKey || "",
      files: [],
    });
    setFileKey((value) => value + 1);
    scrollToUploadSection();
  };

  const onboardingCallout = useMemo(() => {
    if (loading || error || !servicesLoaded || hasLiveService) return null;

    const latestId = eligibility.latestIdentity;
    const latestIdStatus = String(latestId?.status || "");
    const categoryCount = categorySummary.requests.length;
    const categoryState = categorySummary.state;
    const identityApproved = eligibility.identityApproved;

    if (requests.length === 0) {
      return {
        icon: ShieldCheck,
        tone: C.blue,
        title: t("provider.verification.onboarding.startTitle"),
        body: t("provider.verification.onboarding.startBody"),
        action: {
          label: t("provider.verification.onboarding.startCta"),
          onClick: () => openForm("identity"),
        },
      };
    }

    if (latestIdStatus === "pending" && categoryCount === 0) {
      return {
        icon: Clock,
        tone: C.blue,
        title: t("provider.verification.onboarding.identityPendingTitle"),
        body: t("provider.verification.onboarding.identityPendingBody"),
        action: {
          label: t("provider.verification.onboarding.identityPendingCta"),
          onClick: () => openForm("category"),
        },
      };
    }

    if (latestIdStatus === "adminRequest" || latestIdStatus === "rejected") {
      const note = String(latestId?.adminNote || "").trim();
      return {
        icon: AlertCircle,
        tone: C.warn,
        title: t("provider.verification.onboarding.identityActionTitle"),
        body: t("provider.verification.onboarding.identityActionBody"),
        note: note
          ? t("provider.onboarding.reviewerNote", { note })
          : "",
      };
    }

    if (!identityApproved) return null;

    const hasApprovedCategory = eligibility.approvedCategories.length > 0;
    if (!hasApprovedCategory) {
      if (categoryState === "pending" || categoryState === "mixed") {
        return {
          icon: Clock,
          tone: C.blue,
          title: t("provider.verification.onboarding.identityApprovedTitle"),
          body: t("provider.verification.onboarding.categoryPending"),
        };
      }
      if (categoryState === "action_needed") {
        const note = String(categorySummary.note || "").trim();
        return {
          icon: AlertCircle,
          tone: C.warn,
          title: t("provider.verification.onboarding.categoryActionTitle"),
          body: t("provider.verification.onboarding.categoryActionBody"),
          note: note
            ? t("provider.onboarding.reviewerNote", { note })
            : "",
        };
      }
      return {
        icon: ShieldCheck,
        tone: C.blue,
        title: t("provider.verification.onboarding.identityApprovedTitle"),
        body: t("provider.verification.onboarding.identityApprovedBody"),
        action: {
          label: t("provider.verification.onboarding.identityApprovedCta"),
          onClick: () => openForm("category"),
        },
      };
    }

    if (!eligibility.canCreateService) return null;
    return {
      icon: CheckCircle2,
      tone: C.green,
      title: t("provider.verification.onboarding.categoryApprovedTitle"),
      body: t("provider.verification.onboarding.categoryApprovedBody"),
      action: {
        label: t("provider.verification.onboarding.categoryApprovedCta"),
        to: "/dashboard/services/new",
      },
    };
  }, [
    loading,
    error,
    servicesLoaded,
    hasLiveService,
    eligibility,
    categorySummary,
    requests.length,
    openForm,
    t,
  ]);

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
    if (form.type === "category" && !form.credentialKey) {
      setFormError(
        t(
          "provider.verification.credentialRequired",
          "Select which credential you are submitting for this category.",
        ),
      );
      return;
    }
    if (blockingRequest) {
      setFormError(
        blockingRequest.status === "approved"
          ? t(
              "provider.verification.alreadyApproved",
              "This verification is already approved. You do not need to submit it again.",
            )
          : t(
              "provider.verification.alreadyPending",
              "This verification is already under review. Wait for the reviewer before sending it again.",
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

    setSubmitting(true);
    try {
      if (resubmitTarget) {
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

  const approvedBlocked = blockingRequest?.status === "approved";
  const showForm = typeOptions.length > 0 && !approvedBlocked;
  const allCurrentApproved =
    latest.length > 0 &&
    latest.every((request) => String(request?.status || "") === "approved") &&
    typeOptions.length === 0;
  const showStatusSummary =
    !loading && !error && typeOptions.length === 0;
  const CalloutIcon = onboardingCallout?.icon;

  return (
    <div className="ga-page-enter">
      <PageHeader
        title={t("provider.nav.verificationCentre")}
        subtitle={t(
          "provider.verification.subtitle",
          "Review your verification requests and submit identity or category documents.",
        )}
      />

      {onboardingCallout && (
        <section
          aria-labelledby="verification-onboarding-title"
          style={{ marginBottom: "16px" }}
        >
          <Card
            style={{
              padding: "14px 16px",
              background: "rgb(var(--paper-subtle))",
              border: `1px solid ${C.border}`,
            }}
          >
            <div
              style={{
                display: "flex",
                gap: "12px",
                alignItems: "flex-start",
                justifyContent: "space-between",
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  display: "flex",
                  gap: "11px",
                  alignItems: "flex-start",
                  flex: "1 1 260px",
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "9px",
                    background: C.white,
                    border: `1px solid ${C.border}`,
                    color: onboardingCallout.tone,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {CalloutIcon && (
                    <CalloutIcon size={16} aria-hidden="true" />
                  )}
                </div>
                <div style={{ minWidth: 0 }}>
                  <h2
                    id="verification-onboarding-title"
                    style={{
                      margin: 0,
                      fontSize: "15px",
                      fontWeight: 700,
                      color: C.text,
                      lineHeight: 1.35,
                    }}
                  >
                    {onboardingCallout.title}
                  </h2>
                  <p
                    style={{
                      margin: "3px 0 0",
                      fontSize: `${TYPE_SCALE.body}px`,
                      color: C.muted,
                      lineHeight: TYPE_SCALE.lineHeight,
                    }}
                  >
                    {onboardingCallout.body}
                  </p>
                  {onboardingCallout.note && (
                    <p
                      style={{
                        margin: "7px 0 0",
                        padding: "7px 10px",
                        borderRadius: "7px",
                        background: "rgb(var(--c-amber-50))",
                        border: "1px solid rgb(var(--c-amber-200))",
                        color: "rgb(var(--c-amber-800))",
                        fontSize: `${TYPE_SCALE.meta}px`,
                        lineHeight: TYPE_SCALE.lineHeight,
                      }}
                    >
                      {onboardingCallout.note}
                    </p>
                  )}
                </div>
              </div>
              {onboardingCallout.action && (
                <div
                  style={{
                    flexShrink: 0,
                    alignSelf: "center",
                    maxWidth: "100%",
                  }}
                >
                  {onboardingCallout.action.to ? (
                    <Button
                      to={onboardingCallout.action.to}
                      style={{ whiteSpace: "normal", textAlign: "center" }}
                    >
                      {onboardingCallout.action.label}
                    </Button>
                  ) : (
                    <Button
                      onClick={onboardingCallout.action.onClick}
                      style={{ whiteSpace: "normal", textAlign: "center" }}
                    >
                      {onboardingCallout.action.label}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </Card>
        </section>
      )}

      <ErrorBox>{error}</ErrorBox>

      {!error && actionNeeded && (
        <div
          style={{
            display: "flex",
            gap: "10px",
            alignItems: "flex-start",
            background: "rgb(var(--c-amber-50))",
            border: "1px solid rgb(var(--c-amber-200))",
            borderRadius: "10px",
            padding: "11px 14px",
            marginBottom: "16px",
            color: "rgb(var(--c-amber-800))",
            fontSize: "12.5px",
            lineHeight: 1.5,
          }}
        >
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: "1px" }} />
          <div style={{ flex: 1 }}>{actionNeeded}</div>
          {requests.length === 0 && (
            <a
              href="#verification-upload"
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5"
              style={{
                color: "rgb(var(--c-amber-800))",
                fontWeight: 600,
                whiteSpace: "nowrap",
              }}
            >
              {t("provider.verification.uploadNow", "Upload now")}
              <ArrowRight
                size={14}
                className="rtl:rotate-180"
                aria-hidden="true"
              />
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
              {showStatusSummary && (
                <div
                  role="status"
                  style={{
                    display: "flex",
                    gap: "10px",
                    alignItems: "flex-start",
                    background: allCurrentApproved
                      ? "rgb(var(--c-emerald-50))"
                      : "rgb(var(--paper-subtle))",
                    border: `1px solid ${
                      allCurrentApproved
                        ? "rgb(var(--c-emerald-200))"
                        : C.border
                    }`,
                    borderRadius: "10px",
                    padding: "11px 14px",
                    marginBottom: "16px",
                    color: allCurrentApproved ? C.green : C.muted,
                    fontSize: "13px",
                    lineHeight: 1.5,
                  }}
                >
                  {allCurrentApproved ? (
                    <CheckCircle2
                      size={16}
                      aria-hidden="true"
                      style={{ flexShrink: 0, marginTop: "1px" }}
                    />
                  ) : (
                    <Clock
                      size={16}
                      aria-hidden="true"
                      style={{ flexShrink: 0, marginTop: "1px" }}
                    />
                  )}
                  <span>
                    {allCurrentApproved
                      ? t(
                          "provider.verification.approvedSummary",
                          "This verification is approved and on record. There is nothing to resubmit.",
                        )
                      : t(
                          "provider.verification.noFurtherTypes",
                          "All available verification types are approved or under review.",
                        )}
                  </span>
                </div>
              )}

              <div
                className="ga-grid-2"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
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
                    latestCategoryRequests.length > 0 ? (
                      <StatusCounts counts={categoryStatusCounts} t={t} />
                    ) : (
                      <Badge tone="gray">
                        {t("provider.status.notSubmitted")}
                      </Badge>
                    )
                  }
                  hint={t(
                    "provider.verification.credentialsOnRecord",
                    "Credentials on record: {count} · Requests on record: {requests}",
                    {
                      count: latestCategoryRequests.length,
                      requests: categoryRequests.length,
                    },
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
                    {identityRequests.length > 0 && (
                      <div>
                        {identityRequests.map((request) => (
                          <RequestCard
                            key={request.id}
                            request={request}
                            credentialLabelText={credentialLabel(
                              t,
                              request.credentialKey,
                              credentialLabelsByKey.get(request.credentialKey),
                            )}
                            onReselect={reselectRequest}
                          />
                        ))}
                      </div>
                    )}
                    {categoryGroups.map((group) => {
                      const categoryTitle =
                        group.category?.label ||
                        group.category?.title ||
                        t("provider.verification.typeCategory");
                      const groupCounts = countStatuses(group.latestRows);
                      return (
                        <div
                          key={`category-${group.relatedId || "unknown"}`}
                          style={{
                            borderTop:
                              identityRequests.length > 0
                                ? `1px solid rgb(var(--paper-line))`
                                : undefined,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              alignItems: "center",
                              gap: "8px",
                              padding: "11px 16px 6px",
                              background: "rgb(var(--paper-subtle))",
                            }}
                          >
                            <Building2
                              size={14}
                              color={C.blue}
                              aria-hidden="true"
                            />
                            <strong
                              style={{ fontSize: "12px", color: C.text }}
                            >
                              {categoryTitle}
                            </strong>
                            <StatusCounts counts={groupCounts} t={t} compact />
                          </div>
                          {group.latestRows.map((request) => (
                            <RequestCard
                              key={request.id}
                              request={request}
                              hideCategory
                              credentialLabelText={credentialLabel(
                                t,
                                request.credentialKey,
                                credentialLabelsByKey.get(
                                  request.credentialKey,
                                ),
                              )}
                              onReselect={reselectRequest}
                            />
                          ))}
                          {group.historyRows.length > 0 && (
                            <details
                              style={{
                                padding: "0 16px 10px",
                                fontSize: "12px",
                                color: C.muted,
                              }}
                            >
                              <summary
                                style={{
                                  cursor: "pointer",
                                  minHeight: "44px",
                                  display: "flex",
                                  alignItems: "center",
                                  fontWeight: 600,
                                }}
                              >
                                {t(
                                  "provider.verification.earlierRequests",
                                  "Earlier requests ({count})",
                                  { count: group.historyRows.length },
                                )}
                              </summary>
                              <div
                                style={{
                                  border: `1px solid ${C.border}`,
                                  borderRadius: "9px",
                                  overflow: "hidden",
                                }}
                              >
                                {group.historyRows.map((request) => (
                                  <RequestCard
                                    key={request.id}
                                    request={request}
                                    hideCategory
                                    credentialLabelText={credentialLabel(
                                      t,
                                      request.credentialKey,
                                      credentialLabelsByKey.get(
                                        request.credentialKey,
                                      ),
                                    )}
                                    onReselect={reselectRequest}
                                  />
                                ))}
                              </div>
                            </details>
                          )}
                        </div>
                      );
                    })}
                    {badgeRequests.length > 0 && (
                      <div
                        style={{
                          borderTop:
                            identityRequests.length > 0 ||
                            categoryGroups.length > 0
                              ? `1px solid rgb(var(--paper-line))`
                              : undefined,
                        }}
                      >
                        {badgeRequests.map((request) => (
                          <RequestCard
                            key={request.id}
                            request={request}
                            credentialLabelText={credentialLabel(
                              t,
                              request.credentialKey,
                              credentialLabelsByKey.get(request.credentialKey),
                            )}
                            onReselect={reselectRequest}
                          />
                        ))}
                      </div>
                    )}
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
              background: C.white,
              border: `1px solid ${C.border}`,
              borderRadius: "9px",
              padding: "10px 12px",
              marginBottom: "14px",
              fontSize: "12px",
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

          {showForm ? (
            <Card
              id="verification-upload"
              tabIndex={-1}
              style={{ scrollMarginTop: "76px", outline: "none" }}
            >
              <CardHeader
                title={
                  resubmitTarget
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
              {blockingRequest && (
                <div
                  role="status"
                  style={{
                    background: C.light,
                    border: `1px solid ${C.border}`,
                    borderRadius: "8px",
                    padding: "9px 12px",
                    color: C.muted,
                    fontSize: "12px",
                    lineHeight: 1.5,
                  }}
                >
                  {blockingRequest.status === "approved"
                    ? t(
                        "provider.verification.alreadyApproved",
                        "This verification is already approved. You do not need to submit it again.",
                      )
                    : t(
                        "provider.verification.alreadyPending",
                        "This verification is already under review. Wait for the reviewer before sending it again.",
                      )}
                </div>
              )}
              {successMessage && (
                <div
                  role="status"
                  style={{
                    background: "rgb(var(--c-emerald-50))",
                    border: "1px solid rgb(var(--c-emerald-200))",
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
                  onChange={(event) => {
                    setForm({
                      ...form,
                      type: event.target.value,
                      relatedId: "",
                      credentialKey: "",
                      files: [],
                    });
                    setFormError("");
                    setFileKey((value) => value + 1);
                  }}
                >
                  {typeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </option>
                  ))}
                </Select>
                <div
                  style={{
                    marginTop: "6px",
                    fontSize: "12px",
                    color: C.muted,
                    lineHeight: 1.5,
                  }}
                >
                  {t("provider.verification.identityApprovalNote")}
                </div>
                {form.type === "identity" &&
                  provider?.type !== "freelancer" && (
                    <div
                      style={{
                        marginTop: "4px",
                        fontSize: "12px",
                        color: C.muted,
                        lineHeight: 1.5,
                      }}
                    >
                      {t("provider.verification.identityCompanyHint")}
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
                        .map((key) =>
                          credentialLabel(
                            t,
                            key,
                            credentialLabelsByKey.get(key),
                          ),
                        )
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
                        {credentialLabel(
                          t,
                          key,
                          credentialLabelsByKey.get(key),
                        )}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              {form.type === "category" && (
                <div
                  style={{ fontSize: "12px", color: C.muted, lineHeight: 1.5 }}
                >
                  {t(
                    "provider.verification.badgesAutomaticNote",
                    "You don't need a separate badge request. We award matching badges automatically when a credential is approved.",
                  )}
                </div>
              )}
              <Field
                label={t("provider.verification.document")}
                required
                hint={t("provider.verification.documentHint")}
              >
                <FileDrop
                  fileKey={fileKey}
                  t={t}
                  ariaLabel={t(
                    "provider.verification.uploadCta",
                    "Choose PDF, JPG or PNG files",
                  )}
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
                    fontSize: "12px",
                    color: C.muted,
                    display: "grid",
                    gap: "3px",
                  }}
                >
                  <strong style={{ color: C.text }}>
                    {t(
                      "provider.verification.selectedCount",
                      "Documents ready to upload: {count}",
                      {
                        count: form.files.length,
                      },
                    )}
                  </strong>
                  {form.files.map((file, index) => (
                    <span key={`${file.name}-${file.size}-${index}`}>
                      {t("provider.verification.selected", {
                        name: cleanFilename(file.name),
                        size: Math.round(file.size / 1024),
                      })}
                    </span>
                  ))}
                </div>
              )}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Button
                  type="submit"
                  icon={Upload}
                  loading={submitting}
                  disabled={Boolean(blockingRequest)}
                >
                  {resubmitTarget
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
          ) : approvedBlocked && typeOptions.length > 0 ? (
            <Card
              id="verification-upload"
              tabIndex={-1}
              style={{ scrollMarginTop: "76px", outline: "none" }}
            >
              <CardHeader
                title={t(
                  "provider.verification.uploadTitle",
                  "Submit a verification document",
                )}
                subtitle={t(
                  "provider.verification.uploadHint",
                  "Upload identity or category documents. Your request status updates as soon as the reviewer decides.",
                )}
              />
              <div
                role="status"
                style={{
                  display: "flex",
                  gap: "10px",
                  alignItems: "flex-start",
                  padding: "14px 16px",
                  flexWrap: "wrap",
                }}
              >
                <CheckCircle2
                  size={18}
                  color={C.green}
                  aria-hidden="true"
                  style={{ flexShrink: 0, marginTop: "1px" }}
                />
                <div style={{ flex: "1 1 260px", minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: "13.5px",
                      fontWeight: 700,
                      color: C.text,
                    }}
                  >
                    {t(
                      "provider.verification.alreadyApproved",
                      "This verification is already approved. You do not need to submit it again.",
                    )}
                  </div>
                  <div style={{ marginTop: "10px" }}>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setForm({
                          type: typeOptions[0].value,
                          relatedId: "",
                          credentialKey: "",
                          files: [],
                        });
                        setFormError("");
                        setSuccessMessage("");
                        setFileKey((value) => value + 1);
                      }}
                    >
                      {t(
                        "provider.verification.submitAnother",
                        "Submit another document",
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}

function StatusCounts({ counts, t, compact = false }) {
  const entries = STATUS_ORDER.filter((status) => counts[status] > 0);
  const extra = Object.keys(counts).filter(
    (status) => !STATUS_ORDER.includes(status) && counts[status] > 0,
  );
  const all = [
    ...entries.map((status) => [status, counts[status]]),
    ...extra.map((status) => [status, counts[status]]),
  ];
  if (all.length === 0) return null;
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: compact ? "5px" : "6px",
      }}
    >
      {all.map(([status, count]) => {
        const meta = statusMeta(status);
        const Icon = meta.icon;
        return (
          <Badge key={status} tone={meta.tone}>
            <Icon size={10} aria-hidden="true" />
            {t(
              "provider.verification.statusCount",
              "{status}: {count}",
              { status: t(meta.labelKey), count },
            )}
          </Badge>
        );
      })}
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
      <div style={{ fontSize: "12px", color: C.muted, lineHeight: 1.45 }}>{hint}</div>
    </Card>
  );
}

function RequestCard({
  request,
  credentialLabelText = "",
  hideCategory = false,
  onReselect,
}) {
  const t = useT();
  const { categories } = useMeta();
  const [downloading, setDownloading] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const meta = statusMeta(request.status);
  const StatusIcon = meta.icon;
  const TypeIcon = TYPE_ICON[request.type] || FileText;
  const assets = Array.isArray(request.assets) ? request.assets : [];
  const categoryLabel =
    request.type === "category" && !hideCategory
      ? (categories || []).find(
          (category) => String(category.id) === String(request.relatedId),
        )?.label
      : null;
  const canAct =
    Boolean(onReselect) &&
    ["adminRequest", "rejected"].includes(request.status);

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
        borderBottom: `1px solid rgb(var(--paper-line))`,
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
            {credentialLabelText ||
              (TYPE_KEY[request.type] ? t(TYPE_KEY[request.type]) : request.type)}
          </span>
          {categoryLabel && (
            <span style={{ fontSize: "12px", color: C.muted }}>
              {t("provider.verification.forCategory", {
                category: categoryLabel,
              })}
            </span>
          )}
          {credentialLabelText && request.type !== "category" && (
            <span style={{ fontSize: "12px", color: C.muted }}>
              {TYPE_KEY[request.type] ? t(TYPE_KEY[request.type]) : request.type}
            </span>
          )}
          <Badge tone={meta.tone}>
            <StatusIcon size={10} /> {t(meta.labelKey)}
          </Badge>
        </div>

        {request.adminNote && (
          <div
            style={{
              marginTop: "6px",
              fontSize: "12px",
              color:
                request.status === "approved"
                  ? C.muted
                  : "rgb(var(--c-amber-800))",
              background:
                request.status === "approved"
                  ? "transparent"
                  : "rgb(var(--c-amber-50))",
              border:
                request.status === "approved"
                  ? "none"
                  : "1px solid rgb(var(--c-amber-200))",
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
            <span style={{ fontSize: "12px", color: C.muted }}>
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
                  minHeight: "44px",
                  padding: "6px 10px",
                  borderRadius: "7px",
                  border: "1px solid rgb(var(--ink-300))",
                  background: C.white,
                  color: C.blue,
                  fontSize: "12px",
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
            style={{ fontSize: "12px", color: C.red, marginTop: "6px" }}
          >
            {downloadError}
          </div>
        )}

        {request.status === "adminRequest" && (
          <div style={{ fontSize: "12px", color: C.muted, marginTop: "7px" }}>
            {t("provider.verification.replacementHint")}
          </div>
        )}
        {canAct && (
          <div style={{ marginTop: "8px" }}>
            <Button variant="secondary" onClick={() => onReselect(request)}>
              {request.status === "adminRequest"
                ? t("provider.verification.replaceThis", "Upload replacement")
                : t("provider.verification.resubmitThis", "Submit again")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
