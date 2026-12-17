const DRAFT_KEY = "ga:signup-draft:v1";
const TOKEN_LENGTH = 32;
const TOKEN_PATTERN = /^[a-f0-9]{32}$/i;

const SHARED_FIELDS = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "nationality",
  "countryOfResidence",
];

const DRAFT_FIELDS = [...SHARED_FIELDS, "companyName"];

const safeStorage = () => {
  try {
    if (typeof window === "undefined") return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
};

const normalizeValues = (values = {}) => {
  const next = {};
  DRAFT_FIELDS.forEach((field) => {
    const value = values?.[field];
    next[field] = typeof value === "string" ? value : "";
  });
  next.termsAccepted = Boolean(values?.termsAccepted);
  next.ageConfirmed = Boolean(values?.ageConfirmed);
  return next;
};

const pickSharedValues = (values = {}) => {
  const next = normalizeValues({});
  SHARED_FIELDS.forEach((field) => {
    next[field] = typeof values?.[field] === "string" ? values[field] : "";
  });
  next.companyName = "";
  next.termsAccepted = false;
  next.ageConfirmed = false;
  return next;
};

export const readSignupDraft = () => {
  const storage = safeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return {
      role: typeof parsed.role === "string" ? parsed.role : null,
      step: parsed.step === "verify" ? "verify" : "account",
      email: typeof parsed.email === "string" ? parsed.email : "",
      values: normalizeValues(parsed.values || {}),
    };
  } catch {
    return null;
  }
};

/**
 * Non-sensitive draft restoration. Switching role keeps shared identity fields
 * (name, email, phone, nationality, country) but drops role-specific fields.
 */
export const loadSignupDraftForRole = (role) => {
  const draft = readSignupDraft();
  if (!draft) return null;
  if (draft.role === role) return draft;
  return {
    role,
    step: "account",
    email: "",
    values: pickSharedValues(draft.values),
  };
};

export const saveSignupDraft = ({ role, step = "account", email = "", values = {} }) => {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        role,
        step: step === "verify" ? "verify" : "account",
        email,
        values: normalizeValues(values),
      }),
    );
  } catch {
    // Draft persistence is a convenience; never block signup on storage errors.
  }
};

export const clearSignupDraft = () => {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
};

export const extractVerificationToken = (input) => {
  const raw = String(input ?? "").trim();
  if (!raw) return "";
  if (TOKEN_PATTERN.test(raw)) return raw.toLowerCase();

  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // keep the raw string when it is not URL-encoded
  }

  const direct = decoded.match(/(?:[?&]|^)token=([a-f0-9]{32})(?:[&#\s]|$)/i);
  if (direct) return direct[1].toLowerCase();

  try {
    const url = new URL(decoded);
    const token = url.searchParams.get("token");
    if (token && TOKEN_PATTERN.test(token.trim())) {
      return token.trim().toLowerCase();
    }
  } catch {
    // not a full URL
  }

  const embedded = decoded.match(/token=([a-f0-9]{32})/i);
  return embedded ? embedded[1].toLowerCase() : "";
};
