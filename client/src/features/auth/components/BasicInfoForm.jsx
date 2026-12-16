import React, { useState, useEffect } from "react";
import { AlertCircle, ArrowLeft, ArrowRight } from "lucide-react";
import GoogleLoginButton from "./GoogleLoginButton";
import FormInput from "./FormInput";
import PasswordInput from "./PasswordInput";
import TermsCheckbox from "./TermsCheckbox";
import SectionHeader from "./SectionHeader";
import CountrySelect from "./CountrySelect";
import { checkEmailExists } from "../../../api/authService";
import { useT } from "../../../i18n";
import { validateField, validateEmail } from "../utils/validation";

const EMAIL_EXISTS_ERROR = "auth.validation.emailExists";
const TERMS_REQUIRED_ERROR = "auth.signup.termsRequired";

const initialFormData = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  nationality: "",
  countryOfResidence: "",
  companyName: "",
  profileImage: null,
  about: "",
  idDocument: null,
  proofOfResidence: null,
  businessRegistration: null,
  termsAccepted: false,
};

const initialErrors = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  nationality: "",
  countryOfResidence: "",
  companyName: "",
  about: "",
  terms: "",
  general: "",
};

const TEXT_FIELDS = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "password",
  "confirmPassword",
  "nationality",
  "countryOfResidence",
  "companyName",
  "about",
];

const createFormData = (data) => {
  const formData = new FormData();
  Object.keys(data).forEach((key) => {
    const value = data[key];
    if (value instanceof File) {
      formData.append(key, value);
    } else if (value !== null && value !== undefined && value !== "") {
      formData.append(key, value);
    }
  });
  // Keep the consent state so going back and forward does not silently drop it.
  formData.set("termsAccepted", data.termsAccepted ? "true" : "false");
  return formData;
};

const normalizeInitialValues = (source) => {
  if (!source) return null;
  if (source instanceof FormData) {
    return Object.fromEntries(source.entries());
  }
  return source;
};

