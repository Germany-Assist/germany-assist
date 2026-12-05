import React, { useId, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { useT } from "../../../i18n";

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

const ProfileImageUpload = ({ file, onUpload, onRemove }) => {
  const t = useT();
  const inputId = useId();
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setError("");
    if (selectedFile && selectedFile.size > MAX_FILE_SIZE) {
      setError(t("auth.file.tooLarge"));
      return;
    }
    if (selectedFile) onUpload(selectedFile);
  };

  const handleRemove = () => {
    if (onRemove) {
      onRemove();
    }
  };

  const isFile = file instanceof File;
  const isUrl = typeof file === "string" && file.startsWith("http");
  const imgSrc = isFile ? URL.createObjectURL(file) : isUrl ? file : null;

  return (
    <div>
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-[rgb(var(--ink-900))] mb-1"
      >
        {t("auth.profile.label")}
        <span className="text-[rgb(var(--ink-500))] font-normal text-xs">
          {" "}
          — {t("auth.profile.optional")}
        </span>
      </label>
      <div className="relative border-2 border-dashed border-[rgb(var(--paper-line))] rounded-xl py-5 text-center bg-[rgb(var(--paper-subtle))] transition-all focus-within:border-[rgb(var(--ink-900))] focus-within:ring-2 focus-within:ring-[rgb(var(--ink-900))] focus-within:ring-offset-2 hover:border-[rgb(var(--ink-900))]">
        <input
          id={inputId}
          type="file"
          accept=".jpg,.jpeg,.png"
          className="sr-only"
          onChange={handleFileChange}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={error ? `${inputId}-error` : undefined}
        />
        {imgSrc ? (
          <div className="flex flex-col items-center">
            <img
              src={imgSrc}
              alt={t("auth.profile.previewAlt")}
              className="w-20 h-20 rounded-xl object-cover mb-2"
              onError={(e) => {
                e.target.src = "";
                e.target.alt = t("auth.profile.imageFailed");
              }}
            />
            <div className="flex items-center gap-2">
              <label
                htmlFor={inputId}
                className="text-xs text-emerald-700 font-medium cursor-pointer underline underline-offset-2"
              >
                {isFile ? file.name : t("auth.profile.current")} —{" "}
                {t("auth.profile.change")}
              </label>
              <button
                type="button"
                onClick={handleRemove}
                aria-label={t("auth.profile.remove")}
                className="w-11 h-11 flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <label htmlFor={inputId} className="block cursor-pointer px-4">
            <span className="flex justify-center text-[rgb(var(--ink-900))] mb-1">
              <ImagePlus size={26} aria-hidden="true" />
            </span>
            <span className="text-sm text-[rgb(var(--ink-900))] font-medium">
              {t("auth.profile.upload")}
            </span>
            <span className="block text-xs text-[rgb(var(--ink-400))] mt-0.5">
              {t("auth.profile.specs")}
            </span>
          </label>
        )}
      </div>
      {error && (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="text-xs text-red-600 mt-1"
        >
          {error}
        </p>
      )}
    </div>
  );
};

export default ProfileImageUpload;
