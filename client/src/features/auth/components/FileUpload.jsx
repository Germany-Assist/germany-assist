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
    "flex min-h-11 flex-shrink-0 items-center gap-1.5 px-3.5 py-2 rounded-lg border-2 border-[rgb(var(--ink-900))] text-[rgb(var(--ink-900))] text-xs font-semibold cursor-pointer hover:bg-[rgb(var(--paper-muted))] transition-all bg-white focus-within:ring-2 focus-within:ring-[rgb(var(--ink-900))] focus-within:ring-offset-2";

  return (
    <div className="border-2 border-[rgb(var(--paper-line))] rounded-xl p-4 mb-3 hover:border-[rgb(var(--ink-200))] transition-all">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-[rgb(var(--paper-muted))] text-[rgb(var(--ink-900))] flex items-center justify-center flex-shrink-0">
            <Paperclip size={16} aria-hidden="true" />
          </span>
          <div>
            <div className="text-sm font-semibold text-[rgb(var(--ink-900))] flex items-center gap-1.5 flex-wrap">
              {title}
              {badge && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[rgb(var(--c-amber-100))] text-[rgb(var(--c-amber-800))] border border-[rgb(var(--c-amber-300))]">
                  {badgeText}
                </span>
              )}
            </div>
            <div className="text-xs text-[rgb(var(--ink-500))] mt-0.5">{subtitle}</div>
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
        <div className="space-y-2 mt-3 pt-3 border-t border-[rgb(var(--paper-line))]">
          {fileList.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="flex items-center gap-2 p-2 border border-[rgb(var(--paper-line))] rounded-lg bg-white"
            >
              <div className="w-8 h-8 rounded-lg bg-[rgb(var(--paper-muted))] border border-paper-line flex items-center justify-center text-[10px] font-bold text-[rgb(var(--ink-900))]">
                {getFileExtension(file.name || "")}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-[rgb(var(--ink-900))] truncate">
                  {file.name}
                </div>
                <div className="text-xs text-[rgb(var(--ink-400))]">
                  {formatFileSize(file.size || 0)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveFile(index)}
                aria-label={t("auth.file.removeNamed", "Remove {name}", {
                  name: file.name || t("auth.file.unnamed"),
                })}
                className="w-11 h-11 flex items-center justify-center rounded-lg text-[rgb(var(--ink-400))] hover:text-red-500 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ))}

          {multiple && fileList.length < MAX_FILES && (
            <label
              htmlFor={inputId}
              className="border-2 border-dashed border-[rgb(var(--paper-line))] rounded-lg p-3 text-center cursor-pointer hover:border-[rgb(var(--ink-900))] hover:bg-[rgb(var(--paper-muted))] transition-all block focus-within:ring-2 focus-within:ring-[rgb(var(--ink-900))] focus-within:ring-offset-2"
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
              className="text-xs text-red-500 hover:text-red-700 underline underline-offset-2 min-h-11 px-2"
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
