import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import LanguageSwitcher from "../../../components/ui/LanguageSwitcher";
import ThemeToggle from "../../../components/ui/ThemeToggle";
import BrandLogo from "../../../components/ui/BrandLogo";
import { useT } from "../../../i18n";

const SignupHeader = () => {
  const t = useT();
  return (
    <header className="flex h-16 items-center justify-between gap-1.5 border-b border-ink-200 bg-white px-3 sm:gap-2 sm:px-8">
      <Link
        to="/"
        className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink-900"
        aria-label={t("auth.header.homeLabel")}
      >
        <BrandLogo />
      </Link>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-4">
        <LanguageSwitcher compact />
        <ThemeToggle compact />
        <Link
          to="/signin"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 text-xs text-ink-600 no-underline transition-colors hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:text-sm"
        >
          {/* The separating space must come from flex `gap`, not a trailing
              {" "} inside the span: as a flex item the span is blockified and
              its trailing whitespace is collapsed, which made the question
              text and the action text touch (read as an overlap). */}
          <span className="hidden sm:inline">
            {t("auth.signupHeader.alreadyHave")}
          </span>
          <b className="inline-flex items-center gap-1 font-medium text-brand-800">
            {t("auth.signupHeader.signIn")}
            <ArrowRight
              className="h-3.5 w-3.5 rtl:rotate-180"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </b>
        </Link>
      </div>
    </header>
  );
};

export default SignupHeader;
