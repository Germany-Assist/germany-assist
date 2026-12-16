import React, { useMemo, useState } from "react";
import SignupLayout from "../components/SignupLayout";
import BasicInfoForm from "../components/BasicInfoForm";
import AdditionalInfo from "../components/AdditionalInfo";
import EmailVerification from "../components/EmailVerification";
import { useSignup } from "../hooks/useSignup";
import {
  signUpClient,
  verifyAccountConfirmResponse,
  resendVerificationEmail,
} from "../../../api/authService";
import { getErrorMessage } from "../../../api/errorMessages";
import { useT } from "../../../i18n";

const IndividualSignupPage = () => {
  const t = useT();
  const {
    currentStep,
    setCurrentStep,
    email,
    setEmail,
    error,
    setError,
    sidebarOpen,
    setSidebarOpen,
    resendCooldown,
    startResendCooldown,
    isSubmitting,
    setIsSubmitting,
    navigate,
  } = useSignup(1);

  const [formData, setFormData] = useState(null);
  const [additionalData, setAdditionalData] = useState(null);

  const basicInfoValues = useMemo(() => {
    if (!formData) return undefined;
    return formData instanceof FormData
      ? Object.fromEntries(formData.entries())
      : formData;
  }, [formData]);

  const getValue = (source, key) => {
    if (source instanceof FormData) return source.get(key);
    return source?.[key];
  };

  const handleSignUpSubmit = async (extraData = {}) => {
    if (!formData) {
      setError(t("auth.signup.completePreviousStep"));
      return;
    }

    const mergedAdditionalData = { ...(additionalData || {}), ...extraData };
    setAdditionalData(mergedAdditionalData);
    setIsSubmitting(true);
    setError("");

    try {
      const fd = new FormData();

      const keys =
        formData instanceof FormData
          ? Array.from(formData.keys())
          : Object.keys(formData);

      keys.forEach((key) => {
        if (key === "profileImage" || key === "termsAccepted") return;
        const value = getValue(formData, key);
        if (value === null || value === undefined || value === "") return;
        fd.append(key, value);
      });

      const profileImage = getValue(formData, "profileImage");
      if (typeof profileImage === "string" && profileImage.startsWith("http")) {
        fd.append("profileImageUrl", profileImage);
      }

      if (mergedAdditionalData.profileImage) {
        const pImg = Array.isArray(mergedAdditionalData.profileImage)
          ? mergedAdditionalData.profileImage[0]
          : mergedAdditionalData.profileImage;

        if (pImg instanceof File) {
          fd.set("profileImage", pImg);
          fd.delete("profileImageUrl");
        } else if (typeof pImg === "string" && !pImg.startsWith("http")) {
          fd.set("profileImageUrl", pImg);
        }
      }

      if (mergedAdditionalData.idDocument) {
        fd.set("idDocument", mergedAdditionalData.idDocument);
      }

      fd.set("role", "individual");
      fd.set("subRole", "");

      const userEmail = fd.get("email");
      setEmail(userEmail);

      const result = await signUpClient(fd);
      if (result) {
        setCurrentStep(4);
        startResendCooldown(180);
      }
    } catch (err) {
      setError(getErrorMessage(err, t("common.error")));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerify = async (code) => {
    try {
      await verifyAccountConfirmResponse({ token: code, email });
      navigate(
        `/signin?next=${encodeURIComponent("/onboarding")}&email=${encodeURIComponent(email)}&verified=1`,
        { replace: true },
      );
    } catch {
      setError(t("auth.verify.invalid"));
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return false;
    try {
      await resendVerificationEmail(email);
      startResendCooldown(180);
      setError("");
      return true;
    } catch (err) {
      setError(getErrorMessage(err, t("common.error")));
      return false;
    }
  };

  const getSidebarStep = () => {
    if (currentStep === 1) return 2;
    if (currentStep === 2) return 2.5;
    if (currentStep === 3) return 3;
    return 4;
  };

  return (
    <SignupLayout
      currentSidebarStep={getSidebarStep()}
      sidebarOpen={sidebarOpen}
      setSidebarOpen={setSidebarOpen}
    >
      {currentStep === 1 && (
        <BasicInfoForm
          role="individual"
          onBack={() => navigate("/signup")}
          onContinue={(data) => {
            setFormData(data);
            setCurrentStep(2);
          }}
          error={error}
          setError={setError}
          initialValues={basicInfoValues}
        />
      )}

      {currentStep === 2 && (
        <div className="w-full max-w-[560px] px-4 sm:px-0 text-left animate-fade-up">
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className="mb-4 flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-ink-300 bg-white px-3 py-1.5 text-sm text-ink-600 transition-colors hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
          >
            <span aria-hidden="true">←</span> {t("common.back")}
          </button>
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              <span aria-hidden="true">⚠</span>
              <span>{error}</span>
            </div>
          )}
          <h1 className="mb-1 text-[22px] font-semibold leading-snug tracking-[-0.01em] text-ink-950">
            {t("auth.signup.almostTitle")}
          </h1>
          <p className="mb-5 text-sm leading-relaxed text-ink-600">
            {t("auth.signup.almostSubtitle")}
          </p>
          <div className="mb-4 rounded-2xl border border-paper-line bg-white p-5 text-center">
            <div aria-hidden="true" className="mb-2.5 text-[34px]">
              📋
            </div>
            <h2 className="mb-1 text-base font-semibold text-ink-950">
              {t("auth.signup.addDetails")}
            </h2>
            <p className="mb-4 text-sm leading-relaxed text-ink-600">
              {t("auth.signup.addDetailsBody")}
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="min-h-11 w-full cursor-pointer rounded-xl bg-solid py-3 text-sm font-semibold text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                {t("auth.signup.addDetailsCta")} →
              </button>
              <button
                type="button"
                onClick={() => handleSignUpSubmit()}
                disabled={isSubmitting}
                className="min-h-11 w-full cursor-pointer rounded-xl border border-ink-300 bg-white px-3 py-[11px] text-sm font-medium text-ink-700 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-ink-950 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                {isSubmitting ? t("common.loading") : t("auth.signup.skip")}
              </button>
            </div>
            <p className="mt-3 text-xs text-ink-500">
              {t("auth.signup.skipNote")}
            </p>
          </div>
        </div>
      )}

      {currentStep === 3 && (
        <AdditionalInfo
          role="individual"
          initialData={additionalData}
          onBack={(data) => {
            if (data) setAdditionalData(data);
            setCurrentStep(2);
          }}
          onSkip={(data) => handleSignUpSubmit(data)}
          onComplete={(data) => handleSignUpSubmit(data)}
          initialProfileImage={getValue(formData, "profileImage")}
          isSubmitting={isSubmitting}
          error={error}
        />
      )}

      {currentStep === 4 && (
        <EmailVerification
          email={email}
          onVerify={handleVerify}
          onResend={handleResend}
          error={error}
          setError={setError}
          cooldown={resendCooldown}
        />
      )}
    </SignupLayout>
  );
};

export default IndividualSignupPage;
