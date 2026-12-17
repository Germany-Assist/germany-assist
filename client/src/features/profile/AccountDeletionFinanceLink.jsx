import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { isFinanceLinkLike, isInternalPath } from "./AccountDeletionShared";

export default function AccountDeletionFinanceLink({
  to,
  label,
  className = "",
}) {
  if (!isFinanceLinkLike(to)) return null;
  const classes = `inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-brand-800 underline-offset-4 hover:text-brand-950 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${className}`;
  const content = (
    <>
      <span>{label}</span>
      <ArrowRight size={14} className="rtl:rotate-180" aria-hidden="true" />
    </>
  );
  if (isInternalPath(to)) {
    return (
      <Link to={to} className={classes}>
        {content}
      </Link>
    );
  }
  return (
    <a href={to} target="_blank" rel="noopener noreferrer" className={classes}>
      {content}
    </a>
  );
}
