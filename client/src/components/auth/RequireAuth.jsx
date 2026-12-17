import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useProfile } from "../../contexts/ProfileContext";
import { useT } from "../../i18n";

export default function RequireAuth({ roles, children }) {
  const { isAuthenticated, user, googleSignupIntent } = useAuth();
  const { profile, loading, error } = useProfile();
  const location = useLocation();
  const t = useT();

  if (!isAuthenticated) {
    if (googleSignupIntent) {
      return <Navigate to="/signup" replace />;
    }
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/signin?next=${next}`} replace />;
  }

  // Right after sign-in the profile fetch has not started yet, so `loading` is
  // still false and `profile` is null. Do not bounce the user back to sign-in
  // in that window; show the pending state until ProfileContext reports an
  // error or a profile.
  if (loading || (isAuthenticated && !profile && (user || !error))) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-ink-500"
      >
        <Loader2
          className="animate-spin text-ink-900"
          size={28}
          aria-hidden="true"
        />
        <span className="text-sm">
          {t("common.checkingAccount", "Checking your account…")}
        </span>
      </div>
    );
  }

  if (!profile) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/signin?next=${next}`} replace />;
  }

  if (roles?.length && !roles.includes(profile.role)) {
    return <Navigate to="/forbidden" replace />;
  }

  return children;
}
