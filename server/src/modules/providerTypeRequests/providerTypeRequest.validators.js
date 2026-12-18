import { body } from "express-validator";

// Keep in sync with the CompanyUpgradeRequestModal client validation.
export const submitTypeRequestValidator = [
  body("requestedType")
    .trim()
    .notEmpty()
    .withMessage("Requested type is required")
    .bail()
    .isIn(["company", "school"])
    .withMessage("Requested type must be company or school"),

  body("legalName")
    .trim()
    .notEmpty()
    .withMessage("Legal name is required")
    .bail()
    .isLength({ min: 2, max: 200 })
    .withMessage("Legal name must be between 2 and 200 characters"),

  body("registrationNumber")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 80 })
    .withMessage("Registration number must be 80 characters or fewer"),

  body("vatId")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 40 })
    .withMessage("VAT ID must be 40 characters or fewer"),

  body("legalAddress")
    .trim()
    .notEmpty()
    .withMessage("Legal address is required")
    .bail()
    .isLength({ min: 5, max: 255 })
    .withMessage("Legal address must be between 5 and 255 characters"),

  body("notes")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Notes must be 2000 characters or fewer"),
];

export const rejectTypeRequestValidator = [
  body("rejectionReason")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Rejection reason must be 2000 characters or fewer"),
];
