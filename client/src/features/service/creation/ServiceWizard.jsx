import React, { useState, useEffect, useMemo } from "react";
import { ShieldAlert } from "lucide-react";
import WizardProgress from "./WizardProgress";
import StepBasics from "./steps/StepBasics";
import LivePreview from "./steps/LivePreview";
import StepMedia from "./steps/StepMedia";
import StepTypeAndPricing from "./steps/StepTypeAndPricing";
import StepReviewChoice from "./steps/StepReviewChoice"; // Import the new step
import {
  createNewService,
  updateService,
  serviceProviderGetVerificationStatus,
} from "../../../api/serviceProviderApis";
import CreationSuccess from "./CreationSuccess";
import { useMeta } from "../../../contexts/MetadataContext";
import StatusModal from "../../../components/ui/StatusModal";
import { getErrorMessage } from "../../../api/errorMessages";
import { useT } from "../../../i18n/index.jsx";

const ServiceWizard = ({
  initialData = null,
  isEditMode = false,
  priceLocked = false,
}) => {
  const t = useT();
  const [currentStep, setCurrentStep] = useState(1);
  const [, setIsSubmitting] = useState(false);
  const [successServiceId, setSuccessServiceId] = useState(null);
  const [statusModalCon, setStatusModalCon] = useState(null);
  const [subcategories, setSubcategories] = useState([]);
  const [deletedAssets, setDeletedAssets] = useState([]);
  const [verifiedCategoryIds, setVerifiedCategoryIds] = useState(null);
  const [verificationError, setVerificationError] = useState("");
  const { categories } = useMeta();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await serviceProviderGetVerificationStatus();
        const requests = Array.isArray(response?.data) ? response.data : [];
        const approved = requests
          .filter(
            (request) =>
              request.type === "category" &&
              request.status === "approved" &&
              request.relatedId,
          )
          .map((request) => request.relatedId);
        if (active) {
          setVerifiedCategoryIds(approved);
          setVerificationError("");
        }
      } catch (error) {
        if (active) {
          setVerifiedCategoryIds([]);
          setVerificationError(getErrorMessage(error));
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const currentCategoryId = isEditMode ? initialData?.category?.id : null;

  const selectableCategories = useMemo(() => {
    if (!Array.isArray(categories)) return [];
    if (verifiedCategoryIds === null) return [];
    const approved = new Set(verifiedCategoryIds);
    return categories.filter(
      (category) =>
        approved.has(category.id) ||
        (isEditMode && category.id === currentCategoryId),
    );
  }, [categories, verifiedCategoryIds, isEditMode, currentCategoryId]);

  const hasVerifiedCategory = useMemo(() => {
    if (verifiedCategoryIds === null) return false;
    const approved = new Set(verifiedCategoryIds);
    return selectableCategories.some((category) => approved.has(category.id));
  }, [selectableCategories, verifiedCategoryIds]);

  const [formData, setFormData] = useState({
    title: "",
    category: "",
    subcategory: "",
    description: "",
    requirements: [""],
    limitToPause: 0,
    requestedStatus: "draft",
    assets: [],
    variants: [],
    timelines: [],
    type: "oneTime",
  });

  useEffect(() => {
    if (isEditMode && initialData) {
      let requirementsArray = [""];
      try {
        if (typeof initialData.requirements === "string") {
          const parsed = JSON.parse(initialData.requirements);
          requirementsArray = Array.isArray(parsed)
            ? parsed
            : [initialData.requirements];
        } else if (Array.isArray(initialData.requirements)) {
          requirementsArray = initialData.requirements;
        }
      } catch {
        requirementsArray = initialData.requirements
          ? [initialData.requirements]
          : [""];
      }

      const categoryId = initialData.category?.id || "";
      const subcategoryId = initialData.subCategory?.id || "";

      if (categories && categoryId) {
        const mainCat = categories.find((i) => i.id === categoryId);
        setSubcategories(mainCat?.subcategories || []);
      }

      setFormData({
        id: initialData.id,
        title: initialData.title || "",
        description: initialData.description || "",
        type: initialData.type || "oneTime",
        category: categoryId,
        subcategory: subcategoryId,
        requirements: requirementsArray.length > 0 ? requirementsArray : [""],
        limitToPause: initialData.limitToPause || 0,
        requestedStatus: initialData.status || "draft",
        variants: (initialData.variants || []).map((v) => ({
          id: v.id,
          label: v.label || "",
          price: v.price || 0,
          deliveryTime: v.deliveryTime || "",
        })),
        timelines: (initialData.timelines || []).map((t) => ({
          id: t.id,
          label: t.label || "",
          price: t.price || 0,
          maxParticipants: t.maxParticipants || t.limit || 1,
          startDate: t.startDate || "",
          endDate: t.endDate || "",
          deadlineDate: t.deadlineDate || "",
        })),
        assets: (initialData.assets || [])
          .filter((asset) => !asset.thumb)
          .map((asset) => ({
            ...asset,
            mediaType:
              asset.mediaType ||
              (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(asset.url || "")
                ? "video"
                : "image"),
            isExisting: true,
            name: asset.name,
          })),
      });
    }
  }, [isEditMode, initialData, categories]);

  const updateCategory = (categoryData) => {
    const mainCat = categories.find((i) => i.id === categoryData.category);
    setSubcategories(mainCat?.subcategories || []);
    setFormData((prev) => ({
      ...prev,
      category: categoryData.category,
      subcategory: "",
    }));
  };

  const updateFormData = (newData) => {
    setFormData((prev) => ({ ...prev, ...newData }));
  };

  const trackDeletedAsset = (name) => {
    if (name) setDeletedAssets((prev) => [...prev, name]);
  };

  const nextStep = () => setCurrentStep((prev) => prev + 1);
  const prevStep = () => setCurrentStep((prev) => prev - 1);

  // Updated handleSubmit to accept the final status (draft/review)
  const handleSubmit = async () => {
    setIsSubmitting(true);
    const sendData = new FormData();

    sendData.append("title", formData.title);
    sendData.append("subcategoryId", formData.subcategory);
    sendData.append("description", formData.description);
    sendData.append("type", formData.type);
    sendData.append("limitToPause", formData.limitToPause);
    // Append the status chosen in StepReviewChoice
    sendData.append("status", formData.requestedStatus);

    sendData.append(
      "requirements",
      JSON.stringify(formData.requirements.filter((r) => r.trim() !== "")),
    );
    sendData.append("variants", JSON.stringify(formData.variants));
    sendData.append("timelines", JSON.stringify(formData.timelines));

    if (isEditMode && deletedAssets.length > 0) {
      sendData.append("deletedAssets", JSON.stringify(deletedAssets));
    }

    let uploadIndex = 0;
    const mediaOrder = [];
    formData.assets.forEach((asset) => {
      if (asset.file) {
        sendData.append("images", asset.file);
        sendData.append(`imageKeys[${uploadIndex}]`, asset.key);
        mediaOrder.push(`new:${uploadIndex}`);
        uploadIndex++;
      } else if (asset.name) {
        mediaOrder.push(asset.name);
      }
    });
    sendData.append("mediaOrder", JSON.stringify(mediaOrder));
    try {
      const response = isEditMode
        ? await updateService(initialData.id, sendData)
        : await createNewService(sendData);
      if (response.status === 201 || response.status === 200) {
        setIsSubmitting(false);
        setSuccessServiceId(initialData?.id || response.data.data.id);
        nextStep();
      }
    } catch (error) {
      const message = getErrorMessage(error);
      setStatusModalCon({
        isOpen: true,
        type: "error",
        onClose: () => setStatusModalCon(null),
        message: message,
        buttonText: t("common.retry"),
      });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative mx-auto w-full max-w-[1180px]">
      <StatusModal {...statusModalCon} />

      {isEditMode && initialData?.rejectionReason && currentStep < 5 && (
        <div className="mb-6 flex flex-col gap-4 rounded-xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:gap-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-red-200 bg-white text-red-600">
            <ShieldAlert size={20} strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div className="flex-1 text-left">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-red-700">
              {t("service.create.updateRequired")}
            </span>
            <h3 className="mt-1 text-[14px] font-medium text-ink-950">
              {t(
                "service.create.rejectionReason",
                "Rejection Reason: {reason}",
                {
                  reason: initialData.rejectionReason,
                },
              )}
            </h3>
          </div>
        </div>
      )}

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-paper-line bg-white px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-600">
            {isEditMode
              ? t("service.create.modifying")
              : t("service.create.creating")}
          </span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-500">
          {t("service.create.progress", "Progress: Step {current} / 4", {
            current: currentStep,
          })}
        </span>
      </div>

      <div className="mb-8 md:mb-10">
        <WizardProgress currentStep={currentStep} />
      </div>

      <main className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-8">
        <div className="rounded-2xl border border-paper-line bg-white p-5 md:p-8">
          {currentStep === 1 && (
            <StepBasics
              data={formData}
              onUpdate={updateFormData}
              onNext={nextStep}
              categories={selectableCategories}
              updateCategory={updateCategory}
              subcategories={subcategories}
              isEditMode={isEditMode}
              verificationLoading={verifiedCategoryIds === null}
              verificationError={verificationError}
              hasVerifiedCategory={hasVerifiedCategory}
            />
          )}
          {currentStep === 2 && (
            <StepTypeAndPricing
              data={formData}
              onUpdate={updateFormData}
              onNext={nextStep}
              onBack={prevStep}
              isEditMode={isEditMode}
              priceLocked={priceLocked}
            />
          )}
          {currentStep === 3 && (
            <StepMedia
              data={formData}
              onUpdate={updateFormData}
              onAssetDeleted={trackDeletedAsset}
              onBack={prevStep}
              onNext={nextStep}
              isEditMode={isEditMode}
            />
          )}
          {currentStep === 4 && (
            <StepReviewChoice
              data={formData}
              onBack={prevStep}
              onUpdate={updateFormData}
              onComplete={handleSubmit}
              isEditMode={isEditMode}
            />
          )}
          {currentStep === 5 && (
            <CreationSuccess
              serviceId={successServiceId}
              isEditMode={isEditMode}
              status={formData.requestedStatus}
            />
          )}
        </div>

        <aside className="sticky top-24 hidden lg:block">
          <div className="rounded-2xl border border-paper-line bg-paper-subtle p-3">
            <div className="mb-2 flex items-center justify-between px-2 pt-1">
              <span className="meta">{t("service.create.livePreview")}</span>
              <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-ink-400">
                {t("service.create.previewBadge", "Preview")}
              </span>
            </div>
            <LivePreview data={formData} categories={categories} />
          </div>
        </aside>
      </main>
    </div>
  );
};

export default ServiceWizard;
