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
        className="block text-sm font-medium text-[#111827] mb-1"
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
          }}
          className={`phone-input-container ${inputBaseStyle} ${
            error
              ? "border-red-500 ring-1 ring-red-500"
              : "border-[#E5E7EB] focus-within:border-[#024CEE] focus-within:ring-1 focus-within:ring-[#024CEE]"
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
              : "border-[#E5E7EB] focus:border-[#024CEE]"
          }`}
        />
      )}

      {hint && !error && (
        <p id={hintId} className="text-xs text-[#6B7280] mt-1 ml-1">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs text-red-600 mt-1 ml-1"
        >
          {error}
        </p>
      )}
    </div>
  );
};

export default FormInput;
