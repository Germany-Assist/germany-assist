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
      const referralCode =
        new URLSearchParams(window.location.search).get("ref") ||
        localStorage.getItem("ga_referral_code");
      if (referralCode) fd.set("referralCode", referralCode);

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
        `/signin?next=${encodeURIComponent("/dashboard")}&email=${encodeURIComponent(email)}&verified=1`,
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
            className="flex items-center gap-1.5 bg-transparent border border-[rgb(var(--paper-line))] text-[rgb(var(--ink-500))] text-[0.79rem] min-h-11 py-1.5 px-3 rounded-lg cursor-pointer transition-all hover:border-[rgb(var(--ink-200))] hover:text-[rgb(var(--ink-900))] mb-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
          >
            <span aria-hidden="true">←</span> {t("common.back")}
          </button>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-[rgb(var(--c-red-50))] border border-[rgb(var(--c-red-200))] text-[rgb(var(--c-red-800))] text-sm mb-4"
            >
              <span aria-hidden="true">⚠</span>
              <span>{error}</span>
            </div>
          )}
          <h1 className="text-[1.35rem] font-bold text-[rgb(var(--ink-900))] mb-1">
            {t("auth.signup.almostTitle")}
          </h1>
          <p className="text-[0.83rem] text-[rgb(var(--ink-500))] mb-5 leading-relaxed">
            {t("auth.signup.almostSubtitle")}
          </p>
          <div className="bg-[rgb(var(--paper-subtle))] border border-[rgb(var(--paper-line))] rounded-[13px] p-5 mb-4.5 text-center">
            <div aria-hidden="true" className="text-[34px] mb-2.5">
              📋
            </div>
            <h2 className="text-[0.95rem] font-semibold text-[rgb(var(--ink-900))] mb-1">
              {t("auth.signup.addDetails")}
            </h2>
            <p className="text-[0.8rem] text-[rgb(var(--ink-500))] leading-relaxed mb-4">
              {t("auth.signup.addDetailsBody")}
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="w-full min-h-11 py-3 rounded-[10px] bg-[rgb(var(--ink-900))] text-white font-semibold text-[0.9rem] cursor-pointer transition-all hover:bg-[rgb(var(--ink-700))] hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
                style={{ boxShadow: "0 2px 10px rgb(var(--scrim) / 0.18)" }}
              >
                {t("auth.signup.addDetailsCta")} →
              </button>
              <button
                type="button"
                onClick={() => handleSignUpSubmit()}
                disabled={isSubmitting}
                className="w-full min-h-11 py-[11px] border border-[rgb(var(--paper-line))] rounded-[10px] bg-white text-[rgb(var(--ink-500))] text-[0.9rem] font-medium cursor-pointer transition-all hover:border-[rgb(var(--ink-200))] hover:text-[rgb(var(--ink-900))] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
              >
                {isSubmitting ? t("common.loading") : t("auth.signup.skip")}
              </button>
            </div>
            <p className="text-[0.72rem] text-[rgb(var(--ink-400))] mt-3">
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
