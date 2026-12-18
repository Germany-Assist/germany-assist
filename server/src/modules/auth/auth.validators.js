import { body } from "express-validator";

export const loginValidators = [
  // Email validation
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format"),

  // Password validation
  body("password")
    .trim()
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 1 })
    .withMessage("Password must not be empty")
    .hide(),
];
export const updatePasswordValidators = [
  // Only require that the current password is present: existing accounts may
  // have been created under an older, weaker password policy, and the stored
  // hash is the source of truth for whether it matches.
  body("password")
    .trim()
    .notEmpty()
    .withMessage("Old Password is required")
    .hide(),
  body("newPassword")
    .trim()
    .notEmpty()
    .withMessage("The New Password is required")
    .isLength({ min: 8 })
    .withMessage("The New Password must be at least 8 characters long")
    .matches(/[A-Z]/)
    .withMessage("The New Password must contain at least one uppercase letter")
    .matches(/[a-z]/)
    .withMessage("The New Password must contain at least one lowercase letter")
    .matches(/[0-9]/)
    .withMessage("The New Password must contain at least one number")
    .matches(/[^a-zA-Z0-9]/)
    .withMessage(
      "The New Password must contain at least one special character",
    )
    .hide(),
];
export const passwordResetValidators = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format"),
];

export const passwordResetConfirmValidators = [
  body("token")
    .trim()
    .notEmpty()
    .withMessage("Token is required")
    .isLength({ min: 1 })
    .withMessage("Token must not be empty")
    .hide(),
  body("password")
    .trim()
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long")
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter")
    .matches(/[a-z]/)
    .withMessage("Password must contain at least one lowercase letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number")
    .matches(/[^a-zA-Z0-9]/)
    .withMessage("Password must contain at least one special character")
    .hide(),
];

const PASSWORD_SETUP_LOCALES = ["en", "de", "ar"];

const optionalSetupLocale = (value) => {
  if (value === undefined || value === null) return true;
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return !trimmed || PASSWORD_SETUP_LOCALES.includes(trimmed);
};

// First-time password setup. The six-digit format itself is enforced in the
// service so malformed codes get the stable INVALID_PASSWORD_SETUP_CODE error
// instead of a generic validation response.
export const passwordSetupCodeValidators = [
  body("locale")
    .optional({ nullable: true })
    .custom(optionalSetupLocale)
    .withMessage("Invalid locale"),
];

export const passwordSetupValidators = [
  body("code")
    .trim()
    .notEmpty()
    .withMessage("Code is required")
    .hide(),
  body("newPassword")
    .trim()
    .notEmpty()
    .withMessage("The New Password is required")
    .isLength({ min: 8 })
    .withMessage("The New Password must be at least 8 characters long")
    .matches(/[A-Z]/)
    .withMessage("The New Password must contain at least one uppercase letter")
    .matches(/[a-z]/)
    .withMessage("The New Password must contain at least one lowercase letter")
    .matches(/[0-9]/)
    .withMessage("The New Password must contain at least one number")
    .matches(/[^a-zA-Z0-9]/)
    .withMessage(
      "The New Password must contain at least one special character",
    )
    .hide(),
  body("totpCode").optional({ nullable: true }).trim().hide(),
];
