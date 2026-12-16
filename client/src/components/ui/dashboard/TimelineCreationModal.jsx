import React, { useState, useMemo } from "react";
import {
  X,
  Calendar,
  Check,
  Tag,
  DollarSign,
  Users,
  Clock,
  Timer,
} from "lucide-react";
import { useT } from "../../../i18n/index.jsx";
import ModalPortal from "../ModalPortal";

function TimelineModal({ isOpen, onClose, onSubmit }) {
  const t = useT();
  const [formData, setFormData] = useState({
    label: "",
    price: "",
    maxParticipants: "", // Replaced limit
    startDate: "",
    endDate: "",
    deadlineDate: "",
  });

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Logic Validation mirroring your backend constraints
  const validation = useMemo(() => {
    const { label, price, maxParticipants, deadlineDate, startDate, endDate } =
      formData;
    const errors = {};

    if (label && (label.length < 3 || label.length > 100))
      errors.label = t("client.timelineModal.errorLabel");
    if (price && parseFloat(price) < 1)
      errors.price = t("client.timelineModal.errorPrice");
    if (maxParticipants && parseInt(maxParticipants) < 1)
      errors.maxParticipants = t("client.timelineModal.errorParticipants");

    // Date Logic Checks
    if (deadlineDate && startDate) {
      if (new Date(startDate) <= new Date(deadlineDate)) {
        errors.startDate = t("client.timelineModal.errorStart");
      }
    }
    if (startDate && endDate) {
      if (new Date(endDate) <= new Date(startDate)) {
        errors.endDate = t("client.timelineModal.errorEnd");
      }
    }

    const isComplete =
      label && price && maxParticipants && deadlineDate && startDate && endDate;
    const hasErrors = Object.keys(errors).length > 0;

    return { errors, isValid: isComplete && !hasErrors };
  }, [formData, t]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validation.isValid) return;

    onSubmit({
      ...formData,
      price: parseFloat(formData.price) || 0,
      maxParticipants: parseInt(formData.maxParticipants) || 0,
    });
    setFormData({
      label: "",
      price: "",
      maxParticipants: "",
      startDate: "",
      endDate: "",
      deadlineDate: "",
    });
    onClose();
  };

  const errorTextStyle =
    "text-xs font-semibold text-red-700 mt-1 animate-in fade-in slide-in-from-top-1";

  return (
    <ModalPortal>
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-ink-950/60 animate-in fade-in duration-500"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-[32px] border border-paper-line bg-white shadow-lift animate-in zoom-in-95 slide-in-from-bottom-4 duration-300"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t("client.timelineModal.close")}
          className="absolute top-6 right-6 flex h-10 w-10 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-600 transition-colors hover:border-brand-600 hover:text-ink-950"
        >
          <X size={20} />
        </button>

        <form onSubmit={handleSubmit} className="p-8">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-solid flex items-center justify-center text-white">
              <Calendar size={24} strokeWidth={2.5} />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-ink-950 tracking-tight">
                {t("client.timelineModal.title")}
              </h3>
              <p className="text-ink-500 text-xs font-medium flex items-center gap-1">
                <Clock size={12} /> {t("client.timelineModal.subtitle")}
              </p>
            </div>
          </div>

          {/* Label Input */}
          <div className="space-y-2 mb-6">
            <label className="flex items-center gap-2 text-[13px] font-medium text-ink-700">
              <Tag size={12} /> {t("client.timelineModal.batchLabel")}
            </label>
            <input
              autoFocus
              required
              value={formData.label}
              onChange={(e) => handleChange("label", e.target.value)}
              placeholder={t("client.timelineModal.labelPlaceholder")}
              className="w-full p-4 rounded-2xl bg-white border border-ink-300 placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700 outline-none transition-all text-ink-950 font-semibold"
            />
            {validation.errors.label && (
              <p className={errorTextStyle}>{validation.errors.label}</p>
            )}
          </div>

          {/* Price & Participants Row */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-medium text-ink-700">
                <DollarSign size={12} /> {t("client.timelineModal.price")}
              </label>
              <input
                type="number"
                required
                value={formData.price}
                onChange={(e) => handleChange("price", e.target.value)}
                placeholder="0.00"
                className="w-full p-4 rounded-2xl bg-white border border-ink-300 placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700 outline-none transition-all text-ink-950 font-semibold"
              />
              {validation.errors.price && (
                <p className={errorTextStyle}>{validation.errors.price}</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-medium text-ink-700">
                <Users size={12} /> {t("client.timelineModal.capacity")}
              </label>
              <input
                type="number"
                required
                value={formData.maxParticipants}
                onChange={(e) =>
                  handleChange("maxParticipants", e.target.value)
                }
                placeholder={t("client.timelineModal.capacityPlaceholder")}
                className="w-full p-4 rounded-2xl bg-white border border-ink-300 placeholder:text-ink-400 focus:border-brand-700 focus:ring-1 focus:ring-brand-700 outline-none transition-all text-ink-950 font-semibold"
              />
              {validation.errors.maxParticipants && (
                <p className={errorTextStyle}>
                  {validation.errors.maxParticipants}
                </p>
              )}
            </div>
          </div>

          {/* Dates Section - Light Tints */}
          <div className="bg-paper-subtle p-6 rounded-[28px] border border-paper-line space-y-5 mb-8">
            <div className="flex flex-col">
              <p className="text-[13px] font-semibold text-amber-700 mb-2 flex items-center gap-1.5">
                <Timer size={12} /> {t("client.timelineModal.deadline")}
              </p>
              <input
                type="date"
                required
                className="w-full rounded-lg border border-ink-300 bg-white px-3 py-2 text-sm font-medium text-ink-900 outline-none focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                value={formData.deadlineDate}
                onChange={(e) => handleChange("deadlineDate", e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-paper-line">
              <div>
                <p className="text-[13px] font-semibold text-emerald-700 mb-2">
                  {t("client.timelineModal.startDate")}
                </p>
                <input
                  type="date"
                  required
                  className="w-full rounded-lg border border-ink-300 bg-white px-3 py-2 text-sm font-medium text-ink-900 outline-none focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                  value={formData.startDate}
                  onChange={(e) => handleChange("startDate", e.target.value)}
                />
                {validation.errors.startDate && (
                  <p className={errorTextStyle}>
                    {validation.errors.startDate}
                  </p>
                )}
              </div>
              <div>
                <p className="text-[13px] font-semibold text-ink-600 mb-2">
                  {t("client.timelineModal.endDate")}
                </p>
                <input
                  type="date"
                  required
                  className="w-full rounded-lg border border-ink-300 bg-white px-3 py-2 text-sm font-medium text-ink-900 outline-none focus:border-brand-700 focus:ring-1 focus:ring-brand-700"
                  value={formData.endDate}
                  onChange={(e) => handleChange("endDate", e.target.value)}
                />
                {validation.errors.endDate && (
                  <p className={errorTextStyle}>{validation.errors.endDate}</p>
                )}
              </div>
            </div>
          </div>

          {/* Action Button */}
          <button
            type="submit"
            disabled={!validation.isValid}
            className={`w-full group flex items-center justify-center gap-3 py-5 rounded-[22px] text-sm font-semibold transition-all active:scale-95 ${
              validation.isValid
                ? "bg-solid text-white hover:bg-solid-hover"
                : "bg-ink-100 text-ink-500 cursor-not-allowed"
            }`}
          >
            {t("client.timelineModal.create")}
            <Check
              size={18}
              strokeWidth={3}
              className={validation.isValid ? "animate-pulse" : ""}
            />
          </button>
        </form>
      </div>
    </div>
    </ModalPortal>
  );
}

export default TimelineModal;
