import { body } from "express-validator";

export const variantValidator = [
  body("serviceId").trim().notEmpty().withMessage("Service ID is required"),
  body("label")
    .trim()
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
        if (typeof value === "string") {
          try {
            return JSON.parse(value);
          } catch {
            return null;
          }
        }
        return value;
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
      .isLength({ min: 3, max: 100 })
      .withMessage("Package name must be 3-100 characters"),

    field("variants.*.price")
      .isFloat({ min: 1 })
      .withMessage("Package price must be at least 1"),

    field("variants.*.deliveryTime")
      .isInt({ min: 0 })
      .withMessage("Delivery deadline must be 0 or more days"),
  ];
};

export const variantsValidator = buildVariantsValidator();
