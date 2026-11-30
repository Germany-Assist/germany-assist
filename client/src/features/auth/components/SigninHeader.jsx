import React from "react";
import { Link } from "react-router-dom";
import LanguageSwitcher from "../../../components/ui/LanguageSwitcher";
import { useT } from "../../../i18n";

const SigninHeader = () => {
  const t = useT();
  return (
    <header className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] bg-white px-4 py-3.5 sm:px-8">
      <Link
        to="/"
        className="flex min-w-0 items-center gap-2 no-underline"
        aria-label={t("auth.header.homeLabel")}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#024CEE]">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        </div>
        <span className="truncate text-sm font-bold tracking-tight text-[#111827] sm:text-base">
          Germany<span className="text-[#024CEE]"> Assist</span>
        </span>
      </Link>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <LanguageSwitcher compact />
        <Link
          to="/signup"
          className="shrink-0 whitespace-nowrap text-xs text-[#6B7280] no-underline sm:text-sm"
        >
          <span className="hidden sm:inline">{t("auth.signinHeader.newHere")} </span>
          <b className="font-semibold text-[#024CEE]">
            {t("auth.signinHeader.createAccount")} <span aria-hidden="true">→</span>
          </b>
        </Link>
      </div>
    </header>
  );
};

export default SigninHeader;
