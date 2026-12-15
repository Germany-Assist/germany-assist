import React, { useState, useEffect, useMemo, useRef } from "react";
import { ShieldAlert } from "lucide-react";
import WizardProgress from "./WizardProgress";
import StepListingType from "./steps/StepListingType";
import StepDetails from "./steps/StepDetails";
import StepReview from "./steps/StepReview";
import LivePreview from "./steps/LivePreview";
import {
  createNewService,
  updateService,
  serviceProviderGetVerificationStatus,
} from "../../../api/serviceProviderApis";
import CreationSuccess from "./CreationSuccess";
import { useMeta } from "../../../contexts/MetadataContext";
import StatusModal from "../../../components/ui/StatusModal";
import {
  getErrorMessage,
  getErrorDetails,
} from "../../../api/errorMessages";
import { useT } from "../../../i18n/index.jsx";
import {
  normalizeSessions,
  summarizeSessions,
} from "../sessions";

const TOTAL_STEPS = 3;
const SUCCESS_STEP = 4;

const ServiceWizard = ({
  initialData = null,
  isEditMode = false,
  priceLocked = false,
}) => {
  const t = useT();
  const [currentStep, setCurrentStep] = useState(isEditMode ? 2 : 1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successServiceId, setSuccessServiceId] = useState(null);
  const [submittedStatus, setSubmittedStatus] = useState("draft");
  const [statusModalCon, setStatusModalCon] = useState(null);
  const [submitErrors, setSubmitErrors] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [deletedAssets, setDeletedAssets] = useState([]);
  const [verifiedCategoryIds, setVerifiedCategoryIds] = useState(null);
  const [verificationError, setVerificationError] = useState("");
  const hydratedServiceIdRef = useRef(null);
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

  /* Only categories approved in the Verification Centre can be listed. The
   * category a service is already filed under stays selectable while editing. */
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

  const hasVerifiedCategory = selectableCategories.length > 0;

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
    sessions: [],
    meetingLink: "",
    deliveryMode: "",
    type: "",
  });

  useEffect(() => {
    if (!isEditMode || !initialData) return;
    const categoryId = initialData.category?.id || "";

    if (hydratedServiceIdRef.current !== initialData.id) {
      hydratedServiceIdRef.current = initialData.id;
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

      const subcategoryId = initialData.subCategory?.id || "";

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
        deliveryMode: initialData.deliveryMode || "online",
        variants: (initialData.variants || []).map((v) => ({
          id: v.id,
          label: v.label || "",
          price: v.price ?? "",
          deliveryTime: v.deliveryTime ?? "",
        })),
        // Archived cohorts are hidden from the editor so saving the service
        // cannot resurrect them or trip the purchase lock at the API.
        timelines: (initialData.timelines || [])
          .filter((t) => !t.isArchived)
          .map((t) => ({
            id: t.id,
            label: t.label || "",
            price: t.price ?? "",
            maxParticipants: t.maxParticipants || t.limit || 1,
            // API dates arrive as ISO timestamps; date inputs need YYYY-MM-DD.
            startDate: String(t.startDate || "").slice(0, 10),
            endDate: String(t.endDate || "").slice(0, 10),
            deadlineDate: String(t.deadlineDate || "").slice(0, 10),
            sessions: normalizeSessions(t.sessions),
          })),
        sessions: normalizeSessions(initialData.sessions),
        meetingLink: initialData.meetingLink || "",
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

    if (categories?.length && categoryId) {
      const mainCat = categories.find((i) => i.id === categoryId);
      setSubcategories(mainCat?.subcategories || []);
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
    setSubmitErrors([]);
    setFormData((prev) => ({ ...prev, ...newData }));
  };

  const scheduleSummary = useMemo(
    () => summarizeSessions(formData.sessions),
    [formData.sessions],
  );

  const trackDeletedAsset = (name) => {
    if (name) setDeletedAssets((prev) => [...prev, name]);
  };

  const nextStep = () =>
    setCurrentStep((prev) => Math.min(prev + 1, TOTAL_STEPS));
  const prevStep = () => {
    setSubmitErrors([]);
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (status) => {
    setIsSubmitting(true);
    setSubmitErrors([]);
    setSubmittedStatus(status);
    setFormData((prev) => ({ ...prev, requestedStatus: status }));

    const sendData = new FormData();
    sendData.append("title", formData.title);
    sendData.append("subcategoryId", formData.subcategory);
    sendData.append("description", formData.description);
    sendData.append("type", formData.type);
    sendData.append("deliveryMode", formData.deliveryMode);
    sendData.append("limitToPause", formData.limitToPause);
    sendData.append("status", status);

    sendData.append(
      "requirements",
      JSON.stringify(formData.requirements.filter((r) => r.trim() !== "")),
    );
    // Only send the option list that belongs to the chosen listing type so a
    // half-filled form from the other type can never leak into validation.
    sendData.append(
      "variants",
      JSON.stringify(formData.type === "oneTime" ? formData.variants : []),
    );
    sendData.append(
      "timelines",
      JSON.stringify(formData.type === "timeline" ? formData.timelines : []),
    );
    sendData.append(
      "sessions",
      JSON.stringify(
        formData.type === "oneTime" ? formData.sessions || [] : [],
      ),
    );
    sendData.append(
      "meetingLink",
      formData.type === "oneTime" ? formData.meetingLink || "" : "",
    );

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
        setCurrentStep(SUCCESS_STEP);
      }
    } catch (error) {
      const details = getErrorDetails(error);
      if (details.length > 0) {
        setSubmitErrors([
          ...new Set(details.map((detail) => detail.msg)),
        ]);
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } else {
        setStatusModalCon({
          isOpen: true,
          type: "error",
          title: t("service.create.review.saveFailedTitle"),
          onClose: () => setStatusModalCon(null),
          message: getErrorMessage(
            error,
            t("service.create.review.saveFailedFallback"),
          ),
          buttonText: t("common.retry"),
        });
      }
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative mx-auto w-full max-w-[1180px] text-left">
      <StatusModal {...statusModalCon} />

      {isEditMode && initialData?.rejectionReason && currentStep < SUCCESS_STEP && (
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
        {currentStep <= TOTAL_STEPS && (
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-500">
            {t("service.create.progress", "Progress: Step {current} / 3", {
              current: currentStep,
            })}
          </span>
        )}
      </div>

      {currentStep <= TOTAL_STEPS && (
        <div className="mb-8 md:mb-10">
          <WizardProgress currentStep={currentStep} />
        </div>
      )}

      <main className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-8">
        <div className="rounded-2xl border border-paper-line bg-white p-5 md:p-8">
          {currentStep === 1 && (
            <StepListingType
              data={formData}
              onUpdate={updateFormData}
              onNext={nextStep}
              locked={priceLocked}
            />
          )}
          {currentStep === 2 && (
            <StepDetails
              data={formData}
              onUpdate={updateFormData}
              onNext={nextStep}
              onBack={prevStep}
              onAssetDeleted={trackDeletedAsset}
              categories={selectableCategories}
              updateCategory={updateCategory}
              subcategories={subcategories}
              verificationLoading={verifiedCategoryIds === null}
              verificationError={verificationError}
              hasVerifiedCategory={hasVerifiedCategory}
              priceLocked={priceLocked}
            />
          )}
          {currentStep === 3 && (
            <StepReview
              data={formData}
              categories={categories}
              subcategories={subcategories}
              onBack={prevStep}
              onSubmit={handleSubmit}
              isEditMode={isEditMode}
              currentStatus={initialData?.status || "draft"}
              submitting={isSubmitting}
              submitErrors={submitErrors}
            />
          )}
          {currentStep === SUCCESS_STEP && (
            <CreationSuccess
              serviceId={successServiceId}
              isEditMode={isEditMode}
              status={submittedStatus}
              schedule={scheduleSummary}
            />
          )}
        </div>

        {currentStep <= 2 && (
          <aside className="sticky top-24 hidden lg:block">
            <div className="rounded-2xl border border-paper-line bg-paper-subtle p-3">
              <LivePreview data={formData} categories={categories} />
            </div>
          </aside>
        )}
      </main>
    </div>
  );
};

export default ServiceWizard;
