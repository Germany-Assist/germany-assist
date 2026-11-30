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

export const validatePassword = (password) => {
  if (!password) return "Password is required";
  if (password.length < 8) return "Password must be at least 8 characters long";
  if (!/[A-Z]/.test(password)) return "Password must contain at least one uppercase letter";
  if (!/[a-z]/.test(password)) return "Password must contain at least one lowercase letter";
  if (!/[0-9]/.test(password)) return "Password must contain at least one number";
  if (!/[^a-zA-Z0-9]/.test(password)) return "Password must contain at least one special character";
  return "";
};

export const validateField = (field, value, role, subRole, formData) => {
  let error = "";
  const text = typeof value === "string" ? value : "";
  switch (field) {
    case "firstName":
      if (!text.trim()) error = "First name is required";
      else if (countCharacters(text.trim()) > 50)
        error = "First name must be 50 characters or fewer";
      else if (!validateName(text))
        error = "First name can only contain letters, spaces, hyphens and apostrophes";
      break;
    case "lastName":
      if (!text.trim()) error = "Last name is required";
      else if (countCharacters(text.trim()) > 50)
        error = "Last name must be 50 characters or fewer";
      else if (!validateName(text))
        error = "Last name can only contain letters, spaces, hyphens and apostrophes";
      break;
    case "email":
      if (!text.trim()) error = "Email is required";
      else if (!validateEmail(text.trim())) error = "Invalid email format";
      break;
    case "phone":
      if (!text.trim()) error = "Phone number is required";
      else if (!validatePhone(text))
        error = "Enter a valid phone number including your country code (e.g. +49 151 23456789)";
      break;
    case "password":
      error = validatePassword(value);
      break;
    case "confirmPassword":
      if (!value) error = "Please confirm your password";
      else if (formData.password !== value)
        error = "Passwords do not match";
      break;
    case "nationality":
      if (!value) error = "Please select your nationality";
      break;
    case "countryOfResidence":
      if (!value) error = "Please select your country of residence";
      break;
    case "companyName":
      if (!text.trim()) {
        if (role === "provider" && subRole === "company") {
          error = "Company name is required";
        }
      } else if (countCharacters(text.trim()) > 100) {
        error = "Company name must be 100 characters or fewer";
      }
      break;
    default:
      break;
  }
  return error;
};
