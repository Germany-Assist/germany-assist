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
    if (currentStep === 1) return 2;
    if (currentStep === 2) return 2.5;
    if (currentStep === 3) return 3;
    return 4;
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
        }
      }

      ["idDocument", "proofOfResidence", "businessRegistration"].forEach(
        (field) => {
          if (mergedAdditionalData[field]) {
            fd.set(field, mergedAdditionalData[field]);
          }
        },
      );

      if (
        typeof mergedAdditionalData.about === "string" &&
        mergedAdditionalData.about.trim()
      ) {
        fd.set("about", mergedAdditionalData.about.trim());
      }

      if (mergedAdditionalData.categories?.length > 0) {
        fd.set("categories", JSON.stringify(mergedAdditionalData.categories));

        const categoryEntries = [];
        let fileIndex = 0;

        if (mergedAdditionalData.categoryUploads) {
          Object.keys(mergedAdditionalData.categoryUploads).forEach((catId) => {
            const files = mergedAdditionalData.categoryUploads[catId];
            const fileArray = Array.isArray(files) ? files : [files];
            const startIndex = fileIndex;

            fileArray.forEach((file) => {
              fd.append("categoryFiles", file);
              fileIndex++;
            });

            categoryEntries.push({
              categoryId: catId,
              fileIndices: Array.from(
                { length: fileArray.length },
                (_, i) => startIndex + i,
              ),
            });
          });
        }
        fd.set("categoryEntries", JSON.stringify(categoryEntries));
      }

      fd.set("role", "provider");
      fd.set("subRole", subRole || "");
      setEmail(fd.get("email"));

      const result =
        subRole === "company"
          ? await signUpCompany(fd)
          : await signUpFreelancer(fd);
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

  return (
    <SignupLayout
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
        <div className="w-full max-w-[560px] px-4 sm:px-0">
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
                onClick={() => submitProviderSignup()}
                disabled={isSubmitting}
                className="w-full min-h-11 py-[11px] border border-[rgb(var(--paper-line))] rounded-[10px] bg-white text-[rgb(var(--ink-500))] text-[0.9rem] font-medium cursor-pointer transition-all hover:border-[rgb(var(--ink-200))] hover:text-[rgb(var(--ink-900))] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
              >
                {isSubmitting ? t("common.loading") : t("auth.signup.skip")}
              </button>
            </div>
            <p className="text-[0.72rem] text-[rgb(var(--ink-400))] mt-3">
              {t("auth.signup.providerDocsRequired")}
            </p>
          </div>
        </div>
      )}

      {currentStep === 3 && (
        <AdditionalInfo
          role="provider"
          subRole={subRole}
          initialData={additionalData}
          onBack={(data) => {
            if (data) setAdditionalData(data);
            setCurrentStep(2);
          }}
          onSkip={(data) => submitProviderSignup(data)}
          onComplete={(data) => submitProviderSignup(data)}
          initialProfileImage={getValue(basicInfoData, "profileImage")}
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

export default ProviderSignupPage;
