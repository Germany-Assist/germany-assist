import React, { useMemo, useState } from "react";
import SignupLayout from "../components/SignupLayout";
import BasicInfoForm from "../components/BasicInfoForm";
import AdditionalInfo from "../components/AdditionalInfo";
import EmailVerification from "../components/EmailVerification";
import { useSignup } from "../hooks/useSignup";
import {
  signUpFreelancer,
  signUpCompany,
  verifyAccountConfirmResponse,
  resendVerificationEmail,
} from "../../../api/authService";
import { getErrorMessage } from "../../../api/errorMessages";
import { useSearchParams } from "react-router-dom";
import { useT } from "../../../i18n";

const ProviderSignupPage = () => {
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

  const [basicInfoData, setBasicInfoData] = useState(null);
  const [additionalData, setAdditionalData] = useState(null);

  const [searchParams] = useSearchParams();
  const subRole = searchParams.get("subRole");

  const basicInfoValues = useMemo(() => {
    if (!basicInfoData) return undefined;
    return basicInfoData instanceof FormData
      ? Object.fromEntries(basicInfoData.entries())
      : basicInfoData;
  }, [basicInfoData]);

  const getValue = (source, key) => {
    if (source instanceof FormData) return source.get(key);
    return source?.[key];
  };

  const getSidebarStep = () => {
    if (currentStep === 1) return 1;
    if (currentStep === 2) return 2;
    return 3;
  };

  const submitProviderSignup = async (extraData = {}) => {
    if (!basicInfoData) {
      setError(t("auth.signup.completeBasicInfo"));
      return;
    }

    const mergedAdditionalData = { ...(additionalData || {}), ...extraData };
    setAdditionalData(mergedAdditionalData);
    setIsSubmitting(true);
    setError("");

    try {
      const fd = new FormData();

      const keys =
        basicInfoData instanceof FormData
          ? Array.from(basicInfoData.keys())
          : Object.keys(basicInfoData);

      keys.forEach((key) => {
        if (key === "profileImage" || key === "termsAccepted") return;
        const value = getValue(basicInfoData, key);
        if (value === null || value === undefined || value === "") return;
        fd.append(key, value);
      });

      const initialImg = getValue(basicInfoData, "profileImage");
      if (typeof initialImg === "string" && initialImg.startsWith("http")) {
        fd.append("profileImageUrl", initialImg);
      }

      if (mergedAdditionalData.profileImage) {
        const pImg = Array.isArray(mergedAdditionalData.profileImage)
          ? mergedAdditionalData.profileImage[0]
          : mergedAdditionalData.profileImage;
        if (pImg instanceof File) {
          fd.set("profileImage", pImg);
          fd.delete("profileImageUrl");
        } else if (typeof pImg === "string" && pImg.startsWith("http")) {
          fd.set("profileImageUrl", pImg);
        }
      } else if (
        Object.prototype.hasOwnProperty.call(
          mergedAdditionalData,
          "profileImage",
        )
      ) {
        fd.delete("profileImageUrl");
      }

      if (typeof mergedAdditionalData.about === "string") {
        const about = mergedAdditionalData.about.trim().slice(0, 600);
        if (about) {
          fd.set("about", about);
        }
      }

      fd.set("role", "provider");
      fd.set("subRole", subRole || "");
      setEmail(fd.get("email"));

      const result =
        subRole === "company"
          ? await signUpCompany(fd)
          : await signUpFreelancer(fd);
      if (result) {
        setCurrentStep(3);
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

  return (
    <SignupLayout
      variant="provider"
      currentSidebarStep={getSidebarStep()}
      sidebarOpen={sidebarOpen}
      setSidebarOpen={setSidebarOpen}
    >
      {currentStep === 1 && (
        <BasicInfoForm
          role="provider"
          subRole={subRole}
          onBack={() => navigate("/signup")}
          onContinue={(data) => {
            setBasicInfoData(data);
            setCurrentStep(2);
          }}
          error={error}
          setError={setError}
          initialValues={basicInfoValues}
        />
      )}

      {currentStep === 2 && (
        <AdditionalInfo
          role="provider"
          initialData={additionalData}
          onBack={(data) => {
            if (data) setAdditionalData(data);
            setCurrentStep(1);
          }}
          onSkip={(data) => submitProviderSignup(data)}
          onComplete={(data) => submitProviderSignup(data)}
          initialProfileImage={getValue(basicInfoData, "profileImage")}
          isSubmitting={isSubmitting}
          error={error}
        />
      )}

      {currentStep === 3 && (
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

export default ProviderSignupPage;
