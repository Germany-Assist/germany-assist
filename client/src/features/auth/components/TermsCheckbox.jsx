import React, { useId } from "react";
import { Link } from "react-router-dom";
import { useT } from "../../../i18n";

const TermsCheckbox = ({ checked, onChange, error }) => {
  const t = useT();
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="mt-3 mb-3.5">
      <label
        htmlFor={id}
        className={`flex items-start gap-2.5 p-3 rounded-xl border-2 cursor-pointer transition-all hover:border-[#93b4f7] ${
          error ? "border-red-500 bg-red-50" : "border-[#E5E7EB]"
        }`}
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={error ? errorId : undefined}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={`w-4 h-4 rounded border flex-shrink-0 mt-0.5 flex items-center justify-center text-[9px] transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-[#024CEE] peer-focus-visible:ring-offset-2 ${
            checked
              ? "bg-[#024CEE] border-[#024CEE] text-white"
              : "border-[#9CA3AF] bg-white"
          }`}
        >
          {checked && "✓"}
        </span>
        <span className="text-sm text-[#6B7280] leading-relaxed">
          {t("auth.terms.agreePrefix")}{" "}
          <Link
            to="/legal/terms"
            onClick={(event) => event.stopPropagation()}
            className="text-[#024CEE] font-medium underline underline-offset-2 hover:text-[#0341cc]"
          >
            {t("auth.terms.termsLabel")}
          </Link>{" "}
          {t("auth.terms.andConnector")}{" "}
          <Link
            to="/legal/privacy"
            onClick={(event) => event.stopPropagation()}
            className="text-[#024CEE] font-medium underline underline-offset-2 hover:text-[#0341cc]"
          >
            {t("auth.terms.privacyLabel")}
          </Link>
          {t("auth.terms.suffix")}
        </span>
      </label>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-600 mt-1">
          {error}
        </p>
      )}
    </div>
  );
};

export default TermsCheckbox;
