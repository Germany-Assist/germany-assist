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

// Invite-only affiliate signup (ADR 0014 D7). The password policy runs here,
// BEFORE the service hashes the password — the User model's isStrong validate
// only ever sees the bcrypt hash and therefore enforces nothing on this path.
// Keep in sync with client/src/features/auth/pages/AffiliateSignupPage.jsx
// (PASSWORD_RULE) and user.validators.js. Google signups carry a verified
// signup ticket, so identity fields come from the ticket and are only
// pattern-checked when the client also sends them.
const AFFILIATE_NAME_PATTERN = /^[\p{L}\p{M}\u0640'’ʼ.\-\s]+$/u;

const unlessGoogleSignup = (value, { req }) =>
  !String(req.body?.googleSignupTicket || "").trim();

const affiliateNameChain = (field, label) => [
  body(field)
    .if(unlessGoogleSignup)
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`)
    .bail()
    .isLength({ min: 1, max: 50 })
    .withMessage(`${label} must be 50 characters or fewer`),
  // Pattern-check whenever the field is present, including Google signups
  // where the service prefers the client-sent name over the ticket claim.
  body(field)
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage(`${label} must be 50 characters or fewer`)
    .bail()
    .matches(AFFILIATE_NAME_PATTERN)
    .withMessage(
      `${label} can only contain letters, spaces, hyphens, apostrophes and periods`,
    ),
];

export const affiliateSignupValidators = [
  ...affiliateNameChain("firstName", "First name"),
  ...affiliateNameChain("lastName", "Last name"),
  body("email")
    .if(unlessGoogleSignup)
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .bail()
    .isEmail()
    .withMessage("Invalid email format"),
  body("email")
    .optional({ checkFalsy: true })
    .trim()
    .isEmail()
    .withMessage("Invalid email format"),
  body("password")
    .if(unlessGoogleSignup)
    .notEmpty()
    .withMessage("Password is required")
    .bail()
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long")
    .bail()
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter")
    .bail()
    .matches(/[a-z]/)
    .withMessage("Password must contain at least one lowercase letter")
    .bail()
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number")
    .bail()
    .matches(/[^a-zA-Z0-9]/)
    .withMessage("Password must contain at least one special character")
    .hide(),
  body("inviteCode")
    .trim()
    .notEmpty()
    .withMessage("Invite code is required")
    .bail()
    .isLength({ min: 8, max: 64 })
    .withMessage("Invalid invite code")
    .bail()
    .matches(/^[A-Za-z0-9_-]+$/)
    .withMessage("Invalid invite code"),
  body("googleSignupTicket")
    .optional({ checkFalsy: true })
    .isString()
    .withMessage("Invalid Google sign-up ticket")
    .isLength({ max: 4096 })
    .withMessage("Invalid Google sign-up ticket"),
];
