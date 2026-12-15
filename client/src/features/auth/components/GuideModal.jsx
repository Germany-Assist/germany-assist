import React, { useEffect } from "react";
import { Check } from "lucide-react";
import { useT } from "../../../i18n";
import ModalPortal from "../../../components/ui/ModalPortal";

const GuideModal = ({ isOpen, onClose, data }) => {
  const t = useT();
  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !data) return null;

  const { Icon, title, desc, benefits } = data;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[500] flex items-center justify-center overflow-y-auto overscroll-contain bg-ink-950/60 p-4 backdrop-blur-sm"
        onClick={onClose}
        role="presentation"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-title"
          className="relative max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-paper-line bg-white shadow-lift"
          onClick={(e) => e.stopPropagation()}
        >
        <div className="p-7 sm:p-8">
          <div className="mb-6">
            {Icon && (
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-full border border-paper-line text-ink-900">
                <Icon
                  className="h-5 w-5"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </div>
            )}
            <h2
              id="guide-title"
              className="font-display text-3xl leading-tight text-ink-950"
            >
              {title}
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
              {desc}
            </p>
          </div>

          <ul className="mb-8 space-y-3 border-t border-paper-line pt-5">
            {benefits.map((benefit, index) => (
              <li key={index} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-solid text-white">
                  <Check
                    className="h-2.5 w-2.5"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                </span>
                <span className="text-[13px] leading-snug text-ink-700">
                  {benefit.text}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-primary w-full"
            >
              {t("auth.guide.gotIt")}
            </button>
          </div>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
};

export default GuideModal;
