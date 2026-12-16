import React, { useId, useState } from "react";
import { Paperclip, Upload, X } from "lucide-react";
import { useT } from "../../../i18n";

const MAX_FILES = 3;
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

const FileUpload = ({
  name,
  fieldName,
  title,
  subtitle,
  badge,
  badgeText,
  files,
  onUpload,
  onRemove,
  accept = ".pdf,.jpg,.jpeg,.png",
  multiple = false,
  error = "",
}) => {
  const t = useT();
  const generatedId = useId();
  const inputId = `${generatedId}-file`;
  const errorId = `${inputId}-error`;
  const [localError, setLocalError] = useState("");

  const fileList = Array.isArray(files) ? files : files ? [files] : [];
  const hasFiles = fileList.length > 0;
  const shownError = error || localError;

  const handleFileChange = (e) => {
    const newFiles = Array.from(e.target.files || []);
    setLocalError("");

    const oversizedFiles = newFiles.filter((file) => file.size > MAX_FILE_SIZE);
    if (oversizedFiles.length > 0) {
      setLocalError(t("auth.file.tooLarge"));
      return;
    }

    if (multiple) {
      const currentCount = fileList.length;
      if (currentCount + newFiles.length > MAX_FILES) {
        setLocalError(
          t("auth.file.maxFiles", "Maximum {count} files allowed.", {
            count: MAX_FILES,
          }),
        );
        return;
      }
      const combinedFiles = [...fileList, ...newFiles].slice(0, MAX_FILES);
      onUpload(combinedFiles);
    } else {
      if (newFiles[0]) {
        onUpload(newFiles[0]);
      }
    }
  };

  const handleRemoveFile = (index) => {
    setLocalError("");
    if (multiple) {
      const newFiles = fileList.filter((_, i) => i !== index);
      onUpload(newFiles);
    } else if (onRemove) {
      onRemove();
    }
  };

  const formatFileSize = (bytes) => {
    const kb = Math.round(bytes / 1024);
    return `${kb} KB`;
  };

  const getFileExtension = (filename) => {
    return filename.split(".").pop().toUpperCase();
  };

  const uploadLabelClass =
    "flex min-h-11 flex-shrink-0 items-center gap-1.5 px-3.5 py-2 rounded-lg border border-ink-300 bg-white text-xs font-semibold text-ink-800 cursor-pointer transition-colors hover:border-brand-600 hover:bg-brand-50 focus-within:ring-2 focus-within:ring-ink-900 focus-within:ring-offset-2";

  return (
    <div className="mb-3 rounded-xl border border-paper-line bg-white p-4 transition-colors hover:border-ink-300">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-paper-muted text-ink-900">
            <Paperclip size={16} aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-ink-900">
              {title}
              {badge && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-xs font-semibold text-amber-800">
                  {badgeText}
                </span>
              )}
            </div>
            <div className="mt-0.5 text-xs text-ink-500">{subtitle}</div>
          </div>
        </div>

        {multiple ? (
          <label htmlFor={inputId} className={uploadLabelClass}>
            <Upload size={13} aria-hidden="true" />
            {t("auth.file.upload")}
            <input
              id={inputId}
              type="file"
              name={fieldName || name}
              accept={accept}
              className="sr-only"
              multiple={multiple}
              onChange={handleFileChange}
              disabled={fileList.length >= MAX_FILES}
              aria-invalid={shownError ? "true" : "false"}
              aria-describedby={shownError ? errorId : undefined}
            />
          </label>
        ) : (
          !hasFiles && (
            <label htmlFor={inputId} className={uploadLabelClass}>
              <Upload size={13} aria-hidden="true" />
              {t("auth.file.upload")}
              <input
                id={inputId}
                type="file"
                name={fieldName || name}
                accept={accept}
                className="sr-only"
                onChange={handleFileChange}
                aria-invalid={shownError ? "true" : "false"}
                aria-describedby={shownError ? errorId : undefined}
              />
            </label>
          )
        )}
      </div>

      {shownError && (
        <p id={errorId} role="alert" className="text-xs text-red-600 mb-2">
          {shownError}
        </p>
      )}

      {hasFiles && (
        <div className="mt-3 space-y-2 border-t border-paper-line pt-3">
          {fileList.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="flex items-center gap-2 rounded-lg border border-paper-line bg-white p-2"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-paper-line bg-paper-muted text-xs font-semibold text-ink-900">
                {getFileExtension(file.name || "")}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-ink-900">
                  {file.name}
                </div>
                <div className="text-xs text-ink-400">
                  {formatFileSize(file.size || 0)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveFile(index)}
                aria-label={t("auth.file.removeNamed", "Remove {name}", {
                  name: file.name || t("auth.file.unnamed"),
                })}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-500 hover:bg-red-50 hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ))}

          {multiple && fileList.length < MAX_FILES && (
            <label
              htmlFor={inputId}
              className="block cursor-pointer rounded-lg border border-dashed border-ink-300 p-3 text-center transition-colors hover:border-brand-600 hover:bg-paper-subtle focus-within:ring-2 focus-within:ring-ink-900 focus-within:ring-offset-2"
            >
              <span className="text-sm font-medium text-[rgb(var(--ink-900))]">
                + {t("auth.file.addMore")}
              </span>
            </label>
          )}

          {!multiple && (
            <button
              type="button"
              onClick={() => handleRemoveFile(0)}
              className="min-h-11 px-2 text-xs text-red-700 underline underline-offset-2 hover:text-red-800"
            >
              {t("auth.file.removeFile")}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default FileUpload;
