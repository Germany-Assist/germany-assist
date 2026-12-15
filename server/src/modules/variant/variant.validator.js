import { body } from "express-validator";

const normalizeLabel = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

export const variantValidator = [
  body("serviceId").trim().notEmpty().withMessage("Service ID is required"),
  body("label")
    .trim()
    .notEmpty()
    .withMessage("Package name is required")
    .bail()
    .isLength({ min: 3, max: 100 })
    .withMessage("Package name must be 3-100 characters"),
  body("price").isFloat({ min: 1 }).withMessage("Min price is 1"),
  body("deliveryTime")
    .isInt({ min: 0 })
    .withMessage("Delivery time must be days (integer)"),
];

/**
 * Build the package-list rules. When a condition is supplied (for example
 * "only when the service type is oneTime"), every rule is skipped for other
 * service types so a course is never validated against package fields.
 */
export const buildVariantsValidator = (condition = null) => {
  // `.if()` must be attached before the validators/sanitizers so the whole
  // chain is skipped for the other service type.
  const field = (path) => {
    const chain = body(path);
    if (condition) chain.if((value, { req }) => condition(req));
    return chain;
  };

  return [
    field("variants")
      .customSanitizer((value) => {
        if (value === "" || value === null) return undefined;
        let parsed = value;
        if (typeof parsed === "string") {
          try {
            parsed = JSON.parse(parsed);
          } catch {
            return null;
          }
        }
        if (!Array.isArray(parsed)) return parsed;
        // Normalise package names once so validation, uniqueness checks and
        // persistence all see the same trimmed label.
        return parsed.map((variant) => {
          if (!variant || typeof variant !== "object") return variant;
          if (typeof variant.label !== "string") return variant;
          return { ...variant, label: variant.label.trim() };
        });
      })
      .custom((value) => {
        if (value === undefined) {
          throw new Error("Add at least one package to the service");
        }
        if (!Array.isArray(value)) {
          throw new Error("Packages must be sent as a list");
        }
        if (value.length === 0) {
          throw new Error("Add at least one package to the service");
        }
        if (value.length > 100) {
          throw new Error("A service can have at most 100 packages");
        }
        return true;
      }),

    field("variants.*.label")
      .trim()
      .notEmpty()
      .withMessage("Package name is required")
      .bail()
      .isLength({ min: 3, max: 100 })
      .withMessage("Package name must be 3-100 characters")
      .bail()
      .custom((value, { req, path }) => {
        const index = Number(String(path).match(/\[(\d+)\]/)?.[1]);
        if (!Number.isInteger(index)) return true;
        const variants = Array.isArray(req.body.variants)
          ? req.body.variants
          : [];
        const normalized = normalizeLabel(value);
        const duplicate = variants
          .slice(0, index)
          .some((variant) => normalizeLabel(variant?.label) === normalized);
        if (duplicate) {
          throw new Error("Package names must be unique");
        }
        return true;
      }),

    field("variants.*.price")
      .isFloat({ min: 1 })
      .withMessage("Package price must be at least 1"),

    field("variants.*.deliveryTime")
      .isInt({ min: 0 })
      .withMessage("Delivery deadline must be 0 or more days"),
  ];
};

export const variantsValidator = buildVariantsValidator();
