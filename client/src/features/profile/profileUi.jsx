/* eslint-disable react-refresh/only-export-components */
import React from "react";
import { Camera, Loader2 } from "lucide-react";
import { useT } from "../../i18n/index.jsx";
import { Card, cx } from "../Dashboard/clientUi";

export function initialsOf(name = "") {
  const value = String(name || "").trim();
  if (!value) return "?";
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function ProfileSection({
  title,
  description,
  actions,
  children,
  className = "",
  bodyClassName = "",
}) {
  return (
    <Card as="section" className={cx("overflow-hidden", className)}>
      {(title || description || actions) && (
        <div className="flex flex-col gap-3 border-b border-paper-line px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink-950">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1 max-w-2xl text-[13px] leading-5 text-ink-500">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          )}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </Card>
  );
}

export function ProfileIdentityCard({
  avatar,
  name,
  nameTag = "h2",
  meta,
  badges,
  actions,
  children,
  footer,
  className = "",
}) {
  return (
    <Card as="section" className={cx("overflow-hidden", className)}>
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:gap-5 sm:p-6">
        {avatar}
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              {nameTag === "p" ? (
                <p className="break-words text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink-950 sm:text-2xl">
                  {name}
                </p>
              ) : (
                <h2 className="break-words text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink-950 sm:text-2xl">
                  {name}
                </h2>
              )}
              {meta && <div className="mt-1.5 min-w-0">{meta}</div>}
              {badges && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {badges}
                </div>
              )}
            </div>
            {actions && (
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {actions}
              </div>
            )}
          </div>
          {children}
        </div>
      </div>
      {footer}
    </Card>
  );
}

export function ProfileFieldList({ children, className = "" }) {
  return (
    <dl
      className={cx(
        "grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2 sm:p-6",
        className,
      )}
    >
      {children}
    </dl>
  );
}

export function ProfileField({
  label,
  value,
  icon: Icon,
  mono = false,
  fallback = "—",
  children,
  className = "",
}) {
  return (
    <div className={cx("min-w-0", className)}>
      <dt className="text-[12px] font-medium text-ink-500">{label}</dt>
      <dd
        className={cx(
          "mt-1 flex min-w-0 items-start gap-2 text-[14px] text-ink-900",
          mono && "break-all font-mono text-[12.5px]",
        )}
      >
        {Icon && (
          <Icon
            size={15}
            className="mt-0.5 shrink-0 text-ink-400"
            aria-hidden="true"
          />
        )}
        <span className="min-w-0 break-words">
          {children ?? (value || fallback)}
        </span>
      </dd>
    </div>
  );
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export function ProfilePhotoButton({
  id,
  onFile,
  onError,
  uploading = false,
  label,
  uploadingLabel,
  hint,
  error = "",
  typeError,
  sizeError,
  accept = "image/jpeg,image/png,image/webp",
  className = "",
}) {
  const t = useT();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || uploading) return;
    onError?.("");
    if (!file.type?.startsWith("image/")) {
      onError?.(typeError || t("client.profile.imageTypeError"));
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      onError?.(sizeError || t("client.profile.imageSizeError"));
      return;
    }
    onFile?.(file);
  };

  return (
    <div className={cx("min-w-0", className)}>
      <input
        id={id}
        type="file"
        accept={accept}
        disabled={uploading}
        className="peer sr-only"
        onChange={handleChange}
        aria-describedby={error ? errorId : hintId}
      />
      <label
        htmlFor={id}
        className={cx(
          "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-ink-300 bg-white px-4 py-2.5 text-[13px] font-medium text-ink-900 transition hover:border-brand-600 hover:bg-brand-50 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink-900",
          uploading && "pointer-events-none opacity-60",
        )}
      >
        {uploading ? (
          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
        ) : (
          <Camera size={16} aria-hidden="true" />
        )}
        {uploading
          ? uploadingLabel || t("client.profile.uploading")
          : label || t("client.profile.changePhoto")}
      </label>
      {hint && (
        <p id={hintId} className="mt-1.5 text-xs leading-5 text-ink-500">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 text-xs font-medium leading-5 text-rose-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}
