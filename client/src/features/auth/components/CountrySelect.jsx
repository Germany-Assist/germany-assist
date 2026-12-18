import React, { useId, useMemo } from "react";
import Select from "react-select";
import countryList from "react-select-country-list";

const CountrySelect = ({
  label,
  value,
  onChange,
  error,
  placeholder,
  required,
  id,
  name,
  // When true, emit/match the country NAME instead of the ISO code. Used by
  // surfaces (e.g. the provider profile) whose `country` column stores the
  // country name. Defaults to false, preserving the signup code behaviour.
  emitLabel = false,
  // Portal the dropdown menu (e.g. document.body) so it is not clipped inside
  // scrollable modals. Optional; defaults to inline rendering.
  menuPortalTarget,
}) => {
  const generatedId = useId();
  const inputId = id || `${generatedId}-country`;
  const errorId = `${inputId}-error`;

  // 1. Get standardized list
  const options = useMemo(() => countryList().getData(), []);

  // 2. Helper to get the flag emoji
  const getFlagEmoji = (cc) => {
    if (!cc) return "";
    return cc
      .toUpperCase()
      .replace(/./g, (char) =>
        String.fromCodePoint(char.charCodeAt(0) + 127397),
      );
  };

  // 3. Format options: Store the CODE (value), Show the FLAG + NAME (label)
  const customOptions = useMemo(() => {
    return options.map((opt) => ({
      value: opt.value, // e.g., "DE"
      label: `${getFlagEmoji(opt.value)} ${opt.label}`, // e.g., "🇩🇪 Germany"
      plainLabel: opt.label, // Useful for internal searching
    }));
  }, [options]);

  // 4. Find the current selection. By default this matches the ISO CODE in
  // state; with emitLabel it matches the country NAME. When emitLabel is set
  // and the stored value is a legacy/free-text name not in the list, reflect
  // it as-is so it still displays as selected.
  const currentSelection =
    customOptions.find((o) =>
      emitLabel ? o.plainLabel === value : o.value === value,
    ) || (emitLabel && value ? { value, label: value, plainLabel: value } : null);

  const portalProps = menuPortalTarget
    ? { menuPortalTarget, menuPosition: "fixed" }
    : {};

  return (
    <div className="w-full">
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-[13px] font-medium text-ink-800"
      >
        {label} {required && <span className="text-red-700">*</span>}
      </label>
      <Select
        inputId={inputId}
        name={name}
        options={customOptions}
        isClearable={true}
        value={currentSelection}
        // Pass the CODE (DE) back to the form state — or the country NAME when
        // emitLabel is set.
        onChange={(opt) =>
          onChange(opt ? (emitLabel ? opt.plainLabel : opt.value) : null)
        }
        placeholder={placeholder}
        aria-invalid={error ? "true" : "false"}
        aria-describedby={error ? errorId : undefined}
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
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-700 mt-1 ms-1">
          {error}
        </p>
      )}
    </div>
  );
};

export default CountrySelect;