const BasicInfoForm = ({
  role,
  subRole,
  onBack,
  onContinue,
  error,
  setError,
  initialValues,
}) => {
  const t = useT();
  const [formData, setFormData] = useState(initialFormData);
  const [errors, setErrors] = useState(initialErrors);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);

  // Sync with initialValues when provided (e.g., when going back)
  useEffect(() => {
    const values = normalizeInitialValues(initialValues);
    if (!values) return;

    setFormData((prev) => {
      const next = { ...prev };
      TEXT_FIELDS.forEach((field) => {
        if (values[field] !== undefined && values[field] !== null) {
          next[field] = String(values[field]);
        }
      });
      [
        "profileImage",
        "about",
        "idDocument",
        "proofOfResidence",
        "businessRegistration",
      ].forEach((field) => {
        if (values[field] !== undefined) next[field] = values[field];
      });
      return next;
    });

    if (values.termsAccepted === true || values.termsAccepted === "true") {
      setAgreedToTerms(true);
    }
  }, [initialValues]);

  const handleEmailCheck = async (email) => {
    if (!email || !validateEmail(email)) return;
    setCheckingEmail(true);
    try {
      const { exists } = await checkEmailExists(email);
      if (exists) {
        setErrors((prev) => ({
          ...prev,
          email: EMAIL_EXISTS_ERROR,
        }));
      } else {
        setErrors((prev) => ({
          ...prev,
          email: prev.email === EMAIL_EXISTS_ERROR ? "" : prev.email,
        }));
      }
    } catch (err) {
      console.error("Failed to check email:", err);
    } finally {
      setCheckingEmail(false);
    }
  };

  const inputBaseStyle =
    "w-full rounded-xl border border-ink-300 bg-white px-3 py-2.5 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700";

  const updateField = (field, value) => {
    const newFormData = { ...formData, [field]: value };
    setFormData(newFormData);

    const fieldError = validateField(field, value, role, subRole, newFormData);
    setErrors((prev) => {
      const newErrors = { ...prev, [field]: fieldError };
      if (field !== "email" && prev.email === EMAIL_EXISTS_ERROR) {
        newErrors.email = prev.email;
      }
      return newErrors;
    });

    if (field === "email" && fieldError === "") {
      setError(null);
    }
  };

  const handleGoogleResponse = async (response) => {
    setError(null);
    if (!response.success) {
      setError(response.message);
      return;
    }

    const newFormData = {
      ...formData,
      firstName: response.firstName || formData.firstName,
      lastName: response.lastName || formData.lastName,
      email: response.email || formData.email,
      phone: response.phone || formData.phone,
      profileImage: response.profilePicture?.url || formData.profileImage,
    };

    setFormData(newFormData);

    const fieldsToValidate = ["firstName", "lastName", "email", "phone"];
    const newErrors = { ...errors };
    fieldsToValidate.forEach((field) => {
      if (response[field]) {
        newErrors[field] = validateField(
          field,
          response[field],
          role,
          subRole,
          newFormData,
        );
      }
    });
    setErrors(newErrors);
  };

  const validateForm = () => {
    const newErrors = { ...initialErrors };
    let isValid = true;

    Object.keys(formData).forEach((field) => {
      const error = validateField(
        field,
        formData[field],
        role,
        subRole,
        formData,
      );
      if (error) {
        newErrors[field] = error;
        isValid = false;
      }
    });

    if (!agreedToTerms) {
      newErrors.terms = TERMS_REQUIRED_ERROR;
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    const email = formData.email.trim();
    setCheckingEmail(true);
    try {
      const { exists } = await checkEmailExists(email);
      if (exists) {
        setErrors((prev) => ({
          ...prev,
          email: EMAIL_EXISTS_ERROR,
        }));
        return;
      }
    } catch (err) {
      console.error("Failed to check email:", err);
    } finally {
      setCheckingEmail(false);
    }

    onContinue(createFormData({ ...formData, termsAccepted: agreedToTerms }));
  };

  return (
    <div className="w-full max-w-[560px] text-left px-4 sm:px-0 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-ink-300 bg-white px-3 py-1.5 text-sm text-ink-600 transition-colors hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
      >
        <ArrowLeft
          className="h-4 w-4 rtl:rotate-180"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        {t("common.back")}
      </button>

      <h1 className="mb-1 text-[22px] font-semibold leading-snug tracking-[-0.01em] text-ink-950">
        {role === "provider"
          ? subRole === "company"
            ? t("auth.basic.accountCompany")
            : t("auth.basic.accountFreelancer")
          : t("auth.role.guide.individualTitle")}
      </h1>

      <div className="mb-5 text-sm text-ink-600">
        {t("auth.basic.subtitle")}
      </div>

      {(error || errors.general) && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span>{error || errors.general}</span>
        </div>
      )}

      <div className="flex w-full justify-start pb-3 pt-3">
        <GoogleLoginButton
          authStyle="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-full border border-ink-300 bg-white text-sm font-medium text-ink-900 cursor-pointer transition-colors hover:border-brand-600 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          handleGoogleResponse={handleGoogleResponse}
        />
      </div>

      <div className="relative mb-6 flex items-center">
        <div className="flex-grow border-t border-paper-line"></div>
        <span className="mx-4 flex-shrink text-xs font-medium text-ink-500">
          {t("auth.basic.orEmail")}
        </span>
        <div className="flex-grow border-t border-paper-line"></div>
      </div>

      <div className="mb-5">
        <SectionHeader title={t("auth.basic.sectionBasic")} required />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <FormInput
            label={t("common.firstName")}
            value={formData.firstName}
            onChange={(value) => updateField("firstName", value)}
            placeholder={t("auth.basic.firstNamePlaceholder")}
            required
            error={errors.firstName ? t(errors.firstName) : ""}
            inputBaseStyle={inputBaseStyle}
          />
          <FormInput
            label={t("common.lastName")}
            value={formData.lastName}
            onChange={(value) => updateField("lastName", value)}
            placeholder={t("auth.basic.lastNamePlaceholder")}
            required
            error={errors.lastName ? t(errors.lastName) : ""}
            inputBaseStyle={inputBaseStyle}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <CountrySelect
            label={t("common.nationality")}
            value={formData.nationality}
            onChange={(value) => updateField("nationality", value)}
            placeholder={t("auth.basic.nationalityPlaceholder")}
            required
            error={errors.nationality ? t(errors.nationality) : ""}
            inputBaseStyle={inputBaseStyle}
          />
          <CountrySelect
            label={t("common.countryOfResidence")}
            value={formData.countryOfResidence}
            onChange={(value) => updateField("countryOfResidence", value)}
            placeholder={t("auth.basic.countryPlaceholder")}
            required
            error={
              errors.countryOfResidence ? t(errors.countryOfResidence) : ""
            }
            inputBaseStyle={inputBaseStyle}
          />
        </div>

        <p className="mb-4 mt-[-1rem] text-xs text-ink-500">
          {t("auth.basic.nameHint")}
        </p>

        <div className="flex flex-col gap-4 mb-6">
          <FormInput
            label={t("common.email")}
            type="email"
            value={formData.email}
            onChange={(value) => updateField("email", value)}
            onBlur={() => handleEmailCheck(formData.email)}
            placeholder={t("auth.basic.emailPlaceholder")}
            required
            error={errors.email ? t(errors.email) : ""}
            inputBaseStyle={inputBaseStyle}
            autoComplete="email"
          />
          <FormInput
            label={t("common.phone")}
            type="tel"
            value={formData.phone}
            onChange={(value) => updateField("phone", value)}
            placeholder={t("auth.basic.phonePlaceholder")}
            required
            error={errors.phone ? t(errors.phone) : ""}
            inputBaseStyle={inputBaseStyle}
          />
        </div>

        {role === "provider" && subRole === "company" && (
          <div className="mb-6">
            <FormInput
              label={t("common.companyName")}
              value={formData.companyName}
              onChange={(value) => updateField("companyName", value)}
              placeholder={t("auth.basic.companyPlaceholder")}
              required
              error={errors.companyName ? t(errors.companyName) : ""}
              inputBaseStyle={inputBaseStyle}
            />
          </div>
        )}

        <div className="flex flex-col gap-4 mb-6">
          <PasswordInput
            label={t("common.password")}
            value={formData.password}
            onChange={(value) => updateField("password", value)}
            placeholder={t("auth.basic.passwordPlaceholder")}
            required
            error={errors.password ? t(errors.password) : ""}
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword(!showPassword)}
            showStrength
            inputBaseStyle={inputBaseStyle}
          />
          <PasswordInput
            label={t("common.confirmPassword")}
            value={formData.confirmPassword}
            onChange={(value) => updateField("confirmPassword", value)}
            placeholder={t("auth.basic.confirmPlaceholder")}
            required
            error={errors.confirmPassword ? t(errors.confirmPassword) : ""}
            showPassword={showConfirmPassword}
            onTogglePassword={() =>
              setShowConfirmPassword(!showConfirmPassword)
            }
            inputBaseStyle={inputBaseStyle}
          />
        </div>

        <TermsCheckbox
          checked={agreedToTerms}
          onChange={(value) => {
            setAgreedToTerms(value);
            setErrors((prev) => ({
              ...prev,
              terms: value ? "" : TERMS_REQUIRED_ERROR,
            }));
          }}
          error={errors.terms ? t(errors.terms) : ""}
        />
      </div>

      <button
        type="button"
        onClick={handleSubmit}
        disabled={checkingEmail}
        className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
          checkingEmail
            ? "cursor-not-allowed bg-paper-subtle text-ink-600"
            : "cursor-pointer bg-solid text-on-solid hover:bg-solid-hover"
        }`}
      >
        {checkingEmail ? (
          t("auth.basic.checkingEmail")
        ) : (
          <>
            {t("common.continue")}
            <ArrowRight
              className="h-4 w-4 rtl:rotate-180"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </>
        )}
      </button>
    </div>
  );
};

export default BasicInfoForm;
