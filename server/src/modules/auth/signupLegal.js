import { body } from "express-validator";
import { AppError } from "../../utils/error.class.js";

// Current legal document versions accepted at signup. Bump a version whenever
// the corresponding legal text changes materially so acceptance evidence
// records which version the user agreed to.
// Keep in sync with client/src/features/auth/components/BasicInfoForm.jsx.
export const SIGNUP_LEGAL_VERSIONS = Object.freeze({
  termsVersion: "2026-12-17",
  privacyVersion: "2026-12-17",
});

export const SIGNUP_LEGAL_ERRORS = Object.freeze({
  termsRequired: "You must accept the Terms of Service and Privacy Policy",
  ageRequired: "You must confirm that you are 18 or older",
  termsVersionInvalid:
    "Terms of Service version is out of date. Reload the page and try again.",
  privacyVersionInvalid:
    "Privacy Policy version is out of date. Reload the page and try again.",
});

const isTrue = (value) => value === true || value === "true";

const isMissingVersion = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "");

const isCurrentVersion = (value, expected) =>
  typeof value === "string" && value.trim() === expected;

/**
 * Pure validation of the signup legal acceptance fields. Keeps the 18+
 * attestation and Terms/Privacy acceptance separate from analytics or
 * marketing consent.
 */
export function validateSignupLegalAcceptance(body = {}, now = new Date()) {
  const errors = [];
  if (!isTrue(body?.termsAccepted)) {
    errors.push({ path: "termsAccepted", msg: SIGNUP_LEGAL_ERRORS.termsRequired });
  }
  if (!isTrue(body?.ageConfirmed)) {
    errors.push({ path: "ageConfirmed", msg: SIGNUP_LEGAL_ERRORS.ageRequired });
  }

  let termsVersion = SIGNUP_LEGAL_VERSIONS.termsVersion;
  if (!isMissingVersion(body?.termsVersion)) {
    if (
      isCurrentVersion(
        body.termsVersion,
        SIGNUP_LEGAL_VERSIONS.termsVersion,
      )
    ) {
      termsVersion = SIGNUP_LEGAL_VERSIONS.termsVersion;
    } else {
      errors.push({
        path: "termsVersion",
        msg: SIGNUP_LEGAL_ERRORS.termsVersionInvalid,
      });
    }
  }

  let privacyVersion = SIGNUP_LEGAL_VERSIONS.privacyVersion;
  if (!isMissingVersion(body?.privacyVersion)) {
    if (
      isCurrentVersion(
        body.privacyVersion,
        SIGNUP_LEGAL_VERSIONS.privacyVersion,
      )
    ) {
      privacyVersion = SIGNUP_LEGAL_VERSIONS.privacyVersion;
    } else {
      errors.push({
        path: "privacyVersion",
        msg: SIGNUP_LEGAL_ERRORS.privacyVersionInvalid,
      });
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, acceptance: null };
  }

  const acceptedAt = now instanceof Date ? now : new Date(now);
  return {
    valid: true,
    errors: [],
    acceptance: {
      termsAcceptedAt: acceptedAt,
      termsVersion,
      privacyAcceptedAt: acceptedAt,
      privacyVersion,
      ageConfirmedAt: acceptedAt,
    },
  };
}

/**
 * Defense-in-depth service guard: throws the same 422 validation shape as the
 * Express validators so signup cannot persist users without recorded
 * acceptance even if a service is called outside the HTTP route.
 */
export function normalizeSignupLegalAcceptance(body = {}, now = new Date()) {
  const result = validateSignupLegalAcceptance(body, now);
  if (!result.valid) {
    throw new AppError(422, "Validation failed", true, {
      errors: result.errors.map((error) => ({
        type: "field",
        msg: error.msg,
        path: error.path,
        location: "body",
      })),
    });
  }
  return result.acceptance;
}

const versionValidator = (field, expected, message) =>
  body(field)
    .custom((value) => isMissingVersion(value) || isCurrentVersion(value, expected))
    .withMessage(message);

export const signupLegalValidators = [
  body("termsAccepted")
    .custom((value) => isTrue(value))
    .withMessage(SIGNUP_LEGAL_ERRORS.termsRequired),
  body("ageConfirmed")
    .custom((value) => isTrue(value))
    .withMessage(SIGNUP_LEGAL_ERRORS.ageRequired),
  versionValidator(
    "termsVersion",
    SIGNUP_LEGAL_VERSIONS.termsVersion,
    SIGNUP_LEGAL_ERRORS.termsVersionInvalid,
  ),
  versionValidator(
    "privacyVersion",
    SIGNUP_LEGAL_VERSIONS.privacyVersion,
    SIGNUP_LEGAL_ERRORS.privacyVersionInvalid,
  ),
];
