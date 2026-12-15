/**
 * Package-name rules for one-time services. Names are required, 3-100
 * characters, and must be unique within the service ignoring leading/trailing
 * whitespace and letter case. Mirrors the server validator so the wizard can
 * explain the problem next to the offending input before the request is sent.
 */
export const normalizeVariantName = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

export const getVariantNameErrorCodes = (variants = []) => {
  const seen = new Set();
  const errors = {};
  if (!Array.isArray(variants)) return errors;

  variants.forEach((variant, index) => {
    const label = String(variant?.label ?? "").trim();
    if (!label) {
      errors[index] = "required";
      return;
    }
    if (label.length < 3 || label.length > 100) {
      errors[index] = "length";
      return;
    }
    const normalized = normalizeVariantName(label);
    if (seen.has(normalized)) {
      errors[index] = "duplicate";
      return;
    }
    seen.add(normalized);
  });

  return errors;
};
