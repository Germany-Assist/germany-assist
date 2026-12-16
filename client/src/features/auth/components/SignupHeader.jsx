import React from "react";
import { Link } from "react-router-dom";
import LanguageSwitcher from "../../../components/ui/LanguageSwitcher";
import ThemeToggle from "../../../components/ui/ThemeToggle";
import BrandLogo from "../../../components/ui/BrandLogo";
import { useT } from "../../../i18n";

const SignupHeader = () => {
  const t = useT();
  return (
    <header className="flex h-16 items-center justify-between gap-2 border-b border-ink-200 bg-white px-4 sm:px-8">
      <Link
        to="/"
        className="flex min-w-0 items-center rounded-md no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink-900"
        aria-label={t("auth.header.homeLabel")}
      >
        <BrandLogo />
      </Link>
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <LanguageSwitcher compact />
        <ThemeToggle compact />
        <Link
          to="/signin"
          className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-md px-1 text-xs text-ink-500 no-underline transition-colors hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:text-sm"
        >
          <span className="hidden sm:inline">
            {t("auth.signupHeader.alreadyHave")}{" "}
          </span>
          <b className="font-medium text-brand-800">
            {t("auth.signupHeader.signIn")} <span aria-hidden="true">→</span>
          </b>
        </Link>
      </div>
    </header>
  );
};

export default SignupHeader;
