import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useProfile } from "../../contexts/ProfileContext";
import {
  getMyProviderProfile,
  getProviderSettings,
  getVerificationProfile,
} from "../../api/providerPortalApi";
import { getAllServices } from "../../api/serviceProviderApis";
import { resendVerificationEmail } from "../../api/authService";
import {
  buildProviderOnboardingState,
  dismissOnboarding,
  isOnboardingDismissed,
  normalizeVerificationRequests,
  ONBOARDING_DISMISSED_KEY,
} from "./providerOnboarding";

function emptyRemote() {
  return {
    provider: null,
    verificationRequests: [],
    services: null,
    servicesLoaded: false,
    settings: null,
    settingsLoaded: false,
  };
}

export { ONBOARDING_DISMISSED_KEY };

export default function useProviderOnboarding({ servicesData } = {}) {
  const {
    profile,
    loading: profileLoading,
    error: profileError,
  } = useProfile() || {};
  const [remote, setRemote] = useState(emptyRemote);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [emailCooldown, setEmailCooldown] = useState(0);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [emailMessage, setEmailMessage] = useState("");
  const [emailError, setEmailError] = useState("");
  const servicesDataRef = useRef(servicesData);
  servicesDataRef.current = servicesData;
  const requestRef = useRef(0);

  const isProviderRole =
    profile?.role === "service_provider_root" ||
    profile?.role === "service_provider_rep";

  const load = useCallback(() => {
    setReloadTick((value) => value + 1);
  }, []);

  useEffect(() => {
    const handler = () => load();
    window.addEventListener("ga:verification-updated", handler);
    return () => window.removeEventListener("ga:verification-updated", handler);
  }, [load]);

  useEffect(() => {
    if (!isProviderRole) {
      requestRef.current += 1;
      setLoading(Boolean(profileLoading && !profile));
      return undefined;
    }
    if (!profile) {
      requestRef.current += 1;
      if (profileError) {
        setError("profile-failed");
        setLoading(false);
      } else {
        setLoading(true);
      }
      return undefined;
    }
    const requestId = ++requestRef.current;
    let cancelled = false;
    setLoading(true);
    setError("");

    const servicesPromise =
      servicesDataRef.current !== undefined
        ? Promise.resolve(servicesDataRef.current)
        : getAllServices({ limit: 100, page: 1 });

    Promise.allSettled([
      getMyProviderProfile(),
      getVerificationProfile(),
      servicesPromise,
      getProviderSettings(),
    ]).then(
      ([
        providerResult,
        verificationResult,
        servicesResult,
        settingsResult,
      ]) => {
        if (cancelled || requestId !== requestRef.current) return;
        if (
          providerResult.status === "rejected" ||
          verificationResult.status === "rejected"
        ) {
          setError("load-failed");
          setLoading(false);
          return;
        }
        setRemote({
          provider: providerResult.value,
          verificationRequests: normalizeVerificationRequests(
            verificationResult.value,
          ),
          services:
            servicesResult.status === "fulfilled"
              ? servicesResult.value
              : null,
          servicesLoaded: servicesResult.status === "fulfilled",
          settings:
            settingsResult.status === "fulfilled"
              ? settingsResult.value
              : null,
          settingsLoaded: settingsResult.status === "fulfilled",
        });
        setLoading(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [profile, profileLoading, profileError, isProviderRole, reloadTick]);

  useEffect(() => {
    if (emailCooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setEmailCooldown((value) => (value > 0 ? value - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [emailCooldown]);

  const effectiveServices =
    servicesData !== undefined ? servicesData : remote.services;
  const effectiveServicesLoaded =
    servicesData !== undefined ? true : remote.servicesLoaded;

  const state = useMemo(() => {
    if (error || !profile || !isProviderRole) return null;
    if (!remote.provider) return null;
    return buildProviderOnboardingState({
      profile,
      provider: remote.provider,
      verificationRequests: remote.verificationRequests,
      services: effectiveServices,
      settings: remote.settings,
      servicesLoaded: effectiveServicesLoaded,
      settingsLoaded: remote.settingsLoaded,
    });
  }, [
    error,
    profile,
    isProviderRole,
    remote.provider,
    remote.verificationRequests,
    remote.settings,
    remote.settingsLoaded,
    effectiveServices,
    effectiveServicesLoaded,
  ]);

  const resendEmail = useCallback(async () => {
    if (resendingEmail || emailCooldown > 0) return false;
    const email = profile?.email;
    if (!email) return false;
    setResendingEmail(true);
    setEmailError("");
    setEmailMessage("");
    try {
      await resendVerificationEmail(email);
      setEmailMessage("sent");
      setEmailCooldown(180);
      return true;
    } catch {
      setEmailError("failed");
      return false;
    } finally {
      setResendingEmail(false);
    }
  }, [profile?.email, resendingEmail, emailCooldown]);

  const providerId =
    profile?.relatedId ??
    remote.provider?.id ??
    profile?.providerAccess?.provider?.id ??
    profile?.id ??
    null;
  const [dismissed, setDismissed] = useState(() =>
    isOnboardingDismissed(providerId),
  );

  useEffect(() => {
    setDismissed(isOnboardingDismissed(providerId));
  }, [providerId]);

  const dismiss = useCallback(() => {
    dismissOnboarding(providerId);
    setDismissed(true);
  }, [providerId]);

  return {
    state,
    loading,
    error,
    reload: load,
    resendEmail,
    resendingEmail,
    emailCooldown,
    emailMessage,
    emailError,
    providerId,
    dismissed,
    dismiss,
  };
}
