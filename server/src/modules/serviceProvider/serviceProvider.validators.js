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

export const createFreelancerValidator = [
  firstNameChain(),

  lastNameChain(),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),
  body("phone")
    .trim()
    .isLength({ min: 7, max: 20 })
    .withMessage("Phone number must be between 7 and 20 characters")
    .matches(/^\+?[0-9()\-\s]{7,20}$/)
    .withMessage("Phone number contains invalid characters"),
  body("password")
    .if(passwordRequiredUnlessGoogleSignup)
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

  body("googleSignupTicket")
    .optional({ checkFalsy: true })
    .isString()
    .withMessage("Invalid Google sign-up ticket")
    .isLength({ max: 4096 })
    .withMessage("Invalid Google sign-up ticket"),

  body("nationality").trim().notEmpty().withMessage("Nationality is required"),

  body("countryOfResidence")
    .trim()
    .notEmpty()
    .withMessage("Country of residence is required"),

  body("about")
    .optional()
    .trim()
    .isLength({ max: 600 })
    .withMessage("About must not exceed 600 characters"),

  ...signupLegalValidators,
];

export const createCompanyValidator = [
  firstNameChain(),

  lastNameChain(),

  body("companyName")
    .trim()
    .notEmpty()
    .withMessage("Company name is required")
    .bail()
    .isLength({ min: 1, max: 100 })
    .withMessage("Company name must be 100 characters or fewer"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),

  body("phone")
    .trim()
    .notEmpty()
    .withMessage("Phone number is required")
    .matches(/^\+?[0-9()\-\s]{7,20}$/)
    .withMessage("Invalid phone number"),

  body("password")
    .if(passwordRequiredUnlessGoogleSignup)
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

  body("googleSignupTicket")
    .optional({ checkFalsy: true })
    .isString()
    .withMessage("Invalid Google sign-up ticket")
    .isLength({ max: 4096 })
    .withMessage("Invalid Google sign-up ticket"),

  body("nationality").trim().notEmpty().withMessage("Nationality is required"),

  body("countryOfResidence")
    .trim()
    .notEmpty()
    .withMessage("Country of residence is required"),

  body("bio")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Bio must not exceed 500 characters"),

  ...signupLegalValidators,
];

export const updateServiceProviderValidator = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage("Name must be between 3 and 200 characters"),

  body("email")
    .optional()
    .trim()
    .isEmail()
    .withMessage("Email must be a valid email address"),

  body("about")
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ min: 10, max: 600 })
    .withMessage("About must be between 10 and 600 characters"),

  body("description")
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ min: 10, max: 5000 })
    .withMessage("Description must be between 10 and 5000 characters"),

  body("phoneNumber")
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ min: 7, max: 20 })
    .withMessage("Phone number must be between 7 and 20 characters")
    .matches(/^\+?[0-9()\-\s]{7,20}$/)
    .withMessage("Phone number contains invalid characters"),

  body("phone")
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ min: 7, max: 20 })
    .withMessage("Phone number must be between 7 and 20 characters")
    .matches(/^\+?[0-9()\-\s]{7,20}$/)
    .withMessage("Phone number contains invalid characters"),

  body("image")
    .optional({ nullable: true, checkFalsy: true })
    .isURL()
    .withMessage("Image must be a valid URL")
    .matches(/\.(jpg|jpeg|png|gif)$/i)
    .withMessage("Image must end with .jpg, .jpeg, .png, or .gif"),

  body("type")
    .optional()
    .isIn(["freelancer", "company", "school"])
    .withMessage("Type must be freelancer, company or school"),
  body("legalName")
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ max: 200 }),
  body("registrationNumber")
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ max: 80 }),
  body("vatId")
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ max: 40 }),
  body("legalAddress")
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ max: 255 }),
  body("city")
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ max: 120 }),
  body("country")
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ max: 80 }),
  body("timezone")
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ max: 64 }),
];
