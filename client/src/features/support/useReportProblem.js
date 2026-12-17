import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useMeta } from "../../contexts/MetadataContext";
import { useProfile } from "../../contexts/ProfileContext";
import { useLanguage, useT } from "../../i18n";
import { fetchClientOrders } from "../../api/clientUserApis";
import { serviceProviderGetAllOrders } from "../../api/serviceProviderApis";
import {
  fetchMySupportReports,
  submitSupportReport,
} from "../../api/supportApi";
import {
  isValidReportCategory,
  isValidReportEntityId,
  isValidReportOrigin,
  normalizeReportOrigin,
  REPORT_CATEGORY_VALUES,
  REPORT_DRAFT_PREFIX,
} from "./reportProblemLink";

export const REPORT_CATEGORIES = [
  { value: "account", labelKey: "support.report.category.account" },
  { value: "payment", labelKey: "support.report.category.payment" },
  { value: "order", labelKey: "support.report.category.order" },
  { value: "technical", labelKey: "support.report.category.technical" },
  { value: "abuse", labelKey: "support.report.category.abuse" },
  { value: "other", labelKey: "support.report.category.other" },
];

export const RELATED_ORDER_CATEGORIES = ["payment", "order", "abuse"];

const EMPTY_FORM = { category: "", subject: "", message: "" };
const LAST_DASHBOARD_PATH_KEY = "ga_last_dashboard_path";
const MAX_ORDERS = 50;
const MAX_HISTORY = 20;

const FIELD_ORDER = ["category", "subject", "message"];
const FIELD_ERROR_KEYS = {
  category: "support.report.categoryError",
  subject: "support.report.subjectError",
  message: "support.report.messageError",
};

