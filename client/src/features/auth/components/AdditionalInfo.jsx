import React, { useState, useEffect } from "react";
import ProfileImageUpload from "./ProfileImageUpload";
import FileUpload from "./FileUpload";
import CategorySelect from "./CategorySelect";
import { useT } from "../../../i18n";

const EMPTY_FORM = {
  profileImage: null,
  about: "",
  categories: [],
  categoryUploads: {},
  idDocument: null,
  proofOfResidence: null,
  businessRegistration: null,
};

const AdditionalInfo = ({
  role,
  subRole,
  onBack,
  onSkip,
  onComplete,
  initialProfileImage,
  initialData,
  isSubmitting = false,
  error = "",
}) => {
  const t = useT();
  const [currentSubStep, setCurrentSubStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState(() => ({
    ...EMPTY_FORM,
    ...(initialData || {}),
    ...(initialProfileImage && !initialData?.profileImage
      ? { profileImage: initialProfileImage }
      : {}),
  }));

  useEffect(() => {
    if (initialProfileImage) {
      setFormData((prev) =>
        prev.profileImage ? prev : { ...prev, profileImage: initialProfileImage },
      );
    }
  }, [initialProfileImage]);

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleCategoriesChange = (newCategories, uploadData = null) => {
    if (uploadData?.files) {
      setFormData((prev) => ({
        ...prev,
        categoryUploads: {
          ...prev.categoryUploads,
          [uploadData.categoryId]: uploadData.files,
        },
      }));
    } else if (newCategories) {
      const removedCategories = formData.categories.filter(
        (c) => !newCategories.includes(c),
      );
      const newCategoryUploads = { ...formData.categoryUploads };
      removedCategories.forEach((catId) => delete newCategoryUploads[catId]);

      setFormData((prev) => ({
        ...prev,
        categories: newCategories,
        categoryUploads: newCategoryUploads,
      }));
    }
  };

  const canProceedFromCategories = () => {
    if (formData.categories.length === 0) return true;
    return Object.values(formData.categoryUploads).some(
      (files) => files?.length > 0,
    );
  };

  const validateVerificationStep = () => {
    if (role !== "provider") return true;
    const nextErrors = {};
    if (!formData.idDocument) {
      nextErrors.idDocument = t("auth.signup.docsRequiredError");
    }
    if (subRole === "company" && !formData.businessRegistration) {
      nextErrors.businessRegistration = t(
        "auth.signup.businessDocsRequiredError",
      );
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    const maxSteps = role === "provider" ? 3 : 1;
    if (currentSubStep < maxSteps) {
      setCurrentSubStep(currentSubStep + 1);
    } else {
      if (!validateVerificationStep()) return;
      onComplete(formData);
    }
  };

  const handleBack = () => {
    if (currentSubStep === 1) onBack(formData);
    else setCurrentSubStep(currentSubStep - 1);
  };

  const handleSkip = () => {
    // Pass whatever has been entered so far instead of silently discarding it.
    onSkip(formData);
  };

  const inputBaseStyle =
    "w-full py-2.5 px-3 border-2 border-[#E5E7EB] rounded-xl text-sm text-[#111827] bg-white outline-none transition-colors duration-300 focus:border-[#024CEE] focus:shadow-[0_0_0_3px_rgba(2,76,238,0.07)]";

  return (
    <div className="w-full max-w-[560px] text-left px-4 sm:px-0 animate-fade-up">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm mb-4 animate-shake"
        >
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </div>
      )}

      {role === "provider" && (
        <div className="flex items-center gap-2 mb-6">
          {[1, 2, 3].map((step) => (
            <React.Fragment key={step}>
              <div
                aria-hidden="true"
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all ${
                  currentSubStep === step
                    ? "bg-[#024CEE] border-[#024CEE] text-white ring-4 ring-blue-50"
                    : currentSubStep > step
                      ? "bg-blue-50 border-blue-400 text-blue-400"
                      : "bg-white border-gray-200 text-gray-400"
                }`}
              >
                {step}
              </div>
              {step < 3 && (
                <div
                  aria-hidden="true"
                  className={`flex-1 h-0.5 rounded ${currentSubStep > step ? "bg-blue-400" : "bg-gray-200"}`}
                />
              )}
            </React.Fragment>
          ))}
          <span className="text-sm text-gray-500 ml-2" role="status">
            {currentSubStep === 1 && "Profile"}
            {currentSubStep === 2 && "Categories"}
            {currentSubStep === 3 && "Verification"}
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={handleBack}
        disabled={isSubmitting}
        className="flex items-center gap-1.5 border border-gray-200 rounded-lg min-h-11 py-1.5 px-3 text-sm text-gray-500 hover:border-blue-300 hover:text-gray-900 mb-6 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024CEE]"
      >
        <span aria-hidden="true">←</span> {t("common.back")}
      </button>

      {isSubmitting && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center gap-2 p-4 mb-6 bg-blue-50 rounded-xl border border-blue-200"
        >
          <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium text-blue-600">
            {t("common.loading")}
          </span>
        </div>
      )}

      <div className="fade-in">
        {currentSubStep === 1 && (
          <>
            <h2 className="text-xl font-bold mb-1">Profile setup</h2>
            <p className="text-sm text-gray-500 mb-6">
              {role === "provider"
                ? "Add a photo and description so clients can learn more about you. These details are optional at sign-up."
                : "Upload a profile photo and, if you like, your ID to activate your account."}
            </p>

            <div className="mb-6">
              <ProfileImageUpload
                file={formData.profileImage}
                onUpload={(file) => updateField("profileImage", file)}
                onRemove={() => updateField("profileImage", null)}
              />
            </div>

            {role === "provider" && (
              <div className="mb-6">
                <label
                  htmlFor="provider-about"
                  className="block text-sm font-medium mb-2"
                >
                  About{" "}
                  <span className="text-gray-400 font-normal">
                    (optional, 80–600 characters recommended)
                  </span>
                </label>
                <textarea
                  id="provider-about"
                  value={formData.about}
                  onChange={(e) => updateField("about", e.target.value)}
                  placeholder="Share your experience and qualifications…"
                  rows={4}
                  className={`${inputBaseStyle} resize-none`}
                  maxLength={600}
                />
                <div className="flex justify-between mt-1">
                  <span className="text-[11px] text-gray-400">
                    {formData.about.length > 0 && formData.about.length < 80
                      ? "Minimum 80 characters recommended"
                      : ""}
                  </span>
                  <span className="text-xs text-gray-400">
                    {formData.about.length}/600
                  </span>
                </div>
              </div>
            )}

            {role === "individual" && (
              <div className="mb-6">
                <FileUpload
                  title="Passport or national ID"
                  subtitle="Optional — upload a clear scan or photo (PDF, JPG or PNG). It speeds up verification and is never shared publicly."
                  badge
                  badgeText={t("common.optional")}
                  files={formData.idDocument ? [formData.idDocument] : []}
                  onUpload={(files) =>
                    updateField(
                      "idDocument",
                      Array.isArray(files) ? files[0] : files,
                    )
                  }
                  onRemove={() => updateField("idDocument", null)}
                />
              </div>
            )}
          </>
        )}

        {currentSubStep === 2 && (
          <>
            <h2 className="text-xl font-bold mb-1">Your category</h2>
            <p className="text-sm text-gray-500 mb-6">
              Select the service(s) you offer. We'll show you which credentials
              to upload to earn verified badges.
            </p>
            <div className="mb-6">
              <CategorySelect
                selectedCategories={formData.categories}
                onChange={handleCategoriesChange}
              />
            </div>
          </>
        )}

        {currentSubStep === 3 && (
          <>
            <h2 className="text-xl font-bold mb-1">Identity verification</h2>
            <p className="text-sm text-gray-500 mb-6">
              An ID document is required before a provider profile can be
              published. Documents are reviewed securely by our team and never
              shared publicly.
            </p>
            <div className="flex flex-col gap-4 mb-6">
              <FileUpload
                title="Passport or national ID"
                subtitle="Required before your provider profile can be published. Upload a clear photo or scan — PDF, JPG or PNG."
                badge
                badgeText={t("common.required")}
                error={errors.idDocument}
                files={formData.idDocument ? [formData.idDocument] : []}
                onUpload={(files) =>
                  updateField(
                    "idDocument",
                    Array.isArray(files) ? files[0] : files,
                  )
                }
                onRemove={() => updateField("idDocument", null)}
              />
              <FileUpload
                title="Proof of residence"
                subtitle="Optional — a utility bill or official document from the last 3 months (PDF, JPG or PNG)."
                badge
                badgeText={t("common.optional")}
                files={
                  formData.proofOfResidence ? [formData.proofOfResidence] : []
                }
                onUpload={(files) =>
                  updateField(
                    "proofOfResidence",
                    Array.isArray(files) ? files[0] : files,
                  )
                }
                onRemove={() => updateField("proofOfResidence", null)}
              />
              <FileUpload
                title="Business registration"
                subtitle={
                  subRole === "company"
                    ? "Required for company accounts — upload your Gewerbeanmeldung or equivalent registration document."
                    : "Optional — upload a registration document if you have one."
                }
                badge
                badgeText={
                  subRole === "company"
                    ? t("common.required")
                    : t("common.optional")
                }
                error={
                  subRole === "company" ? errors.businessRegistration : ""
                }
                files={
                  formData.businessRegistration
                    ? [formData.businessRegistration]
                    : []
                }
                onUpload={(files) =>
                  updateField(
                    "businessRegistration",
                    Array.isArray(files) ? files[0] : files,
                  )
                }
                onRemove={() => updateField("businessRegistration", null)}
              />
            </div>
            {role === "provider" && (
              <p className="text-xs text-gray-500 mb-4">
                {t("auth.signup.skipNote")}
              </p>
            )}
          </>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={handleNext}
            disabled={
              isSubmitting ||
              (currentSubStep === 2 &&
                formData.categories.length > 0 &&
                !canProceedFromCategories())
            }
            className="w-full min-h-11 py-3 bg-[#024CEE] text-white rounded-xl font-bold hover:bg-blue-700 transition-all disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024CEE]"
          >
            {isSubmitting
              ? t("common.loading")
              : currentSubStep === (role === "provider" ? 3 : 1)
                ? "Submit & continue →"
                : "Next step →"}
          </button>
          <button
            type="button"
            onClick={handleSkip}
            disabled={isSubmitting}
            className="w-full min-h-11 py-3 border border-gray-200 text-gray-500 rounded-xl font-medium hover:border-blue-300 hover:text-gray-900 transition-all disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024CEE]"
          >
            {t("auth.signup.skip")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdditionalInfo;
