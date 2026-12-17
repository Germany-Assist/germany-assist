import React, { useId } from "react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import "./phoneInput.css";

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
  readOnly = false,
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
    readOnly,
    "aria-invalid": error ? "true" : "false",
    "aria-readonly": readOnly ? "true" : undefined,
    "aria-describedby": describedBy,
  };

  return (
    <div className="w-full">
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-[13px] font-medium text-ink-800"
      >
        {label} {required && <span className="text-red-700">*</span>}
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
            className:
              "PhoneInputInput bg-transparent text-ink-900 outline-none placeholder:text-ink-500",
          }}
          className={`phone-input-container ${inputBaseStyle} ${
            error
              ? "border-red-500 ring-1 ring-red-500"
              : "border-ink-300 focus-within:border-brand-700 focus-within:ring-1 focus-within:ring-brand-700"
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
            readOnly ? "cursor-default bg-paper-subtle" : ""
          } ${
            error
              ? "border-red-500 focus:border-red-500"
              : "border-ink-300 focus:border-brand-700"
          }`}
        />
      )}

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
    </div>
  );
};

export default FormInput;