function readSessionStorage(key) {
  try {
    if (typeof window === "undefined") return "";
    return window.sessionStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function writeSessionStorage(key, value) {
  try {
    if (typeof window === "undefined") return false;
    window.sessionStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeSessionStorage(key) {
  try {
    if (typeof window === "undefined") return;
    window.sessionStorage.removeItem(key);
  } catch {
    // Session storage may be unavailable; nothing to clean up.
  }
}

function resolveInitialContext(search) {
  const query = new URLSearchParams(search || "");
  const queryOrigin = normalizeReportOrigin(query.get("from") || "");
  const rawCategory = query.get("category") || "";
  const category = isValidReportCategory(rawCategory) ? rawCategory : "";
  const rawOrderId = query.get("orderId") || "";
  const rawServiceId = query.get("serviceId") || "";
  const orderId = isValidReportEntityId(rawOrderId) ? rawOrderId.trim() : "";
  const serviceId = isValidReportEntityId(rawServiceId)
    ? rawServiceId.trim()
    : "";

  let origin = queryOrigin;
  if (!origin) {
    const lastPath = readSessionStorage(LAST_DASHBOARD_PATH_KEY);
    if (
      lastPath.startsWith("/dashboard") &&
      isValidReportOrigin(lastPath)
    ) {
      origin = lastPath.trim();
    }
  }

  return {
    origin,
    category,
    orderId,
    serviceId,
  };
}

function normalizeOrders(response) {
  const list = Array.isArray(response)
    ? response
    : Array.isArray(response?.data)
      ? response.data
      : Array.isArray(response?.data?.data)
        ? response.data.data
        : [];
  const seen = new Set();
  const normalized = [];
  for (const order of list) {
    if (!order || order.orderId === undefined || order.orderId === null) {
      continue;
    }
    const orderId = String(order.orderId).trim();
    if (!orderId || seen.has(orderId)) continue;
    seen.add(orderId);
    normalized.push({
      orderId,
      serviceId:
        order.serviceId !== undefined && order.serviceId !== null
          ? String(order.serviceId).trim()
          : "",
      serviceTitle: String(
        order.serviceTitle || order.service?.title || order.title || "",
      ).trim(),
    });
    if (normalized.length >= MAX_ORDERS) break;
  }
  return normalized;
}

function normalizeReports(response) {
  const list = Array.isArray(response)
    ? response
    : Array.isArray(response?.data)
      ? response.data
      : [];
  return [...list]
    .filter((item) => item && typeof item === "object")
    .sort((a, b) => {
      const left = new Date(a.createdAt || 0).getTime();
      const right = new Date(b.createdAt || 0).getTime();
      return right - left;
    })
    .slice(0, MAX_HISTORY);
}

function extractServerFieldErrors(error) {
  const data = error?.response?.data;
  if (!data || typeof data !== "object") return [];
  const nestedMessage =
    data.message && typeof data.message === "object" ? data.message : null;
  const candidate =
    data.errors ||
    data.fieldErrors ||
    data.fields ||
    nestedMessage?.errors ||
    nestedMessage?.fieldErrors ||
    nestedMessage?.fields;
  const fields = [];
  const pushField = (value) => {
    if (typeof value !== "string") return;
    const field = value.split(".")[0];
    if (FIELD_ERROR_KEYS[field]) fields.push(field);
  };
  if (Array.isArray(candidate)) {
    candidate.forEach((item) => {
      if (typeof item === "string") pushField(item);
      else if (item && typeof item === "object") {
        pushField(item.path || item.param || item.field);
      }
    });
  } else if (candidate && typeof candidate === "object") {
    Object.keys(candidate).forEach(pushField);
  }
  if (fields.length === 0 && data.field && typeof data.field === "string") {
    pushField(data.field);
  }
  return [...new Set(fields)];
}

/**
 * Shared state and behaviour for reporting a problem in any dashboard shell.
 *
 * Handles query/context resolution, category-aware related orders, draft
 * persistence, local validation, payload building, status-mapped errors and
 * the reporter's own report history.
 *
 * @param {{ role?: "client" | "provider" }} options
 */
export function useReportProblem({ role } = {}) {
  const t = useT();
  const { language } = useLanguage();
  const location = useLocation();
  const { meta } = useMeta();
  const { user } = useAuth();
  const profileContext = useProfile();
  const profile = profileContext?.profile || null;

  const supportEmail = String(meta?.supportEmail || "").trim();
  const profileEmail = String(profile?.email || user?.email || "").trim();
  const userId = profile?.id ?? user?.id ?? null;
  const draftKey = userId ? `${REPORT_DRAFT_PREFIX}${userId}` : "";

  const providerActor =
    role === "provider" ||
    String(profile?.role || user?.role || "").startsWith("service_provider");

  const initialRef = useRef(null);
  if (initialRef.current === null) {
    initialRef.current = resolveInitialContext(location.search);
  }
  const initial = initialRef.current;

  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    category: initial.category,
  }));
  const [sourcePath, setSourcePath] = useState(initial.origin);
  const [diagnosticsRemoved, setDiagnosticsRemoved] = useState(false);
  const [relatedOrders, setRelatedOrders] = useState([]);
  const [orderId, setOrderIdState] = useState(initial.orderId);
  const [serviceId, setServiceId] = useState(initial.serviceId);

  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const [sentReport, setSentReport] = useState(null);

  const [draftRestored, setDraftRestored] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);

  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const [historyStatus, setHistoryStatus] = useState("loading");
  const [historyError, setHistoryError] = useState("");
  const [reports, setReports] = useState([]);

  const refs = useRef({ category: null, subject: null, message: null });
  const ordersLoadedRef = useRef(false);
  const draftLoadedKeyRef = useRef("");
  const draftDirtyRef = useRef(false);

  const relatedCategory = RELATED_ORDER_CATEGORIES.includes(form.category);

  // Fetch the actor's own orders only when a related-order category is active.
  useEffect(() => {
    if (!relatedCategory || ordersLoadedRef.current) return undefined;
    let active = true;
    (async () => {
      try {
        const response = providerActor
          ? await serviceProviderGetAllOrders({ limit: MAX_ORDERS })
          : await fetchClientOrders({ limit: MAX_ORDERS });
        if (!active) return;
        ordersLoadedRef.current = true;
        setRelatedOrders(normalizeOrders(response));
      } catch {
        if (!active) return;
        ordersLoadedRef.current = true;
        setRelatedOrders([]);
      }
    })();
    return () => {
      active = false;
    };
  }, [relatedCategory, providerActor]);

  // Restore a per-user draft from sessionStorage once the user is known.
  useEffect(() => {
    if (!draftKey || draftLoadedKeyRef.current === draftKey) return;
    draftLoadedKeyRef.current = draftKey;
    const raw = readSessionStorage(draftKey);
    if (!raw) return;
    let draft = null;
    try {
      draft = JSON.parse(raw);
    } catch {
      removeSessionStorage(draftKey);
      return;
    }
    if (!draft || typeof draft !== "object") return;

    const nextForm = {};
    if (
      typeof draft.category === "string" &&
      isValidReportCategory(draft.category)
    ) {
      nextForm.category = draft.category;
    }
    if (typeof draft.subject === "string") {
      nextForm.subject = draft.subject.slice(0, 150);
    }
    if (typeof draft.message === "string") {
      nextForm.message = draft.message.slice(0, 5000);
    }
    if (
      !nextForm.category &&
      !nextForm.subject &&
      !nextForm.message &&
      !draft.sourcePath &&
      !draft.orderId &&
      !draft.serviceId
    ) {
      return;
    }

    setForm((current) => ({ ...current, ...nextForm }));
    if (Object.prototype.hasOwnProperty.call(draft, "sourcePath")) {
      setSourcePath(normalizeReportOrigin(draft.sourcePath || ""));
    }
    if (Object.prototype.hasOwnProperty.call(draft, "orderId")) {
      setOrderIdState(
        isValidReportEntityId(draft.orderId || "")
          ? String(draft.orderId).trim()
          : "",
      );
    }
    if (Object.prototype.hasOwnProperty.call(draft, "serviceId")) {
      setServiceId(
        isValidReportEntityId(draft.serviceId || "")
          ? String(draft.serviceId).trim()
          : "",
      );
    }
    setDraftRestored(true);
  }, [draftKey]);

  // Debounced draft persistence after the reporter has typed something.
  useEffect(() => {
    if (!draftKey || status === "sent" || !draftDirtyRef.current) {
      return undefined;
    }
    const hasContent =
      form.subject.length >= 1 || form.message.length >= 1;
    if (!hasContent) return undefined;
    const timer = setTimeout(() => {
      const saved = writeSessionStorage(
        draftKey,
        JSON.stringify({
          category: form.category,
          subject: form.subject,
          message: form.message,
          sourcePath,
          orderId,
          serviceId,
        }),
      );
      if (saved) setDraftSaved(true);
    }, 400);
    return () => clearTimeout(timer);
  }, [draftKey, form, sourcePath, orderId, serviceId, status]);

  // Reporter history (latest 20 own reports).
  useEffect(() => {
    let active = true;
    setHistoryStatus("loading");
    setHistoryError("");
    (async () => {
      try {
        const response = await fetchMySupportReports();
        if (!active) return;
        setReports(normalizeReports(response));
        setHistoryStatus("ready");
      } catch {
        if (!active) return;
        setReports([]);
        setHistoryError("support.report.historyError");
        setHistoryStatus("error");
      }
    })();
    return () => {
      active = false;
    };
  }, [historyRefreshKey, userId]);

  const reloadHistory = () => setHistoryRefreshKey((key) => key + 1);

  const focusFirstInvalid = (nextErrors) => {
    const first = FIELD_ORDER.find((field) => nextErrors[field]);
    if (!first) return;
    setTimeout(() => {
      const node = refs.current?.[first];
      if (node && typeof node.focus === "function") node.focus();
    }, 0);
  };

  const updateField = (key, value) => {
    draftDirtyRef.current = true;
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    if (error) setError("");
  };

  const setCategory = (value) => {
    updateField("category", value);
    if (!RELATED_ORDER_CATEGORIES.includes(value)) {
      setOrderIdState("");
      setServiceId("");
    }
    if (value !== "technical") {
      setDiagnosticsRemoved(false);
    }
  };

  const setOrderId = (value) => {
    const nextId = String(value || "").trim();
    draftDirtyRef.current = true;
    setOrderIdState(nextId);
    if (!nextId) {
      setServiceId("");
      return;
    }
    const match = relatedOrders.find((order) => order.orderId === nextId);
    setServiceId(match?.serviceId || "");
  };

  const removeSourcePath = () => {
    draftDirtyRef.current = true;
    setSourcePath("");
  };

  const removeDiagnostics = () => {
    draftDirtyRef.current = true;
    setDiagnosticsRemoved(true);
  };

  const discardDraft = () => {
    draftDirtyRef.current = false;
    if (draftKey) removeSessionStorage(draftKey);
    setForm({
      ...EMPTY_FORM,
      category: "",
    });
    setSourcePath(initial.origin);
    setOrderIdState(initial.orderId);
    setServiceId(initial.serviceId);
    setDiagnosticsRemoved(false);
    setErrors({});
    setError("");
    setDraftRestored(false);
    setDraftSaved(false);
  };

  const validate = () => {
    const nextErrors = {};
    if (!isValidReportCategory(form.category)) {
      nextErrors.category = t(FIELD_ERROR_KEYS.category);
    }
    const subject = form.subject.trim();
    if (subject.length < 3 || subject.length > 150) {
      nextErrors.subject = t(FIELD_ERROR_KEYS.subject);
    }
    const message = form.message.trim();
    if (message.length < 10 || message.length > 5000) {
      nextErrors.message = t(FIELD_ERROR_KEYS.message);
    }
    return nextErrors;
  };

  const buildPayload = () => {
    const payload = {
      category: form.category,
      subject: form.subject.trim(),
      message: form.message.trim(),
    };
    if (!diagnosticsRemoved) {
      if (sourcePath) payload.sourcePath = sourcePath;
      if (form.category === "technical") {
        payload.locale = language;
        const theme =
          typeof document !== "undefined" &&
          document.documentElement.classList.contains("dark")
            ? "dark"
            : "light";
        payload.theme = theme;
        const build = String(
          meta?.build || import.meta.env.VITE_APP_COMMIT_SHA || "",
        ).trim();
        if (build) payload.build = build;
      }
    }
    if (relatedCategory && orderId) payload.orderId = orderId;
    if (relatedCategory && serviceId) payload.serviceId = serviceId;
    return payload;
  };

  const submit = async (event) => {
    if (event && typeof event.preventDefault === "function") {
      event.preventDefault();
    }
    if (status === "sending") return;
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setError("");
      focusFirstInvalid(nextErrors);
      return;
    }

    setErrors({});
    setError("");
    setStatus("sending");
    try {
      const snapshot = {
        category: form.category,
        subject: form.subject.trim(),
        sourcePath: diagnosticsRemoved ? "" : sourcePath,
        orderId: relatedCategory ? orderId : "",
        serviceId: relatedCategory ? serviceId : "",
      };
      const response = await submitSupportReport(buildPayload());
      setReference(String(response?.reference || ""));
      setSentReport(snapshot);
      setStatus("sent");
      draftDirtyRef.current = false;
      if (draftKey) removeSessionStorage(draftKey);
      setDraftRestored(false);
      setDraftSaved(false);
      setHistoryRefreshKey((key) => key + 1);
    } catch (err) {
      setStatus("idle");
      const statusCode = err?.response?.status;
      if (statusCode === 400 || statusCode === 422) {
        const serverFields = extractServerFieldErrors(err);
        if (serverFields.length > 0) {
          const mapped = {};
          serverFields.forEach((field) => {
            mapped[field] = t(FIELD_ERROR_KEYS[field]);
          });
          setErrors(mapped);
          focusFirstInvalid(mapped);
          return;
        }
      }
      if (statusCode === 429) {
        setError(
          supportEmail
            ? t("support.report.errorTooMany", { email: supportEmail })
            : t("support.report.errorTooManyGeneric"),
        );
      } else {
        setError(
          supportEmail
            ? t("support.report.error", { email: supportEmail })
            : t("support.report.errorGeneric"),
        );
      }
    }
  };

  const resetAnother = () => {
    draftDirtyRef.current = false;
    setForm({ ...EMPTY_FORM, category: "" });
    setErrors({});
    setError("");
    setStatus("idle");
    setReference("");
    setSentReport(null);
    setSourcePath(initial.origin);
    setOrderIdState(initial.orderId);
    setServiceId(initial.serviceId);
    setDiagnosticsRemoved(false);
    setDraftRestored(false);
    setDraftSaved(false);
    setTimeout(() => {
      const node = refs.current?.category;
      if (node && typeof node.focus === "function") node.focus();
    }, 0);
  };

  return {
    t,
    language,
    form,
    updateField,
    setCategory,
    errors,
    status,
    error,
    reference,
    sentReport,
    supportEmail,
    profileEmail,
    replyEmail: profileEmail,
    category: form.category,
    categories: REPORT_CATEGORIES,
    categoryValues: REPORT_CATEGORY_VALUES,
    sourcePath,
    removeSourcePath,
    diagnosticsRemoved,
    removeDiagnostics,
    relatedCategory,
    relatedOrders,
    orderId,
    setOrderId,
    serviceId,
    refs,
    submit,
    resetAnother,
    draftRestored,
    draftSaved,
    discardDraft,
    history: {
      status: historyStatus,
      error: historyError,
      reports,
      reload: reloadHistory,
    },
    historyStatus,
    historyError,
    reports,
    reloadHistory,
  };
}

export default useReportProblem;
