import React, { useId } from "react";
import { Link } from "react-router-dom";
import { useT } from "../../../i18n";

const CheckMark = ({ checked }) => (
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
);

const labelClass = (hasError) =>
  `flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors hover:border-brand-600 ${
    hasError ? "border-red-500 bg-red-50" : "border-ink-300 bg-white"
  }`;

const TermsCheckbox = ({
  checked,
  onChange,
  error,
  ageConfirmed = false,
  onAgeChange,
  ageError = "",
}) => {
  const t = useT();
  const id = useId();
  const termsId = `${id}-terms`;
  const termsErrorId = `${termsId}-error`;
  const ageId = `${id}-age`;
  const ageErrorId = `${ageId}-error`;

  return (
    <div className="mb-4 mt-3">
      <div className="mb-3">
        <label htmlFor={termsId} className={labelClass(Boolean(error))}>
          <input
            id={termsId}
            name="termsAccepted"
            type="checkbox"
            checked={checked}
            onChange={(event) => onChange(event.target.checked)}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={error ? termsErrorId : undefined}
            className="peer sr-only"
          />
          <CheckMark checked={checked} />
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
          <p id={termsErrorId} role="alert" className="mt-1 text-xs text-red-700">
            {error}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={ageId} className={labelClass(Boolean(ageError))}>
          <input
            id={ageId}
            name="ageConfirmed"
            type="checkbox"
            checked={ageConfirmed}
            onChange={(event) => onAgeChange?.(event.target.checked)}
            aria-invalid={ageError ? "true" : "false"}
            aria-describedby={ageError ? ageErrorId : undefined}
            className="peer sr-only"
          />
          <CheckMark checked={ageConfirmed} />
          <span className="text-sm leading-relaxed text-ink-600">
            {t("auth.terms.ageConfirm")}
          </span>
        </label>
        {ageError && (
          <p id={ageErrorId} role="alert" className="mt-1 text-xs text-red-700">
            {ageError}
          </p>
        )}
      </div>
    </div>
  );
};

export default TermsCheckbox;
