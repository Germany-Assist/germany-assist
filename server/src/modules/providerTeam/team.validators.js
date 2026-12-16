import { body } from "express-validator";

const ACCESS_LEVELS = ["operations", "operations_finance"];

export const createTeamInviteValidators = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .isLength({ max: 255 })
    .withMessage("Email is too long"),
  body("accessLevel")
    .optional({ checkFalsy: true })
    .trim()
    .isIn(ACCESS_LEVELS)
    .withMessage("Access level must be operations or operations_finance"),
];

export const updateTeamMemberAccessValidators = [
  body("accessLevel")
    .trim()
    .isIn(ACCESS_LEVELS)
    .withMessage("Access level must be operations or operations_finance"),
];

const firstNameChain = () =>
  body("firstName")
    .trim()
    .notEmpty()
    .withMessage("First name is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("First name must be between 2 and 50 characters")
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage(
      "First name can only contain letters, spaces, hyphens, and apostrophes",
    );

const lastNameChain = () =>
  body("lastName")
    .trim()
    .notEmpty()
    .withMessage("Last name is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("Last name must be between 2 and 50 characters")
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage(
      "Last name can only contain letters, spaces, hyphens, and apostrophes",
    );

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

export const registerTeamMemberValidators = [
  firstNameChain(),
  lastNameChain(),
  passwordChain(),
];

export const acceptTeamInviteValidators = [
  body("token")
    .trim()
    .notEmpty()
    .withMessage("Invitation token is required")
    .isLength({ min: 32, max: 128 })
    .withMessage("Invalid invitation token")
    .hide(),
];
