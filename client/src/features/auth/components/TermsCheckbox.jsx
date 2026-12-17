import React, { useId } from "react";
import { Link } from "react-router-dom";
import { useT } from "../../../i18n";

const TermsCheckbox = ({ checked, onChange, error }) => {
  const t = useT();
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="mb-4 mt-3">
      <label
        htmlFor={id}
        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors hover:border-brand-600 ${
          error ? "border-red-500 bg-red-50" : "border-ink-300 bg-white"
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
          className={`mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ink-900 peer-focus-visible:ring-offset-2 ${
            checked
              ? "border-solid bg-solid text-white"
              : "border-ink-300 bg-white"
          }`}
        >
          {checked && (
            <svg
              viewBox="0 0 12 12"
              className="h-2.5 w-2.5"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 6.2 4.7 9 10 3.4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
        <span className="text-sm leading-relaxed text-ink-600">
          {t("auth.terms.agreePrefix")}{" "}
          <Link
            to="/legal/terms"
            onClick={(event) => event.stopPropagation()}
            className="inline-flex min-h-11 items-center font-medium text-brand-800 underline underline-offset-2 hover:text-brand-900"
          >
            {t("auth.terms.termsLabel")}
          </Link>{" "}
          {t("auth.terms.andConnector")}{" "}
          <Link
            to="/legal/privacy"
            onClick={(event) => event.stopPropagation()}
            className="inline-flex min-h-11 items-center font-medium text-brand-800 underline underline-offset-2 hover:text-brand-900"
          >
            {t("auth.terms.privacyLabel")}
          </Link>
        </span>
      </label>
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
};

export default TermsCheckbox;
