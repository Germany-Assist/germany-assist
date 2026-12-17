import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowRight, CheckCircle2, Info } from "lucide-react";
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
import { useAuth } from "../../../contexts/AuthContext";
import { useT } from "../../../i18n";
import { validateField, validateEmail } from "../utils/validation";

const EMAIL_EXISTS_ERROR = "auth.validation.emailExists";
const TERMS_REQUIRED_ERROR = "auth.signup.termsRequired";
const AGE_REQUIRED_ERROR = "auth.signup.ageRequired";

// Current legal document versions sent with signup acceptance evidence.
// Keep in sync with server/src/modules/auth/signupLegal.js.
const SIGNUP_TERMS_VERSION = "2026-12-17";
const SIGNUP_PRIVACY_VERSION = "2026-12-17";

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
  age: "",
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
  if (!source) {
    return { values: {}, termsAccepted: false, ageConfirmed: false };
  }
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
    ageConfirmed: raw.ageConfirmed === true || raw.ageConfirmed === "true",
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
  const { googleSignupIntent, discardGoogleSignupIntent } = useAuth();
  const isGoogleSignup = Boolean(
    googleSignupIntent?.signupTicket && googleSignupIntent?.profile?.email,
  );
  const googleProfile = isGoogleSignup ? googleSignupIntent.profile : null;
  const initial = useMemo(
    () => normalizeInitialValues(initialValues),
    [initialValues],
  );
  const [formData, setFormData] = useState(() => ({
    ...EMPTY_FORM,
    ...initial.values,
    ...(googleProfile
      ? {
          firstName: googleProfile.firstName || initial.values.firstName || "",
          lastName: googleProfile.lastName || initial.values.lastName || "",
          email: googleProfile.email,
          password: "",
        }
      : {}),
  }));
  const [agreedToTerms, setAgreedToTerms] = useState(initial.termsAccepted);
  const [ageConfirmed, setAgeConfirmed] = useState(initial.ageConfirmed);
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
      if (isGoogleSignup || !formData.password || isSubmitting) return undefined;
      event.preventDefault();
      event.returnValue = "";
      return "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [formData.password, isGoogleSignup, isSubmitting]);

  const persistValues = (
    nextValues,
    nextTerms = agreedToTerms,
    nextAge = ageConfirmed,
  ) => {
    onDraftChange?.({
      ...nextValues,
      companyName: isCompany ? nextValues.companyName : "",
      termsAccepted: nextTerms,
      ageConfirmed: nextAge,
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

  const validateForm = () => {
    const nextErrors = { ...EMPTY_ERRORS };
    let isValid = true;
    const fields = (
      isCompany ? VALIDATION_ORDER_WITH_COMPANY : VALIDATION_ORDER
    ).filter((field) => !isGoogleSignup || field !== "password");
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

    if (!ageConfirmed) {
      nextErrors.age = AGE_REQUIRED_ERROR;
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
          document.querySelector('input[name="termsAccepted"]')?.focus();
        } else if (!ageConfirmed) {
          document.querySelector('input[name="ageConfirmed"]')?.focus();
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
    if (!isGoogleSignup) {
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
    }

    const payload = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      email: trimmedEmail,
      phone: formData.phone.trim(),
      nationality: formData.nationality,
      countryOfResidence: formData.countryOfResidence,
      password: isGoogleSignup ? undefined : formData.password,
      companyName: isCompany ? formData.companyName.trim() : "",
      termsAccepted: agreedToTerms === true,
      ageConfirmed: ageConfirmed === true,
      termsVersion: SIGNUP_TERMS_VERSION,
      privacyVersion: SIGNUP_PRIVACY_VERSION,
    };
    if (isGoogleSignup) {
      payload.googleSignupTicket = googleSignupIntent.signupTicket;
    }

    setIsSubmitting(true);
    try {
      await onCreate(payload);
    } catch (err) {
      const details = getErrorDetails(err);
      const mappedErrors = {};
      const unmatched = [];
      details.forEach((detail) => {
        const path = String(detail.path || "").split(".").pop();
        if (path === "termsAccepted") {
          mappedErrors.terms = TERMS_REQUIRED_ERROR;
          return;
        }
        if (path === "ageConfirmed") {
          mappedErrors.age = AGE_REQUIRED_ERROR;
          return;
        }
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

      {isGoogleSignup && (
        <div
          role="status"
          className="mb-5 flex items-start gap-3 rounded-xl border border-paper-line bg-paper-subtle p-3.5"
        >
          <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-paper-line bg-white text-brand-800">
            <CheckCircle2
              className="h-4 w-4"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-ink-950">
              {t("auth.google.accountSecured")}
            </p>
            <p
              dir="ltr"
              className="mt-0.5 break-all text-[13px] text-ink-700"
            >
              {googleSignupIntent.profile.email}
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-600">
              {t("auth.basic.googleHelper")}
            </p>
            <button
              type="button"
              onClick={() => {
                discardGoogleSignupIntent();
                setSubmitError("");
                setFormData((current) => ({ ...current, password: "" }));
                setErrors((current) => ({ ...current, password: "" }));
              }}
              className="mt-1 inline-flex min-h-11 items-center px-1 text-[12px] font-medium text-brand-800 underline underline-offset-2 hover:text-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              {t("auth.google.useEmailInstead")}
            </button>
          </div>
        </div>
      )}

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
            onBlur={
              isGoogleSignup
                ? undefined
                : () => handleEmailCheck(formData.email.trim())
            }
            placeholder={t("auth.basic.emailPlaceholder")}
            required
            readOnly={isGoogleSignup}
            hint={isGoogleSignup ? t("auth.google.emailLocked") : undefined}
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

        {isGoogleSignup ? (
          <p className="mb-4 text-[13px] leading-relaxed text-ink-600">
            {t("auth.basic.googleNoPassword")}
          </p>
        ) : (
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
        )}

        <TermsCheckbox
          checked={agreedToTerms}
          onChange={(value) => {
            setAgreedToTerms(value);
            persistValues(formData, value, ageConfirmed);
            setErrors((prev) => ({
              ...prev,
              terms: value ? "" : TERMS_REQUIRED_ERROR,
            }));
          }}
          error={errors.terms ? t(errors.terms) : ""}
          ageConfirmed={ageConfirmed}
          onAgeChange={(value) => {
            setAgeConfirmed(value);
            persistValues(formData, agreedToTerms, value);
            setErrors((prev) => ({
              ...prev,
              age: value ? "" : AGE_REQUIRED_ERROR,
            }));
          }}
          ageError={errors.age ? t(errors.age) : ""}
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
