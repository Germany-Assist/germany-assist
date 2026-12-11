import React, { forwardRef } from "react";

const NATIVE_PICKER_TYPES = new Set([
  "date",
  "time",
  "datetime-local",
  "month",
  "week",
]);

// The browser's own picker indicator lives in the trailing ~24px of the field.
const INDICATOR_WIDTH = 24;

/**
 * Native date/time input whose picker opens from a click anywhere in the
 * field, not only from the small indicator at the trailing edge. The native
 * indicator keeps handling its own click so it never opens twice. Browsers
 * without `showPicker()` fall back to the stock behaviour.
 */
const PickerInput = forwardRef(function PickerInput(
  { type = "date", className = "", onClick, ...props },
  ref,
) {
  const handleClick = (event) => {
    onClick?.(event);
    if (event.defaultPrevented || !NATIVE_PICKER_TYPES.has(type)) return;

    const input = event.currentTarget;
    if (typeof input.showPicker !== "function") return;

    const isKeyboard = event.detail === 0;
    if (!isKeyboard) {
      const rect = input.getBoundingClientRect();
      const isRtl = window.getComputedStyle(input).direction === "rtl";
      const onIndicator = isRtl
        ? event.clientX <= rect.left + INDICATOR_WIDTH
        : event.clientX >= rect.right - INDICATOR_WIDTH;
      if (onIndicator) return;
    }

    try {
      input.showPicker();
    } catch {
      // Already-open pickers reject a second call; the native UI is visible.
    }
  };

  return (
    <input
      ref={ref}
      type={type}
      onClick={handleClick}
      className={`cursor-pointer ${className}`.trim()}
      {...props}
    />
  );
});

export default PickerInput;
