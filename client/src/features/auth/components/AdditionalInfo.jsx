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
        prev.profileImage
          ? prev
          : { ...prev, profileImage: initialProfileImage },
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
    // Freelancers may publish without identity verification, so their document
    // upload is optional. Company accounts need an ID and a business
    // registration ("accreditation") before they can submit the step.
    if (subRole !== "company") {
      setErrors({});
      return true;
    }
    const nextErrors = {};
    if (!formData.idDocument) {
      nextErrors.idDocument = t("auth.signup.docsRequiredError");
    }
    if (!formData.businessRegistration) {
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
    "w-full py-2.5 px-3 border-2 border-[rgb(var(--paper-line))] rounded-xl text-sm text-[rgb(var(--ink-900))] bg-white outline-none transition-colors duration-300 focus:border-[rgb(var(--c-green-700))] focus:shadow-[0_0_0_3px_rgb(var(--ink-900)_/_0.07)]";

  return (
    <div className="w-full max-w-[560px] text-left px-4 sm:px-0 animate-fade-up">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3 rounded-xl bg-[rgb(var(--c-red-50))] border border-[rgb(var(--c-red-200))] text-[rgb(var(--c-red-800))] text-sm mb-4 animate-shake"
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
                    ? "bg-solid border-[rgb(var(--ink-900))] text-white ring-4 ring-blue-50"
                    : currentSubStep > step
                      ? "bg-ink-50 border-blue-400 text-blue-400"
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
            {currentSubStep === 1 && t("auth.additional.stepProfile")}
            {currentSubStep === 2 && t("auth.additional.stepCategories")}
            {currentSubStep === 3 && t("auth.sidebar.verification")}
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={handleBack}
        disabled={isSubmitting}
        className="flex items-center gap-1.5 border border-gray-200 rounded-lg min-h-11 py-1.5 px-3 text-sm text-gray-500 hover:border-blue-300 hover:text-gray-900 mb-6 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
      >
        <span aria-hidden="true">←</span> {t("common.back")}
      </button>

      {isSubmitting && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center gap-2 p-4 mb-6 bg-ink-50 rounded-xl border border-paper-line"
        >
          <div className="w-5 h-5 border-2 border-ink-900 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium text-ink-900">
            {t("common.loading")}
          </span>
        </div>
      )}

      <div className="fade-in">
        {currentSubStep === 1 && (
          <>
            <h2 className="text-xl font-bold mb-1">
              {t("auth.additional.profileTitle")}
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              {role === "provider"
                ? t("auth.additional.profileProviderDesc")
                : t("auth.additional.profileIndividualDesc")}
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
                  {t("auth.additional.aboutLabel")}{" "}
                  <span className="text-gray-400 font-normal">
                    {t("auth.additional.aboutHint")}
                  </span>
                </label>
                <textarea
                  id="provider-about"
                  value={formData.about}
                  onChange={(e) => updateField("about", e.target.value)}
                  placeholder={t("auth.additional.aboutPlaceholder")}
                  rows={4}
                  className={`${inputBaseStyle} resize-none`}
                  maxLength={600}
                />
                <div className="flex justify-between mt-1">
                  <span className="text-[11px] text-gray-400">
                    {formData.about.length > 0 && formData.about.length < 80
                      ? t("auth.additional.aboutMin")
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
                  title={t("auth.additional.idTitle")}
                  subtitle={t("auth.additional.idOptionalDesc")}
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
            <h2 className="text-xl font-bold mb-1">
              {t("auth.additional.categoryTitle")}
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              {t("auth.additional.categoryDesc")}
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
            <h2 className="text-xl font-bold mb-1">
              {t("auth.additional.identityTitle")}
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              {subRole === "company"
                ? t("auth.additional.identityDesc")
                : t("auth.additional.identityDescFreelancer")}
            </p>
            <div className="flex flex-col gap-4 mb-6">
              <FileUpload
                title={t("auth.additional.idTitle")}
                subtitle={
                  subRole === "company"
                    ? t("auth.additional.idRequiredDesc")
                    : t("auth.additional.idOptionalDesc")
                }
                badge
                badgeText={
                  subRole === "company"
                    ? t("common.required")
                    : t("common.optional")
                }
                error={subRole === "company" ? errors.idDocument : ""}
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
                title={t("auth.additional.proofTitle")}
                subtitle={t("auth.additional.proofDesc")}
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
              {subRole === "company" && (
                <FileUpload
                  title={t("auth.additional.businessTitle")}
                  subtitle={t("auth.additional.businessDescCompany")}
                  badge
                  badgeText={t("common.required")}
                  error={errors.businessRegistration}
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
              )}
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
            className="w-full min-h-11 py-3 bg-solid text-white rounded-xl font-bold hover:bg-solid-hover transition-all disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
          >
            {isSubmitting
              ? t("common.loading")
              : currentSubStep === (role === "provider" ? 3 : 1)
                ? `${t("auth.additional.submit")} →`
                : `${t("auth.additional.next")} →`}
          </button>
          <button
            type="button"
            onClick={handleSkip}
            disabled={isSubmitting}
            className="w-full min-h-11 py-3 border border-gray-200 text-gray-500 rounded-xl font-medium hover:border-blue-300 hover:text-gray-900 transition-all disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
          >
            {t("auth.signup.skip")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdditionalInfo;
