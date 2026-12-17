import { body } from "express-validator";
import {
  ACCOUNT_DELETION_LOCALES,
  ACCOUNT_DELETION_MAX_ADMIN_NOTE,
  ACCOUNT_DELETION_MAX_REASON_TEXT,
  ACCOUNT_DELETION_REASON_CATEGORIES,
} from "./accountDeletion.constants.js";

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;
const CONTROL_CHARS_MULTILINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

const optionalLocale = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" &&
    !CONTROL_CHARS.test(value) &&
    (value.trim() === "" || ACCOUNT_DELETION_LOCALES.includes(value.trim())));

const optionalBoundedString = (max) => (value) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.length <= max);

const optionalTrimmedCode = (max) => (value) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" &&
    !CONTROL_CHARS.test(value) &&
    value.trim().length <= max);

export const submitAccountDeletionValidator = [
  body("reasonCategory")
    .custom(
      (value) =>
        typeof value === "string" &&
        !CONTROL_CHARS.test(value) &&
        ACCOUNT_DELETION_REASON_CATEGORIES.includes(value.trim()),
    )
    .withMessage("Invalid reason category"),

  body("reasonText")
    .optional({ nullable: true })
    .custom(
      (value) =>
        value === null ||
        (typeof value === "string" &&
          !CONTROL_CHARS_MULTILINE.test(value) &&
          value.trim().length <= ACCOUNT_DELETION_MAX_REASON_TEXT),
    )
    .withMessage(
      `Reason text must be ${ACCOUNT_DELETION_MAX_REASON_TEXT} characters or fewer`,
    ),

  body("reasonText")
    .custom((value, { req }) => {
      const category =
        typeof req.body?.reasonCategory === "string"
          ? req.body.reasonCategory.trim()
          : "";
      if (category !== "other") return true;
      return typeof value === "string" && value.trim().length > 0;
    })
    .withMessage("Please describe your reason"),

  body("confirmationPhrase")
    .custom(
      (value) =>
        typeof value === "string" &&
        !CONTROL_CHARS.test(value) &&
        value.trim().length > 0 &&
        value.trim().length <= 100,
    )
    .withMessage("Confirmation phrase is required"),

  body("acknowledgements")
    .custom(
      (value) =>
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        value.gracePeriod === true &&
        value.immediateDeactivation === true &&
        value.financialRecordsRetained === true,
    )
    .withMessage("All acknowledgements must be accepted"),

  body("locale")
    .optional({ nullable: true })
    .custom(optionalLocale)
    .withMessage("Invalid locale"),

  body("password")
    .optional({ nullable: true })
    .custom(optionalBoundedString(500))
    .withMessage("Invalid password"),

  body("emailCode")
    .optional({ nullable: true })
    .custom(optionalTrimmedCode(32))
    .withMessage("Invalid email verification code"),

  body("totpCode")
    .optional({ nullable: true })
    .custom(optionalTrimmedCode(64))
    .withMessage("Invalid authentication code"),

  body("cancelToken")
    .optional({ nullable: true })
    .custom(optionalTrimmedCode(256))
    .withMessage("Invalid cancellation token"),
];

export const cancelAccountDeletionValidator = [
  body("locale")
    .optional({ nullable: true })
    .custom(optionalLocale)
    .withMessage("Invalid locale"),

  body("cancelToken")
    .optional({ nullable: true })
    .custom(optionalTrimmedCode(256))
    .withMessage("Invalid cancellation token"),
];

export const reauthCodeValidator = [
  body("locale")
    .optional({ nullable: true })
    .custom(optionalLocale)
    .withMessage("Invalid locale"),
];

const adminNoteField = () =>
  body("note")
    .custom(
      (value) =>
        typeof value === "string" &&
        !CONTROL_CHARS_MULTILINE.test(value) &&
        value.trim().length >= 1 &&
        value.trim().length <= ACCOUNT_DELETION_MAX_ADMIN_NOTE,
    )
    .withMessage(
      `Note is required and must be ${ACCOUNT_DELETION_MAX_ADMIN_NOTE} characters or fewer`,
    );

export const adminCancelDeletionValidator = [adminNoteField()];
export const adminDeletionNoteValidator = [adminNoteField()];

export default {
  submitAccountDeletionValidator,
  cancelAccountDeletionValidator,
  reauthCodeValidator,
  adminCancelDeletionValidator,
  adminDeletionNoteValidator,
};
