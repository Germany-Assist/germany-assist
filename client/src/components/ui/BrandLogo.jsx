import React from "react";
import logoIcon from "../../assets/brand/logoIcon.png";

/**
 * Light-theme wordmark. The original PNG is white text on a transparent
 * background, so it disappeared on white surfaces. This renders the mark as
 * dark ink with the brand stripe and a real text wordmark instead.
 */
export default function BrandLogo({ size = "md", showWordmark = true }) {
  const markHeight = size === "lg" ? "h-10" : "h-8";
  const wordSize = size === "lg" ? "text-lg sm:text-xl" : "text-base";

  return (
    <span className="inline-flex items-center gap-2">
      <img
        src={logoIcon}
        alt=""
        aria-hidden="true"
        className={`${markHeight} w-auto shrink-0 brightness-0`}
      />
      <span
        className={`${markHeight} flex w-1.5 shrink-0 flex-col overflow-hidden rounded-full`}
        aria-hidden="true"
      >
        <span className="flex-1 bg-slate-950" />
        <span className="flex-1 bg-[#d60d2e]" />
        <span className="flex-1 bg-[#f6ce17]" />
      </span>
      {showWordmark && (
        <span
          className={`${wordSize} hidden whitespace-nowrap font-extrabold leading-tight tracking-tight text-slate-950 sm:inline`}
        >
          Germany <span className="text-sky-700">Assist</span>
        </span>
      )}
    </span>
  );
}
