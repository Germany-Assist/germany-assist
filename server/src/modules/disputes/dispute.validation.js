import { body, param } from "express-validator";

export const DISPUTE_REASON_VALUES = [
  "service_not_delivered",
  "not_delivered",
  "poor_quality",
  "late_delivery",
  "other",
];

const MAX_DISPUTE_TEXT = 2000;

export const openDisputeValidator = [
  body("reason")
    .trim()
    .notEmpty()
    .withMessage("Reason is required")
    .isString()
    .withMessage("Reason must be a string")
    .isIn(DISPUTE_REASON_VALUES)
    .withMessage("Reason must be a recognised dispute reason"),
  body("orderId")
    .trim()
    .notEmpty()
    .withMessage("Order ID is required")
    .isString()
    .withMessage("Order ID must be a string")
    .isLength({ min: 2, max: 500 })
    .withMessage("Order ID must be between 2 and 500 characters"),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required")
    .isString()
    .withMessage("Description must be a string")
    .isLength({ min: 2, max: MAX_DISPUTE_TEXT })
    .withMessage(`Description must be between 2 and ${MAX_DISPUTE_TEXT} characters`),
];

export const providerResponseValidator = [
  body("response")
    .custom((value, { req }) => {
      const text = String(value ?? "").trim();
      const hasFiles = Array.isArray(req.files) && req.files.length > 0;
      if (!hasFiles && text.length < 2) {
        throw new Error("Response is required");
      }
      if (text.length > MAX_DISPUTE_TEXT) {
        throw new Error(
          `Response must be ${MAX_DISPUTE_TEXT} characters or fewer`,
        );
      }
      return true;
    }),
  param("id")
    .trim()
    .notEmpty()
    .withMessage("ID is required")
    .isString()
    .withMessage("ID must be a string")
    .isLength({ min: 2, max: 500 })
    .withMessage("ID must be between 2 and 500 characters"),
];

export const clientResponseValidator = providerResponseValidator;

export const resolveDisputeValidator = [
  body("resolution")
    .trim()
    .notEmpty()
    .withMessage("Resolution is required")
    .isString()
    .withMessage("Resolution must be a string")
    .isIn(["buyer_won", "provider_won", "cancelled", "partial_refund"])
    .withMessage("Resolution must be a valid outcome"),
  body("note")
    .optional({ values: "falsy" })
    .trim()
    .isString()
    .withMessage("Note must be a string")
    .isLength({ max: MAX_DISPUTE_TEXT })
    .withMessage(`Note must be ${MAX_DISPUTE_TEXT} characters or fewer`),
  body("refundAmount")
    .optional({ values: "falsy" })
    .isFloat({ gt: 0 })
    .withMessage("Refund amount must be greater than zero"),
  param("id")
    .trim()
    .notEmpty()
    .withMessage("ID is required")
    .isString()
    .withMessage("ID must be a string")
    .isLength({ min: 2, max: 500 })
    .withMessage("ID must be between 2 and 500 characters"),
];

export const clientResponseValidatorExport = {
  openDisputeValidator,
  providerResponseValidator,
  clientResponseValidator,
  resolveDisputeValidator,
  DISPUTE_REASON_VALUES,
  MAX_DISPUTE_TEXT,
};
