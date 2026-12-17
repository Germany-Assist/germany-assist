const GOOGLE_SIGNUP_KEY = "ga:google-signup:v1";

const safeStorage = () => {
  try {
    if (typeof window === "undefined") return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
};

const normalizeProfile = (profile = {}) => ({
  email: typeof profile?.email === "string" ? profile.email.trim() : "",
  firstName:
    typeof profile?.firstName === "string" ? profile.firstName.trim() : "",
  lastName:
    typeof profile?.lastName === "string" ? profile.lastName.trim() : "",
  profilePicture: {
    url:
      typeof profile?.profilePicture?.url === "string"
        ? profile.profilePicture.url
        : null,
  },
});

export const normalizeGoogleSignupIntent = (intent) => {
  if (!intent || typeof intent !== "object") return null;
  const signupTicket =
    typeof intent.signupTicket === "string" ? intent.signupTicket.trim() : "";
  const profile = normalizeProfile(intent.profile);
  if (!signupTicket || !profile.email) return null;
  return { signupTicket, profile };
};

export const readGoogleSignupIntent = () => {
  const storage = safeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(GOOGLE_SIGNUP_KEY);
    if (!raw) return null;
    return normalizeGoogleSignupIntent(JSON.parse(raw));
  } catch {
    return null;
  }
};

export const saveGoogleSignupIntent = (intent) => {
  const normalized = normalizeGoogleSignupIntent(intent);
  const storage = safeStorage();
  if (!storage) return normalized;
  try {
    if (normalized) {
      storage.setItem(GOOGLE_SIGNUP_KEY, JSON.stringify(normalized));
    } else {
      storage.removeItem(GOOGLE_SIGNUP_KEY);
    }
  } catch {
    // Pending Google signup is a convenience; never block on storage errors.
  }
  return normalized;
};

export const clearGoogleSignupIntent = () => {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.removeItem(GOOGLE_SIGNUP_KEY);
  } catch {
    // ignore
  }
};
