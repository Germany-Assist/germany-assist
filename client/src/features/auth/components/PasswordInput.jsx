import React, { useId } from "react";
import { Eye, EyeOff } from "lucide-react";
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
    "w-full py-2.5 px-3 border-2 border-[#E5E7EB] rounded-xl text-sm text-[#111827] bg-white outline-none transition-colors duration-300 focus:border-[#024CEE] focus:shadow-[0_0_0_3px_rgba(2,76,238,0.07)]";

  return (
    <div>
      <label
        htmlFor={inputId}
        className="block text-[0.8rem] font-medium text-[#111827] mb-1.5"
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
          className={`${inputStyle} pr-12 ${
            error
              ? "border-red-500 focus:border-red-500"
              : "border-[#E5E7EB] focus:border-[#024CEE]"
          }`}
        />
        <button
          type="button"
          onClick={onTogglePassword}
          aria-label={showPassword ? t("common.hidePassword") : t("common.showPassword")}
          aria-pressed={Boolean(showPassword)}
          className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#111827] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#024CEE] focus-visible:ring-offset-2"
        >
          {showPassword ? (
            <EyeOff size={18} aria-hidden="true" />
          ) : (
            <Eye size={18} aria-hidden="true" />
          )}
        </button>
      </div>
      {hint && !error && (
        <p id={hintId} className="text-[0.73rem] text-[#6B7280] mt-1 ml-1">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-[0.73rem] text-red-600 mt-[5px] ml-1"
        >
          {error}
        </p>
      )}
      {showStrength && value && (
        <>
          <div className="mt-2 flex gap-1 px-1" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className={`flex-1 h-1 rounded-full transition-all duration-500 ${
                  i <= getPasswordStrength(value)
                    ? i <= 1
                      ? "bg-[#49B7DF]"
                      : i <= 4
                        ? "bg-[#024CEE]"
                        : "bg-[#0229a8]"
                    : "bg-[#E5E7EB]"
                }`}
              />
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[0.65rem] ${value.length >= 8 ? "border-green-400 bg-green-50 text-green-700" : "border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280]"}`}>
              {value.length >= 8 ? "✓" : "○"} {t("auth.password.chars")}
            </span>
            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[0.65rem] ${/[A-Z]/.test(value) ? "border-green-400 bg-green-50 text-green-700" : "border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280]"}`}>
              {/[A-Z]/.test(value) ? "✓" : "○"} {t("auth.password.upper")}
            </span>
            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[0.65rem] ${/[a-z]/.test(value) ? "border-green-400 bg-green-50 text-green-700" : "border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280]"}`}>
              {/[a-z]/.test(value) ? "✓" : "○"} {t("auth.password.lower")}
            </span>
            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[0.65rem] ${/[0-9]/.test(value) ? "border-green-400 bg-green-50 text-green-700" : "border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280]"}`}>
              {/[0-9]/.test(value) ? "✓" : "○"} {t("auth.password.number")}
            </span>
            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[0.65rem] ${/[^A-Za-z0-9]/.test(value) ? "border-green-400 bg-green-50 text-green-700" : "border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280]"}`}>
              {/[^A-Za-z0-9]/.test(value) ? "✓" : "○"} {t("auth.password.special")}
            </span>
          </div>
        </>
      )}
    </div>
  );
};

export default PasswordInput;
