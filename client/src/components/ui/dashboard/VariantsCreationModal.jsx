import React, { useState, useMemo } from "react";
import {
  X,
  Layers,
  Check,
  Tag,
  DollarSign,
  Clock,
  AlertCircle,
} from "lucide-react";
import { useT } from "../../../i18n/index.jsx";
import ModalPortal from "../ModalPortal";

function VariantsCreationModal({ isOpen, onClose, onSubmit }) {
  const t = useT();
  const [formData, setFormData] = useState({
    label: "",
    price: "",
    deliveryTime: "",
  });
  const [touched, setTouched] = useState({});

  // 1. Define Frontend Validation Rules (Matching your Backend variantValidator)
  const errors = useMemo(() => {
    return {
      label:
        formData.label.trim().length < 3
          ? t("client.variantsModal.errorLabel")
          : null,
      price:
        !formData.price || parseFloat(formData.price) < 1
          ? t("client.variantsModal.errorPrice")
          : null,
      deliveryTime:
        !formData.deliveryTime || parseInt(formData.deliveryTime) < 1
          ? t("client.variantsModal.errorDays")
          : null,
    };
  }, [formData, t]);

  const isFormValid = !errors.label && !errors.price && !errors.deliveryTime;

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isFormValid) {
      onSubmit({
        label: formData.label.trim(),
        price: parseFloat(formData.price),
        deliveryTime: parseInt(formData.deliveryTime),
      });
      setFormData({ label: "", price: "", deliveryTime: "" });
      setTouched({});
      onClose();
    }
  };

  return (
    <ModalPortal>
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain p-4">
      <div
        className="absolute inset-0 bg-ink-950/60 animate-in fade-in duration-300"
        onClick={onClose}
      />

      <div className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-[32px] border border-paper-line bg-white shadow-lift animate-in zoom-in-95 duration-300">
        <button
          type="button"
          onClick={onClose}
          aria-label={t("client.timelineModal.close")}
          className="absolute top-6 right-6 flex h-10 w-10 items-center justify-center text-ink-600 hover:border-brand-600 hover:text-ink-950 border border-ink-300 bg-white rounded-full transition-colors"
        >
          <X size={20} />
        </button>

        <form onSubmit={handleSubmit} className="p-8">
          <div className="flex items-center gap-4 mb-10">
            <div className="w-12 h-12 rounded-2xl bg-solid flex items-center justify-center text-white">
              <Layers size={24} />
            </div>
            <div>
              <h3 className="text-2xl font-semibold text-ink-950 leading-none">
                {t("client.variantsModal.title")}
              </h3>
              <p className="text-ink-500 text-sm mt-1">
                {t("client.variantsModal.subtitle")}
              </p>
            </div>
          </div>

          {/* Label Input */}
          <div className="space-y-2 mb-6">
            <label className="flex items-center gap-2 text-[13px] font-semibold text-ink-700">
              <Tag size={12} /> {t("client.variantsModal.tierName")}
            </label>
            <input
              autoFocus
              value={formData.label}
              onChange={(e) => handleChange("label", e.target.value)}
              onBlur={() => handleBlur("label")}
              placeholder={t("client.variantsModal.placeholder")}
              className={`w-full p-5 rounded-2xl bg-white border outline-none transition-all font-semibold placeholder:text-ink-400 ${
                touched.label && errors.label
                  ? "border-red-600"
                  : "border-ink-300 focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
              }`}
            />
            {touched.label && errors.label && (
              <p className="flex items-center gap-1 text-xs font-semibold text-red-700">
                <AlertCircle size={10} /> {errors.label}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 mb-10">
            {/* Price Input */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-semibold text-ink-700">
                <DollarSign size={12} /> {t("client.variantsModal.price")}
              </label>
              <input
                type="number"
                value={formData.price}
                onChange={(e) => handleChange("price", e.target.value)}
                onBlur={() => handleBlur("price")}
                placeholder="0.00"
                className={`w-full p-4 rounded-2xl bg-white border outline-none transition-all font-semibold placeholder:text-ink-400 ${
                  touched.price && errors.price
                    ? "border-red-600"
                    : "border-ink-300 focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                }`}
              />
              {touched.price && errors.price && (
                <p className="text-xs font-semibold text-red-700">
                  {errors.price}
                </p>
              )}
            </div>

            {/* Delivery Input */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-semibold text-ink-700">
                <Clock size={12} /> {t("client.variantsModal.days")}
              </label>
              <input
                type="number"
                value={formData.deliveryTime}
                onChange={(e) => handleChange("deliveryTime", e.target.value)}
                onBlur={() => handleBlur("deliveryTime")}
                placeholder={t("client.variantsModal.days")}
                className={`w-full p-4 rounded-2xl bg-white border outline-none transition-all font-semibold placeholder:text-ink-400 ${
                  touched.deliveryTime && errors.deliveryTime
                    ? "border-red-600"
                    : "border-ink-300 focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                }`}
              />
              {touched.deliveryTime && errors.deliveryTime && (
                <p className="text-xs font-semibold text-red-700">
                  {errors.deliveryTime}
                </p>
              )}
            </div>
          </div>

          {/* Dynamic Action Button */}
          <button
            type="submit"
            disabled={!isFormValid}
            className={`w-full flex items-center justify-center gap-3 py-5 rounded-[20px] text-sm font-semibold transition-all active:scale-[0.98] ${
              isFormValid
                ? "bg-solid text-white hover:bg-solid-hover"
                : "bg-ink-100 text-ink-500 cursor-not-allowed opacity-50"
            }`}
          >
            {t("client.variantsModal.deploy")}{" "}
            <Check size={18} className={isFormValid ? "animate-pulse" : ""} />
          </button>
        </form>
      </div>
    </div>
    </ModalPortal>
  );
}

export default VariantsCreationModal;
