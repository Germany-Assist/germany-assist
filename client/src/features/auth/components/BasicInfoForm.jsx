import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowRight, Info } from "lucide-react";
import GoogleLoginButton from "./GoogleLoginButton";
import FormInput from "./FormInput";
import PasswordInput from "./PasswordInput";
import TermsCheckbox from "./TermsCheckbox";
import CountrySelect from "./CountrySelect";
import SignupStepHeader from "./SignupStepHeader";
import { checkEmailExists } from "../../../api/authService";
import {
  getErrorDetails,
  getErrorMessage,
} from "../../../api/errorMessages";
import { useT } from "../../../i18n";
import { validateField, validateEmail } from "../utils/validation";

const EMAIL_EXISTS_ERROR = "auth.validation.emailExists";
const TERMS_REQUIRED_ERROR = "auth.signup.termsRequired";

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  nationality: "",
  countryOfResidence: "",
  companyName: "",
};

const EMPTY_ERRORS = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  nationality: "",
  countryOfResidence: "",
  companyName: "",
  terms: "",
};

const VALIDATION_ORDER = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "nationality",
  "countryOfResidence",
  "password",
];
const VALIDATION_ORDER_WITH_COMPANY = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "companyName",
  "nationality",
  "countryOfResidence",
  "password",
];

const normalizeInitialValues = (source) => {
  if (!source) return { values: {}, termsAccepted: false };
  const raw =
    typeof FormData !== "undefined" && source instanceof FormData
      ? Object.fromEntries(source.entries())
      : source;
  const values = {};
  Object.keys(EMPTY_FORM).forEach((field) => {
    if (raw[field] !== undefined && raw[field] !== null) {
      values[field] = String(raw[field]);
    }
  });
  return {
    values,
    termsAccepted: raw.termsAccepted === true || raw.termsAccepted === "true",
  };
};

const serverFieldKey = (field, message) => {
  const text = String(message || "").toLowerCase();
  const labels = {
    firstName: "firstName",
    lastName: "lastName",
    email: "email",
    phone: "phone",
    password: "password",
    nationality: "nationality",
    countryOfResidence: "country",
    companyName: "company",
  };
  const prefix = labels[field];
  if (!prefix) return "";
  if (text.includes("required") || text.includes("not empty"))
    return `auth.validation.${prefix}Required`;
  if (text.includes("only contain") || text.includes("invalid"))
    return field === "phone"
      ? "auth.validation.phoneInvalid"
      : field === "email"
        ? "auth.validation.emailInvalid"
        : `auth.validation.${prefix}Invalid`;
  if (text.includes("characters") || text.includes("at most") || text.includes("fewer"))
    return `auth.validation.${prefix}Max`;
  if (text.includes("special")) return "auth.validation.passwordSpecial";
  if (text.includes("uppercase")) return "auth.validation.passwordUpper";
  if (text.includes("lowercase")) return "auth.validation.passwordLower";
  if (text.includes("number")) return "auth.validation.passwordNumber";
  if (text.includes("8 characters")) return "auth.validation.passwordMin";
  return "";
};

