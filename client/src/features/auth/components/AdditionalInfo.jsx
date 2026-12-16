import React, { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Info } from "lucide-react";
import ProfileImageUpload from "./ProfileImageUpload";
import FileUpload from "./FileUpload";
import { useT } from "../../../i18n";

const EMPTY_FORM = {
  profileImage: null,
  about: "",
  idDocument: null,
};

const AdditionalInfo = ({
  role,
  onBack,
  onSkip,
  onComplete,
  initialProfileImage,
  initialData,
  isSubmitting = false,
  error = "",
}) => {
  const t = useT();
  const isProvider = role === "provider";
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
  };

  const handleBack = () => {
    onBack?.(formData);
  };

  const handleComplete = () => {
    onComplete?.(formData);
  };

  const handleSkip = () => {
    // Pass whatever has been entered so far instead of silently discarding it.
    onSkip?.(formData);
  };

  const inputBaseStyle =
    "w-full rounded-xl border border-ink-300 bg-white px-3 py-2.5 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700";

  const trimmedAbout = formData.about.trim();
  const showAboutMinHint =
    isProvider && trimmedAbout.length > 0 && trimmedAbout.length < 10;

  return (
    <div className="w-full max-w-[560px] text-left px-4 sm:px-0 animate-fade-up">
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleBack}
        disabled={isSubmitting}
        className="mb-5 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-ink-300 bg-white px-3 py-1.5 text-sm text-ink-600 transition-colors hover:border-brand-600 hover:text-ink-950 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
      >
        <ArrowLeft
          className="h-4 w-4 rtl:rotate-180"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        {t("common.back")}
      </button>

      {isSubmitting && (
        <div
          role="status"
          aria-live="polite"
          className="mb-6 flex flex-col items-center justify-center gap-2 rounded-xl border border-paper-line bg-ink-50 p-4"
        >
          <span
            aria-hidden="true"
            className="h-5 w-5 animate-spin rounded-full border-2 border-ink-900 border-t-transparent motion-reduce:animate-none"
          />
          <span className="text-sm font-medium text-ink-900">
            {t("common.loading")}
          </span>
        </div>
      )}

      <h1 className="mb-1 text-[22px] font-semibold leading-snug tracking-[-0.01em] text-ink-950">
        {isProvider
          ? t("auth.providerSignup.profileTitle")
          : t("auth.additional.profileTitle")}
      </h1>
      <p className="mb-6 text-sm leading-relaxed text-ink-600">
        {isProvider
          ? t("auth.providerSignup.profileSubtitle")
          : t("auth.additional.profileIndividualDesc")}
      </p>

      {isProvider && (
        <p className="mb-6 flex items-start gap-2.5 rounded-xl border border-paper-line bg-paper-subtle p-3.5 text-[13px] leading-relaxed text-ink-600">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-ink-700"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span>{t("auth.providerSignup.profileNote")}</span>
        </p>
      )}

      <div className="mb-6">
        <ProfileImageUpload
          file={formData.profileImage}
          onUpload={(file) => updateField("profileImage", file)}
          onRemove={() => updateField("profileImage", null)}
        />
      </div>

      {isProvider ? (
        <div className="mb-6">
          <label
            htmlFor="provider-about"
            className="mb-2 block text-sm font-medium text-ink-800"
          >
            {t("auth.providerSignup.aboutLabel")}
          </label>
          <textarea
            id="provider-about"
            value={formData.about}
            onChange={(e) => updateField("about", e.target.value)}
            placeholder={t("auth.providerSignup.aboutPlaceholder")}
            rows={4}
            className={`${inputBaseStyle} resize-none`}
            maxLength={600}
            aria-describedby={
              showAboutMinHint
                ? "provider-about-hint provider-about-min"
                : "provider-about-hint"
            }
          />
          <div className="mt-1.5 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <p
              id="provider-about-hint"
              className="text-[12px] leading-relaxed text-ink-500"
            >
              {t("auth.providerSignup.aboutHint")}
            </p>
            <span className="text-[12px] tabular-nums text-ink-500">
              {formData.about.length}/600
            </span>
          </div>
          {showAboutMinHint && (
            <p
              id="provider-about-min"
              className="mt-1 text-[12px] font-medium text-amber-700"
            >
              {t("auth.providerSignup.aboutMin")}
            </p>
          )}
        </div>
      ) : (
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

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={handleComplete}
          disabled={isSubmitting}
          className="w-full min-h-11 cursor-pointer rounded-xl bg-solid py-3 font-semibold text-on-solid transition-colors hover:bg-solid-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          {isSubmitting
            ? t("common.loading")
            : isProvider
              ? t("auth.providerSignup.submitProfile")
              : t("auth.additional.submit")}
        </button>
        <button
          type="button"
          onClick={handleSkip}
          disabled={isSubmitting}
          className="w-full min-h-11 cursor-pointer rounded-xl border border-ink-300 bg-white py-3 font-medium text-ink-700 transition-colors hover:border-ink-400 hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        >
          {isProvider
            ? t("auth.providerSignup.skipProfile")
            : t("auth.signup.skip")}
        </button>
      </div>
    </div>
  );
};

export default AdditionalInfo;
