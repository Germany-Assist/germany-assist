import React, { useId, useMemo } from "react";
import CreatableSelect from "react-select/creatable";
import { useT } from "../../../i18n";
import { getCitiesForCountry } from "./cityData";

// Autocomplete city picker built on react-select's creatable variant.
//
// - Suggests curated cities (see cityData.js), filtered by the optional
//   `country` prop (ISO code or English country name). With no country it
//   suggests German cities, the product's destination focus.
// - Is creatable: any city can be typed as free text, so the curated list is
//   a convenience rather than a hard boundary.
// - Emits the city NAME string (or "" when cleared) via onChange, matching the
//   string `city` columns.
// - Renders its own label / hint / error (like the shared Field primitive) and
//   mirrors CountrySelect's control styling (design tokens, 45px control,
//   rounded-xl) so the two location pickers look identical.
const CitySelect = ({
  label,
  value,
  onChange,
  country,
  hint,
  error,
  placeholder,
  required,
  id,
  name,
  menuPortalTarget,
}) => {
  const t = useT();
  const generatedId = useId();
  const inputId = id || `${generatedId}-city`;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const options = useMemo(() => {
    const cities = getCitiesForCountry(country);
    return cities.map((city) => ({ value: city, label: city }));
  }, [country]);

  // Controlled value: match a curated option, otherwise reflect the current
  // free-text value so legacy/typed cities still display as selected.
  const currentSelection = useMemo(() => {
    if (!value) return null;
    const match = options.find((o) => o.value === value);
    return match || { value, label: value };
  }, [options, value]);

  const portalProps = menuPortalTarget
    ? { menuPortalTarget, menuPosition: "fixed" }
    : {};

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-[13px] font-medium text-ink-800"
        >
          {label} {required && <span className="text-red-700">*</span>}
        </label>
      )}
      <CreatableSelect
        inputId={inputId}
        name={name}
        options={options}
        isClearable={true}
        isSearchable={true}
        value={currentSelection}
        onChange={(opt) => onChange(opt ? opt.value : "")}
        placeholder={placeholder ?? t("common.cityPlaceholder")}
        noOptionsMessage={() => t("common.cityNoOptions")}
        formatCreateLabel={(inputValue) =>
          t("common.cityCreateLabel", { value: inputValue })
        }
        aria-invalid={error ? "true" : "false"}
        aria-describedby={describedBy}
        aria-required={required || undefined}
        classNamePrefix="react-select"
        {...portalProps}
        styles={{
          control: (base, state) => ({
            ...base,
            borderRadius: "0.75rem",
            minHeight: "45px",
            backgroundColor: "rgb(var(--white))",
            borderColor: error
              ? "rgb(var(--c-red-500))"
              : state.isFocused
                ? "rgb(var(--c-green-700))"
                : "rgb(var(--ink-300))",
            boxShadow: state.isFocused
              ? "0 0 0 1px rgb(var(--c-green-700))"
              : "none",
            "&:hover": {
              borderColor: error
                ? "rgb(var(--c-red-500))"
                : state.isFocused
                  ? "rgb(var(--c-green-700))"
                  : "rgb(var(--ink-400))",
            },
          }),
          menu: (base) => ({
            ...base,
            backgroundColor: "rgb(var(--white))",
            border: "1px solid rgb(var(--paper-line))",
            borderRadius: "0.75rem",
            overflow: "hidden",
          }),
          menuPortal: (base) => ({ ...base, zIndex: 9999 }),
          menuList: (base) => ({ ...base, backgroundColor: "transparent" }),
          option: (base, state) => ({
            ...base,
            backgroundColor: state.isFocused
              ? "rgb(var(--paper-muted))"
              : "transparent",
            color: "rgb(var(--ink-900))",
            cursor: "pointer",
          }),
          singleValue: (base) => ({
            ...base,
            color: "rgb(var(--ink-900))",
          }),
          input: (base) => ({ ...base, color: "rgb(var(--ink-900))" }),
          placeholder: (base) => ({
            ...base,
            color: "rgb(var(--ink-500))",
          }),
          indicatorSeparator: (base) => ({
            ...base,
            backgroundColor: "rgb(var(--paper-line))",
          }),
          dropdownIndicator: (base) => ({
            ...base,
            color: "rgb(var(--ink-500))",
          }),
          clearIndicator: (base) => ({
            ...base,
            color: "rgb(var(--ink-500))",
          }),
        }}
      />
      {hint && (
        <p id={hintId} className="mt-1 ms-1 text-xs leading-5 text-ink-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-700 mt-1 ms-1">
          {error}
        </p>
      )}
    </div>
  );
};

export default CitySelect;
