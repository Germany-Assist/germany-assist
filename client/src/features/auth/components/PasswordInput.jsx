import React, { useId } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import { useT } from "../../../i18n";

const getPasswordStrength = (password) => {
  let s = 0;
  if (password.length >= 8) s++;
  if (/[A-Z]/.test(password)) s++;
  if (/[a-z]/.test(password)) s++;
  if (/[0-9]/.test(password)) s++;
  if (/[^A-Za-z0-9]/.test(password)) s++;
  return s;
};

const PasswordInput = ({
  label,
  value,
  onChange,
  placeholder,
  required = false,
  error = "",
  showPassword,
  onTogglePassword,
  showStrength = false,
  inputBaseStyle,
  autoComplete = "new-password",
  name,
  id,
  hint,
}) => {
  const t = useT();
  const generatedId = useId();
  const inputId = id || `${generatedId}-password`;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") ||
    undefined;

  const inputStyle =
    inputBaseStyle ||
    "w-full min-h-11 rounded-lg border border-ink-300 bg-white px-3.5 text-[14px] text-ink-900 outline-none transition-colors placeholder:text-ink-500 focus:border-brand-700 focus:ring-1 focus:ring-brand-700";

  const requirements = [
    { key: "chars", labelKey: "auth.password.chars", met: value.length >= 8 },
    { key: "upper", labelKey: "auth.password.upper", met: /[A-Z]/.test(value) },
    { key: "lower", labelKey: "auth.password.lower", met: /[a-z]/.test(value) },
    {
      key: "number",
      labelKey: "auth.password.number",
      met: /[0-9]/.test(value),
    },
    {
      key: "special",
      labelKey: "auth.password.special",
      met: /[^A-Za-z0-9]/.test(value),
    },
  ];

  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-sm font-medium text-ink-800"
      >
        {label} {required && <span className="text-red-600">*</span>}
      </label>
      <div className="relative">
        <input
          id={inputId}
          name={name}
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={describedBy}
          className={`${inputStyle} pe-12 ${
            error
              ? "border-red-500 focus:border-red-500"
              : "border-ink-300 focus:border-brand-700"
          }`}
        />
        <button
          type="button"
          onClick={onTogglePassword}
          aria-label={
            showPassword ? t("common.hidePassword") : t("common.showPassword")
          }
          aria-pressed={Boolean(showPassword)}
          className="absolute end-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink-500 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          {showPassword ? (
            <EyeOff size={17} aria-hidden="true" />
          ) : (
            <Eye size={17} aria-hidden="true" />
          )}
        </button>
      </div>
      {hint && !error && (
        <p id={hintId} className="ms-0.5 mt-1.5 text-xs text-ink-600">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="ms-0.5 mt-1.5 text-xs text-red-700"
        >
          {error}
        </p>
      )}
      {showStrength && (
        <>
          {value && (
            <div className="mt-2 flex gap-1" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className={`h-px flex-1 transition-colors duration-300 ${
                    i <= getPasswordStrength(value) ? "bg-solid" : "bg-ink-100"
                  }`}
                />
              ))}
            </div>
          )}
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
            {requirements.map((req) => (
              <span
                key={req.key}
                className={`inline-flex items-center gap-1.5 font-sans text-xs ${
                  req.met ? "text-ink-700" : "text-ink-500"
                }`}
              >
                <span
                  className={`flex h-3 w-3 items-center justify-center rounded-full border ${
                    req.met
                      ? "border-solid bg-solid text-white"
                      : "border-ink-300"
                  }`}
                  aria-hidden="true"
                >
                  {req.met && <Check className="h-2 w-2" strokeWidth={3} />}
                </span>
                {t(req.labelKey)}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default PasswordInput;
