import React from "react";
import { Link } from "react-router-dom";
import LanguageSwitcher from "../../../components/ui/LanguageSwitcher";
import ThemeToggle from "../../../components/ui/ThemeToggle";
import BrandLogo from "../../../components/ui/BrandLogo";
import { useT } from "../../../i18n";

const SigninHeader = () => {
  const t = useT();
  return (
    <header className="flex h-16 items-center justify-between gap-2 border-b border-paper-line bg-white px-4 sm:px-8">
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
          to="/signup"
          className="shrink-0 whitespace-nowrap text-xs text-ink-500 no-underline transition-colors hover:text-ink-900 sm:text-sm"
        >
          <span className="hidden sm:inline">
            {t("auth.signinHeader.newHere")}{" "}
          </span>
          <b className="font-medium text-ink-900">
            {t("auth.signinHeader.createAccount")}{" "}
            <span aria-hidden="true">→</span>
          </b>
        </Link>
      </div>
    </header>
  );
};

export default SigninHeader;
