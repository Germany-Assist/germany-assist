import React, { useId } from "react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";

const FormInput = ({
  label,
  value,
  onChange,
  onBlur,
  onInput,
  type = "text",
  placeholder,
  required = false,
  error = "",
  inputBaseStyle,
  autoComplete,
  name,
  id,
  inputMode,
  disabled = false,
  hint,
}) => {
  const generatedId = useId();
  const inputId = id || `${generatedId}-input`;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") ||
    undefined;

  const handlePhoneChange = (val) => {
    if (onChange) onChange(val);
    if (onInput) onInput(val);
  };

  const handleStandardInput = (e) => {
    if (onInput) onInput(e.target.value);
    if (onChange) onChange(e.target.value);
  };

  const sharedFieldProps = {
    id: inputId,
    name: name || inputId,
    required,
    disabled,
    "aria-invalid": error ? "true" : "false",
    "aria-describedby": describedBy,
  };

  return (
    <div className="w-full">
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-[13px] font-medium text-ink-900"
      >
        {label} {required && <span className="text-red-600">*</span>}
      </label>

      {type === "tel" ? (
        <PhoneInput
          international
          defaultCountry="DE"
          value={value}
          onChange={handlePhoneChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete || "tel"}
          disabled={disabled}
          numberInputProps={{
            ...sharedFieldProps,
            inputMode: "tel",
            // UA form-control backgrounds do not follow our tokens.
            className: "PhoneInputInput bg-transparent text-ink-900 outline-none",
          }}
          className={`phone-input-container ${inputBaseStyle} ${
            error
              ? "border-red-500 ring-1 ring-red-500"
              : "border-paper-line focus-within:border-brand-700 focus-within:ring-1 focus-within:ring-brand-700"
          }`}
        />
      ) : (
        <input
          {...sharedFieldProps}
          type={type}
          value={value}
          onChange={handleStandardInput}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          className={`${inputBaseStyle} ${
            error
              ? "border-red-500 focus:border-red-500"
              : "border-paper-line focus:border-brand-700"
          }`}
        />
      )}

      {hint && !error && (
        <p id={hintId} className="ml-0.5 mt-1.5 text-[11.5px] text-ink-500">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="ml-0.5 mt-1.5 text-[11.5px] text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
};

export default FormInput;
