const SESSION_HINT_KEY = "ga:session-hint";

const storage = () => {
  try {
    if (typeof window === "undefined") return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
};

export const markSessionHint = () => {
  try {
    storage()?.setItem(SESSION_HINT_KEY, "1");
  } catch {
    // ignore storage failures
  }
};

export const hasSessionHint = () => {
  try {
    return storage()?.getItem(SESSION_HINT_KEY) === "1";
  } catch {
    return false;
  }
};

export const clearSessionHint = () => {
  try {
    storage()?.removeItem(SESSION_HINT_KEY);
  } catch {
    // ignore storage failures
  }
};
