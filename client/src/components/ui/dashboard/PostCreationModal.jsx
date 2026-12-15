import { X, Send, Pin, Layout, AlignLeft, Globe } from "lucide-react";
import React, { useState } from "react";
import { useT } from "../../../i18n/index.jsx";
import ModalPortal from "../ModalPortal";

function PostCreationModal({ isOpen, onClose, onSubmit }) {
  const t = useT();
  const [description, setDescription] = useState("");
  const [isPinned, setIsPinned] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      description: description.trim(),
      isPinned,
    });
    setDescription("");
    setIsPinned(false);
    onClose();
  };

  return (
    <ModalPortal>
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-500"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-[32px] bg-white shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t("client.timelineModal.close")}
          className="absolute top-6 right-6 rounded-full p-2 text-ink-500 hover:bg-ink-100 transition-colors"
        >
          <X size={20} />
        </button>

        <form onSubmit={handleSubmit} className="p-8">
          {/* Header Section */}
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
              <Layout size={24} />
            </div>
            <div>
              <h3 className="text-2xl font-semibold text-ink-950 leading-none">
                {t("client.postModal.title")}
              </h3>
              <p className="text-ink-500 text-sm mt-1 flex items-center gap-1">
                <Globe size={12} /> {t("client.postModal.subtitle")}
              </p>
            </div>
          </div>

          {/* Description Input */}
          <div className="space-y-3 mb-6">
            <label className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-500">
              <AlignLeft size={12} /> {t("client.postModal.prompt")}
            </label>
            <textarea
              autoFocus
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("client.postModal.placeholder")}
              className="w-full min-h-[160px] p-5 rounded-2xl bg-ink-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white outline-none transition-all text-ink-950 resize-none text-lg"
            />
          </div>

          {/* Settings / Pinned State */}
          <div
            onClick={() => setIsPinned(!isPinned)}
            className={`group flex items-center justify-between p-4 rounded-2xl border-2 transition-all cursor-pointer mb-8 ${
              isPinned
                ? "border-amber-500/50 bg-amber-500/5"
                : "border-ink-100 bg-transparent hover:border-ink-200 "
            }`}
          >
            <div className="flex items-center gap-4">
              <div
                className={`p-2.5 rounded-xl transition-all ${
                  isPinned
                    ? "bg-amber-500 text-white"
                    : "bg-ink-100 text-ink-500 group-hover:text-ink-600"
                }`}
              >
                <Pin size={20} className={isPinned ? "rotate-45" : ""} />
              </div>
              <div>
                <p className="font-bold text-ink-950 ">
                  {t("client.postModal.pin")}
                </p>
                <p className="text-xs text-ink-500">
                  {t("client.postModal.pinHint")}
                </p>
              </div>
            </div>

            {/* Custom Toggle UI */}
            <div
              className={`w-12 h-6 rounded-full transition-colors relative ${isPinned ? "bg-amber-500" : "bg-ink-200 "}`}
            >
              <div
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${isPinned ? "left-7" : "left-1"}`}
              />
            </div>
          </div>

          {/* Action Button */}
          <button
            type="submit"
            className="w-full group flex items-center justify-center gap-3 bg-solid-strong text-white py-5 rounded-[20px] font-semibold uppercase tracking-widest text-xs hover:opacity-90 transition-all active:scale-[0.97] shadow-xl"
          >
            {t("client.postModal.share")}
            <Send
              size={18}
              className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform"
            />
          </button>
        </form>
      </div>
    </div>
    </ModalPortal>
  );
}

export default PostCreationModal;
