import React from "react";
import logoIcon from "../../assets/brand/logoIcon.png";

/**
 * Monochrome wordmark. The source PNG is white on transparent, so it is
 * inverted to ink. The mark and the wordmark are the only brand elements in
 * the header — no decorative stripes or accent colours.
 */
export default function BrandLogo({ size = "md", showWordmark = true }) {
  const markHeight = size === "lg" ? "h-9" : "h-7";
  const wordSize = size === "lg" ? "text-[19px]" : "text-[15px]";

  return (
    <span className="inline-flex items-center gap-2.5">
      <img
        src={logoIcon}
        alt=""
        aria-hidden="true"
        className={`${markHeight} w-auto shrink-0 brightness-0 dark:invert`}
      />
      {showWordmark && (
        <span
          className={`${wordSize} hidden whitespace-nowrap font-semibold leading-none tracking-[-0.02em] text-ink-950 sm:inline`}
        >
          Germany Assist
        </span>
      )}
    </span>
  );
}
