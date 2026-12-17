import { body } from "express-validator";
import { signupLegalValidators } from "../auth/signupLegal.js";

// Keep in sync with client/src/features/auth/utils/validation.js.
// Unicode-aware: letters from any script (Latin with umlauts/accents, Arabic,
// Cyrillic, CJK, Greek, …), combining marks, plus the punctuation that appears
// in real names (spaces, hyphens, apostrophes, periods and the Arabic tatweel).
const NAME_PATTERN = /^[\p{L}\p{M}\u0640'’ʼ.\-\s]+$/u;

const passwordRequiredUnlessGoogleSignup = (value, { req }) =>
  !String(req.body?.googleSignupTicket || "").trim();

const nameChain = (field, label) =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`)
    .bail()
    .isLength({ min: 1, max: 50 })
    .withMessage(`${label} must be 50 characters or fewer`)
    .bail()
    .matches(NAME_PATTERN)
    .withMessage(
      `${label} can only contain letters, spaces, hyphens, apostrophes and periods`,
    );

const firstNameChain = () => nameChain("firstName", "First name");

const lastNameChain = () => nameChain("lastName", "Last name");

const emailChain = () =>
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format");

const passwordChain = () =>
  body("password")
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
    .hide();

// Super admins create admin accounts with only the identity + login fields.
// The public client/provider signup forms keep the stricter full profile
// validation below.
export const createAdminValidators = [
  firstNameChain(),
  lastNameChain(),
  emailChain(),
  passwordChain(),
  body("phone")
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 7, max: 20 })
    .withMessage("Phone number must be between 7 and 20 characters")
    .matches(/^[0-9+()\-\s]*$/)
    .withMessage("Phone number contains invalid characters"),
  body("dob")
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage("Invalid date format (YYYY-MM-DD)")
    .toDate(),
];

export const createUserValidators = [
  firstNameChain(),
  body("phone")
    .trim()
    .isLength({ min: 7, max: 20 })
    .withMessage("Phone number must be between 7 and 20 characters")
    .matches(/^[0-9+()\-\s]*$/)
    .withMessage("Phone number contains invalid characters"),
  lastNameChain(),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format"),
  //TODO i disable email validation normalization to allow aliases for now
  // .normalizeEmail(),
  body("nationality").trim().notEmpty().withMessage("Nationality is required"),
  body("countryOfResidence")
    .trim()
    .notEmpty()
    .withMessage("Country of residence is required"),
  body("password")
    .if(passwordRequiredUnlessGoogleSignup)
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

  body("googleSignupTicket")
    .optional({ checkFalsy: true })
    .isString()
    .withMessage("Invalid Google sign-up ticket")
    .isLength({ max: 4096 })
    .withMessage("Invalid Google sign-up ticket"),

  body("DOB")
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage("Invalid date format (YYYY-MM-DD)")
    .toDate(),

  body("dob")
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage("Invalid date format (YYYY-MM-DD)")
    .toDate(),

  body("image")
    .optional()
    .isURL()
    .withMessage("Image must be a valid URL")
    .matches(/\.(jpg|jpeg|png|gif)$/i)
    .withMessage("Image URL must end with .jpg, .jpeg, .png, or .gif"),

  body("profileImageUrl")
    .optional({ checkFalsy: true })
    .isURL({
      protocols: ["https"],
      require_protocol: true,
      require_tld: true,
    })
    .withMessage("Profile image URL must be a valid https URL"),

  ...signupLegalValidators,
];
