import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useT } from "../../../i18n";

const SignupStepHeader = ({
  title,
  subtitle,
  roleConfig = null,
  backTo = null,
  backLabel,
}) => {
  const t = useT();
  return (
    <div className="mb-6">
      {backTo && (
        <Link
          to={backTo}
          className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 -ms-2 text-[13px] text-ink-600 transition-colors hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          <ArrowLeft
            className="h-4 w-4 rtl:rotate-180"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          {backLabel || t("common.back")}
        </Link>
      )}
      {roleConfig && (
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="inline-flex min-h-8 items-center rounded-full border border-paper-line bg-white px-3 text-[12px] font-medium text-ink-800">
            {t("auth.roles.signingUpAs", {
              role: t(roleConfig.labelKey),
            })}
          </span>
          <Link
            to="/signup"
            className="inline-flex min-h-11 items-center rounded-md px-1 text-[12px] font-medium text-brand-800 underline underline-offset-2 hover:text-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            {t("auth.roles.changeRole")}
          </Link>
        </div>
      )}
      <h1 className="font-display text-[clamp(32px,4vw,40px)] leading-[1.05] tracking-[-0.01em] text-ink-950">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-3 max-w-[52ch] text-[14px] leading-relaxed text-ink-600">
          {subtitle}
        </p>
      )}
    </div>
  );
};

export default SignupStepHeader;
