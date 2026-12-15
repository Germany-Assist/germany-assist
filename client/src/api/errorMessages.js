/**
 * Extract field-level validation errors from an API response.
 *
 * The API returns validation errors as
 *   { message: { errors: [{ path, msg, ... }] } }
 * and some routes return the list under `errors` directly. Older helpers
 * returned the raw `message` object, which could leak an object into the UI.
 */
export const getErrorDetails = (error) => {
  const data = error?.response?.data;
  if (!data) return [];
  const candidates = [data?.message?.errors, data?.errors, data?.message];
  const list = candidates.find((candidate) => Array.isArray(candidate));
  if (!list) return [];
  return list
    .map((item) => {
      if (typeof item === "string") return { path: "", msg: item };
      if (!item || typeof item !== "object") return null;
      const msg = item.msg || item.message;
      if (!msg) return null;
      return {
        path: item.path || item.param || "",
        msg: String(msg),
      };
    })
    .filter(Boolean);
};

export const getErrorMessage = (error, fallback = "Operation Failed") => {
  const data = error?.response?.data;
  if (!data) return error?.message || fallback;

  const details = getErrorDetails(error);
  if (details.length > 0) {
    return [...new Set(details.map((detail) => detail.msg))].join("\n");
  }

  const backendMessage = data?.message;
  if (typeof backendMessage === "string" && backendMessage.trim()) {
    return backendMessage;
  }
  if (typeof data === "string" && data.trim()) return data;
  return fallback;
};