const BasicInfoForm = ({
  roleConfig,
  initialValues,
  onCreate,
  onDraftChange,
}) => {
  const t = useT();
  const initial = useMemo(
    () => normalizeInitialValues(initialValues),
    [initialValues],
  );
  const [formData, setFormData] = useState(() => ({
    ...EMPTY_FORM,
    ...initial.values,
  }));
  const [agreedToTerms, setAgreedToTerms] = useState(initial.termsAccepted);
  const [errors, setErrors] = useState(EMPTY_ERRORS);
  const [submitError, setSubmitError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isCompany = roleConfig?.id === "company";

  // Passwords are intentionally never persisted, so warn before a reload or
  // tab close would discard a password that was already entered.
  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (!formData.password || isSubmitting) return undefined;
      event.preventDefault();
      event.returnValue = "";
      return "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [formData.password, isSubmitting]);

  const persistValues = (nextValues, nextTerms = agreedToTerms) => {
    onDraftChange?.({
      ...nextValues,
      companyName: isCompany ? nextValues.companyName : "",
      termsAccepted: nextTerms,
    });
  };

  const updateField = (field, value) => {
    const nextValues = { ...formData, [field]: value };
    setFormData(nextValues);
    persistValues(nextValues);

    const fieldError = validateField(field, value, roleConfig, nextValues);
    setErrors((prev) => {
      const nextErrors = { ...prev, [field]: fieldError };
      if (field !== "email" && prev.email === EMAIL_EXISTS_ERROR) {
        nextErrors.email = prev.email;
      }
      return nextErrors;
    });

    if (field === "email" && fieldError === "") {
      setSubmitError("");
      setErrors((prev) =>
        prev.email === EMAIL_EXISTS_ERROR ? { ...prev, email: "" } : prev,
      );
    }
  };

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
      }
    } catch (err) {
      console.error("Failed to check email:", err);
    } finally {
      setCheckingEmail(false);
    }
  };

  const handleGoogleResponse = (response) => {
    setSubmitError("");
    if (!response?.success) {
      if (response?.message) setSubmitError(response.message);
      return;
    }

    const nextValues = {
      ...formData,
      firstName: response.firstName || formData.firstName,
      lastName: response.lastName || formData.lastName,
      email: response.email || formData.email,
      phone: response.phone || formData.phone,
    };
    setFormData(nextValues);
    persistValues(nextValues);

    const fieldsToValidate = ["firstName", "lastName", "email", "phone"];
    setErrors((prev) => {
      const nextErrors = { ...prev };
      fieldsToValidate.forEach((field) => {
        if (nextValues[field]) {
          nextErrors[field] = validateField(
            field,
            nextValues[field],
            roleConfig,
          );
        }
      });
      return nextErrors;
    });
  };

  const validateForm = () => {
    const nextErrors = { ...EMPTY_ERRORS };
    let isValid = true;
    const fields = isCompany
      ? VALIDATION_ORDER_WITH_COMPANY
      : VALIDATION_ORDER;
    const invalidFields = [];

    fields.forEach((field) => {
      const error = validateField(field, formData[field], roleConfig);
      if (error) {
        nextErrors[field] = error;
        isValid = false;
        invalidFields.push(field);
      }
    });

    if (!agreedToTerms) {
      nextErrors.terms = TERMS_REQUIRED_ERROR;
      isValid = false;
    }

    setErrors(nextErrors);

    if (!isValid) {
      const firstInvalidField = invalidFields[0];
      window.requestAnimationFrame(() => {
        const target = firstInvalidField
          ? document.getElementById(`signup-${firstInvalidField}`) ||
            document.querySelector(`[name="${firstInvalidField}"]`)
          : null;
        if (target?.focus) {
          target.focus();
        } else if (!agreedToTerms) {
          document.querySelector('input[type="checkbox"]')?.focus();
        }
      });
    }

    return isValid;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    setSubmitError("");
    if (!validateForm()) return;

    const trimmedEmail = formData.email.trim();
    setCheckingEmail(true);
    try {
      const { exists } = await checkEmailExists(trimmedEmail);
      if (exists) {
        setErrors((prev) => ({ ...prev, email: EMAIL_EXISTS_ERROR }));
        return;
      }
    } catch (err) {
      console.error("Failed to check email:", err);
    } finally {
      setCheckingEmail(false);
    }

    const payload = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      email: trimmedEmail,
      phone: formData.phone.trim(),
      nationality: formData.nationality,
      countryOfResidence: formData.countryOfResidence,
      password: formData.password,
      companyName: isCompany ? formData.companyName.trim() : "",
      termsAccepted: true,
    };

    setIsSubmitting(true);
    try {
      await onCreate(payload);
    } catch (err) {
      const details = getErrorDetails(err);
      const mappedErrors = {};
      const unmatched = [];
      details.forEach((detail) => {
        const path = String(detail.path || "").split(".").pop();
        if (
          VALIDATION_ORDER.includes(path) ||
          VALIDATION_ORDER_WITH_COMPANY.includes(path)
        ) {
          const key = serverFieldKey(path, detail.msg);
          if (key) {
            mappedErrors[path] = key;
            return;
          }
        }
        unmatched.push(detail.msg);
      });
      if (Object.keys(mappedErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...mappedErrors }));
      }
      const message =
        unmatched.length > 0
          ? [...new Set(unmatched)].join("\n")
          : getErrorMessage(err, t("common.error"));
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputBaseStyle =
    "min-h-11 w-full rounded-lg border border-ink-300 bg-white px-3.5 text-[14px] text-ink-900 outline-none transition-colors placeholder:text-ink-500 focus:border-brand-700 focus:ring-1 focus:ring-brand-700";

  const googleButtonStyle =
    "flex min-h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-ink-300 bg-white text-sm font-medium text-ink-900 transition-colors hover:border-brand-600 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

  const pending = checkingEmail || isSubmitting;

  return (
    <div className="w-full max-w-[560px] animate-fade-up text-left">
      <SignupStepHeader
        title={t(roleConfig.headingKey)}
        subtitle={t(roleConfig.subtitleKey)}
        roleConfig={roleConfig}
        backTo="/signup"
        backLabel={t("auth.basic.backToRole")}
      />

      {submitError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span className="whitespace-pre-line">{submitError}</span>
        </div>
      )}

      <div className="mb-3">
        <GoogleLoginButton
          authStyle={googleButtonStyle}
          handleGoogleResponse={handleGoogleResponse}
          setError={setSubmitError}
        />
        <p className="mt-2 text-[12px] leading-relaxed text-ink-600">
          {t("auth.signup.googleHelper")}
        </p>
      </div>

      <div className="relative mb-6 flex items-center">
        <div className="flex-grow border-t border-paper-line"></div>
        <span className="mx-4 flex-shrink text-xs font-medium text-ink-600">
          {t("auth.basic.orEmail")}
        </span>
        <div className="flex-grow border-t border-paper-line"></div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <h2 className="mb-4 border-b border-paper-line pb-2 text-[15px] font-semibold text-ink-900">
          {t("auth.basic.sectionAbout")}
        </h2>

        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormInput
            label={t("common.firstName")}
            value={formData.firstName}
            onChange={(value) => updateField("firstName", value)}
            placeholder={t("auth.basic.firstNamePlaceholder")}
            required
            error={errors.firstName ? t(errors.firstName) : ""}
            inputBaseStyle={inputBaseStyle}
            autoComplete="given-name"
            name="firstName"
          />
          <FormInput
            label={t("common.lastName")}
            value={formData.lastName}
            onChange={(value) => updateField("lastName", value)}
            placeholder={t("auth.basic.lastNamePlaceholder")}
            required
            error={errors.lastName ? t(errors.lastName) : ""}
            inputBaseStyle={inputBaseStyle}
            autoComplete="family-name"
            name="lastName"
          />
        </div>
        <p className="mb-4 text-[12px] leading-relaxed text-ink-600">
          {t("auth.basic.nameHint")}
        </p>

        <div className="mb-4 flex flex-col gap-4">
          <FormInput
            label={t("common.email")}
            type="email"
            value={formData.email}
            onChange={(value) => updateField("email", value)}
            onBlur={() => handleEmailCheck(formData.email.trim())}
            placeholder={t("auth.basic.emailPlaceholder")}
            required
            error={errors.email ? t(errors.email) : ""}
            inputBaseStyle={inputBaseStyle}
            autoComplete="email"
            name="email"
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
            autoComplete="tel"
            name="phone"
          />
        </div>

        {isCompany && (
          <div className="mb-4">
            <FormInput
              label={t("auth.basic.companyLabel")}
              value={formData.companyName}
              onChange={(value) => updateField("companyName", value)}
              placeholder={t("auth.basic.companyPlaceholder")}
              required
              error={errors.companyName ? t(errors.companyName) : ""}
              inputBaseStyle={inputBaseStyle}
              autoComplete="organization"
              name="companyName"
            />
          </div>
        )}

        <div className="mb-2 grid grid-cols-1 gap-4 md:grid-cols-2">
          <CountrySelect
            id="signup-nationality"
            name="nationality"
            label={t("common.nationality")}
            value={formData.nationality}
            onChange={(value) => updateField("nationality", value)}
            placeholder={t("auth.basic.nationalityPlaceholder")}
            required
            error={errors.nationality ? t(errors.nationality) : ""}
          />
          <CountrySelect
            id="signup-countryOfResidence"
            name="countryOfResidence"
            label={t("common.countryOfResidence")}
            value={formData.countryOfResidence}
            onChange={(value) => updateField("countryOfResidence", value)}
            placeholder={t("auth.basic.countryPlaceholder")}
            required
            error={
              errors.countryOfResidence ? t(errors.countryOfResidence) : ""
            }
          />
        </div>
        <p className="mb-6 flex items-start gap-2 text-[12px] leading-relaxed text-ink-600">
          <Info
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-600"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span>{t("auth.basic.whyWeAsk")}</span>
        </p>

        <h2 className="mb-4 border-b border-paper-line pb-2 text-[15px] font-semibold text-ink-900">
          {t("auth.basic.sectionAccount")}
        </h2>

        <div className="mb-2">
          <PasswordInput
            label={t("common.password")}
            value={formData.password}
            onChange={(value) => updateField("password", value)}
            placeholder={t("auth.basic.passwordPlaceholder")}
            required
            error={errors.password ? t(errors.password) : ""}
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword((value) => !value)}
            showStrength
            hint={t("auth.basic.passwordHint")}
            inputBaseStyle={inputBaseStyle}
            name="password"
          />
        </div>

        <TermsCheckbox
          checked={agreedToTerms}
          onChange={(value) => {
            setAgreedToTerms(value);
            persistValues(formData, value);
            setErrors((prev) => ({
              ...prev,
              terms: value ? "" : TERMS_REQUIRED_ERROR,
            }));
          }}
          error={errors.terms ? t(errors.terms) : ""}
        />

        <button
          type="submit"
          disabled={pending}
          className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-solid py-3 text-sm font-semibold text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {checkingEmail
            ? t("auth.basic.checkingEmail")
            : isSubmitting
              ? t("auth.basic.submitting")
              : (
                  <>
                    {t("auth.basic.submit")}
                    <ArrowRight
                      className="h-4 w-4 rtl:rotate-180"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </>
                )}
        </button>
      </form>
    </div>
  );
};

export default BasicInfoForm;
