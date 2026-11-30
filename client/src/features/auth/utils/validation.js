import { isValidPhoneNumber } from "libphonenumber-js";

// Unicode-aware: letters from any script (Latin with umlauts/accents, Arabic,
// Cyrillic, CJK, Greek, …), combining marks, plus the punctuation that appears
// in real names (spaces, hyphens, apostrophes, periods and the Arabic tatweel).
const NAME_PATTERN = /^[\p{L}\p{M}\u0640'’ʼ.\-\s]+$/u;

const countCharacters = (value) => Array.from(value).length;

export const validateName = (name) => {
  const value = String(name ?? "").trim();
  if (!value) return false;
  return NAME_PATTERN.test(value);
};

export const validateEmail = (email) => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

/**
 * Accepts E.164 numbers (what the phone input produces) and validates them
 * against libphonenumber metadata. Falls back to a permissive international
 * rule for numbers typed without a leading "+".
 */
export const validatePhone = (phone) => {
  const value = String(phone ?? "").trim();
  if (!value) return false;

  if (value.startsWith("+")) {
    const normalized = value.replace(/[\s().-]/g, "");
    try {
      return isValidPhoneNumber(normalized);
    } catch {
      return false;
    }
  }

  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
};

// Validation helpers return translation keys; the form translates them.
export const validatePassword = (password) => {
  if (!password) return "auth.validation.passwordRequired";
  if (password.length < 8) return "auth.validation.passwordMin";
  if (!/[A-Z]/.test(password)) return "auth.validation.passwordUpper";
  if (!/[a-z]/.test(password)) return "auth.validation.passwordLower";
  if (!/[0-9]/.test(password)) return "auth.validation.passwordNumber";
  if (!/[^a-zA-Z0-9]/.test(password))
    return "auth.validation.passwordSpecial";
  return "";
};

export const validateField = (field, value, role, subRole, formData) => {
  let error = "";
  const text = typeof value === "string" ? value : "";
  switch (field) {
    case "firstName":
      if (!text.trim()) error = "auth.validation.firstNameRequired";
      else if (countCharacters(text.trim()) > 50)
        error = "auth.validation.firstNameMax";
      else if (!validateName(text))
        error = "auth.validation.firstNameInvalid";
      break;
    case "lastName":
      if (!text.trim()) error = "auth.validation.lastNameRequired";
      else if (countCharacters(text.trim()) > 50)
        error = "auth.validation.lastNameMax";
      else if (!validateName(text))
        error = "auth.validation.lastNameInvalid";
      break;
    case "email":
      if (!text.trim()) error = "auth.validation.emailRequired";
      else if (!validateEmail(text.trim()))
        error = "auth.validation.emailInvalid";
      break;
    case "phone":
      if (!text.trim()) error = "auth.validation.phoneRequired";
      else if (!validatePhone(text)) error = "auth.validation.phoneInvalid";
      break;
    case "password":
      error = validatePassword(value);
      break;
    case "confirmPassword":
      if (!value) error = "auth.validation.confirmRequired";
      else if (formData.password !== value)
        error = "auth.validation.passwordsMismatch";
      break;
    case "nationality":
      if (!value) error = "auth.validation.nationalityRequired";
      break;
    case "countryOfResidence":
      if (!value) error = "auth.validation.countryRequired";
      break;
    case "companyName":
      if (!text.trim()) {
        if (role === "provider" && subRole === "company") {
          error = "auth.validation.companyRequired";
        }
      } else if (countCharacters(text.trim()) > 100) {
        error = "auth.validation.companyMax";
      }
      break;
    default:
      break;
  }
  return error;
};
