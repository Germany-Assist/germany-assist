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
        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors hover:border-ink-300 ${
          error ? "border-red-500 bg-red-50" : "border-paper-line"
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
              ? "border-ink-900 bg-ink-900 text-white"
              : "border-ink-400 bg-white"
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
        <span className="text-[13px] leading-relaxed text-ink-500">
          {t("auth.terms.agreePrefix")}{" "}
          <Link
            to="/legal/terms"
            onClick={(event) => event.stopPropagation()}
            className="font-medium text-ink-950 underline underline-offset-2 hover:text-ink-600"
          >
            {t("auth.terms.termsLabel")}
          </Link>{" "}
          {t("auth.terms.andConnector")}{" "}
          <Link
            to="/legal/privacy"
            onClick={(event) => event.stopPropagation()}
            className="font-medium text-ink-950 underline underline-offset-2 hover:text-ink-600"
          >
            {t("auth.terms.privacyLabel")}
          </Link>
          {t("auth.terms.suffix")}
        </span>
      </label>
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

export default TermsCheckbox;
