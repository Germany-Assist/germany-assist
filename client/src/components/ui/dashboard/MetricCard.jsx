import React from "react";

const TONES = {
  default: "border-paper-line bg-white text-ink-700",
  blue: "border-ink-900 bg-ink-900 text-white",
  red: "border-red-200 bg-red-50 text-red-600",
  yellow: "border-amber-200 bg-amber-50 text-amber-700",
  green: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const MetricCard = ({
  title,
  amount,
  // eslint-disable-next-line no-unused-vars
  icon: IconComponent,
  sub,
  variant = "default",
  isCount = false,
}) => {
  const iconTone = TONES[variant] || TONES.default;

  return (
    <div className="rounded-2xl border border-paper-line bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="meta">{title}</p>
        {IconComponent && (
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${iconTone}`}
          >
            <IconComponent size={15} strokeWidth={1.5} aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-5 text-[30px] font-medium leading-none tracking-[-0.03em] text-ink-950">
        {isCount ? amount : `${Number(amount).toLocaleString()}`}
      </p>
      {sub && (
        <p className="mt-2 text-[12px] leading-relaxed text-ink-500">{sub}</p>
      )}
    </div>
  );
};

export default MetricCard;
