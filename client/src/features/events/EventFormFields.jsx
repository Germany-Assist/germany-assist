import React, { useEffect, useId, useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { useT } from "../../i18n";
import {
  Button,
  C,
  Field,
  Input,
  Textarea,
  errorText,
} from "../updatedDashboard/ui";
import { uploadEventThumbnail } from "../../api/providerPortalApi";
import TimezoneSelect from "./TimezoneSelect";
import {
  defaultEndTime,
  todayDateString,
} from "./eventUtils";

const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;
const ALLOWED_THUMBNAIL_TYPES = ["image/jpeg", "image/png", "image/webp"];

function ThumbnailPreview({ url }) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [url]);
  if (!url || failed) return null;
  return (
    <img
      src={url}
      alt={t("provider.events.thumbnailPreview", "Event thumbnail preview")}
      onError={() => setFailed(true)}
      style={{
        width: "100%",
        maxHeight: "150px",
        objectFit: "cover",
        borderRadius: "9px",
        border: "1px solid rgb(var(--paper-line))",
        display: "block",
      }}
    />
  );
}

function EventImageUpload({ label, hint, error, value, onChange }) {
  const t = useT();
  const inputId = useId();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const url = String(value || "").trim();
  const displayError = error || uploadError;

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || uploading) return;
    setUploadError("");
    if (!ALLOWED_THUMBNAIL_TYPES.includes(file.type)) {
      setUploadError(
        t(
          "provider.events.thumbnailTypeError",
          "Choose a JPG, PNG or WebP image.",
        ),
      );
      return;
    }
    if (file.size > MAX_THUMBNAIL_BYTES) {
      setUploadError(
        t(
          "provider.events.thumbnailSizeError",
          "The image must be 5 MB or smaller.",
        ),
      );
      return;
    }
    setUploading(true);
    try {
      const uploaded = await uploadEventThumbnail(file);
      if (!uploaded?.url) {
        throw new Error(
          t(
            "provider.events.thumbnailUploadError",
            "Could not upload the image. Try again.",
          ),
        );
      }
      onChange("thumbnail", uploaded.url);
    } catch (err) {
      setUploadError(errorText(err, t));
    } finally {
      setUploading(false);
    }
  };

  const openPicker = () => inputRef.current?.click();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
      <label
        htmlFor={inputId}
        style={{
          fontSize: "13px",
          fontWeight: 600,
          color: C.text,
          display: "flex",
          gap: "3px",
        }}
      >
        {label}
      </label>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFile}
        disabled={uploading}
        tabIndex={-1}
        aria-invalid={displayError ? "true" : undefined}
        aria-describedby={displayError ? `${inputId}-error` : undefined}
        style={{
          position: "absolute",
          width: "1px",
          height: "1px",
          padding: 0,
          margin: "-1px",
          overflow: "hidden",
          clip: "rect(0, 0, 0, 0)",
          whiteSpace: "nowrap",
          border: 0,
        }}
      />
      <div
        style={{
          display: "grid",
          gap: "10px",
          padding: "12px",
          borderRadius: "10px",
          border: `1px dashed ${displayError ? C.red : "rgb(var(--paper-line))"}`,
          background: "rgb(var(--paper-subtle))",
        }}
      >
        <ThumbnailPreview url={url} />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
          }}
        >
          <Button
            variant="secondary"
            icon={url ? Upload : ImagePlus}
            loading={uploading}
            onClick={openPicker}
            disabled={uploading}
          >
            {uploading
              ? t("provider.events.thumbnailUploading", "Uploading…")
              : url
                ? t("provider.events.thumbnailChange", "Replace image")
                : t("provider.events.thumbnailUpload", "Upload image")}
          </Button>
          {url && !uploading && (
            <Button
              variant="ghost"
              icon={Trash2}
              onClick={() => {
                setUploadError("");
                onChange("thumbnail", "");
              }}
            >
              {t("provider.events.thumbnailRemove", "Remove image")}
            </Button>
          )}
        </div>
      </div>
      {hint && (
        <span style={{ fontSize: "12px", color: C.muted }}>{hint}</span>
      )}
      {displayError && (
        <span
          id={`${inputId}-error`}
          role="alert"
          style={{ fontSize: "12px", color: C.red, fontWeight: 500 }}
        >
          {displayError}
        </span>
      )}
    </div>
  );
}

export default function EventFormFields({
  form,
  onChange,
  variant = "provider",
  mode = "create",
  errors = {},
}) {
  const t = useT();
  const isAdmin = variant === "admin";

  const label = (providerKey, providerFallback, adminKey, adminFallback) =>
    isAdmin
      ? t(adminKey, adminFallback)
      : t(providerKey, providerFallback);

  const handleStartTime = (value) => {
    onChange("startTime", value);
    const currentEnd = form.endTime;
    if (!currentEnd || currentEnd <= value) {
      onChange("endTime", defaultEndTime(value));
    }
  };

  const minDate = mode === "create" ? todayDateString() : undefined;

  const titleHint = isAdmin
    ? t("admin.events.fields.titleHint", "{count}/80 characters", {
        count: String(form.title || "").length,
      })
    : t("provider.events.titleHint", "{count}/80 characters", {
        count: String(form.title || "").length,
      });
  const descriptionHint = isAdmin
    ? t("admin.events.fields.descriptionHint", {
        count: String(form.description || "").length,
      })
    : `${t(
        "provider.events.descriptionHint",
        "At least 100 characters so attendees know what to expect.",
      )} · ${String(form.description || "").length}/2000`;

  return (
    <div style={{ display: "grid", gap: "10px" }}>
      <Field
        label={label(
          "provider.events.titleLabel",
          "Title",
          "admin.events.fields.title",
          "Event title",
        )}
        required
        hint={titleHint}
        error={errors.title}
      >
        <Input
          value={form.title}
          maxLength={80}
          onChange={(event) => onChange("title", event.target.value)}
          placeholder={
            isAdmin
              ? t("admin.events.fields.titlePlaceholder")
              : undefined
          }
        />
      </Field>

      <Field
        label={label(
          "provider.events.descriptionLabel",
          "Description",
          "admin.events.fields.description",
          "Description",
        )}
        required
        hint={descriptionHint}
        error={errors.description}
      >
        <Textarea
          rows={4}
          value={form.description}
          maxLength={2000}
          required={isAdmin}
          onChange={(event) => onChange("description", event.target.value)}
          placeholder={
            isAdmin
              ? t("admin.events.fields.descriptionPlaceholder")
              : undefined
          }
          style={isAdmin ? { minHeight: "92px" } : undefined}
        />
      </Field>

      <EventImageUpload
        label={label(
          "provider.events.thumbnailLabel",
          "Event image",
          "admin.events.fields.thumbnail",
          "Event image",
        )}
        hint={
          isAdmin
            ? t("admin.events.fields.thumbnailHint")
            : t(
                "provider.events.thumbnailHint",
                "JPG, PNG or WebP · max 5 MB. Shown in the event catalogue and social previews.",
              )
        }
        error={errors.thumbnail}
        value={form.thumbnail}
        onChange={onChange}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "10px",
        }}
      >
        <Field
          label={label(
            "provider.events.dateLabel",
            "Event date",
            "admin.events.fields.date",
            "Date",
          )}
          required
          error={errors.eventDate}
        >
          <Input
            type="date"
            value={form.eventDate}
            min={minDate}
            onChange={(event) => onChange("eventDate", event.target.value)}
          />
        </Field>
        <Field
          label={label(
            "provider.events.startLabel",
            "Start time",
            "admin.events.fields.startTime",
            "Start time",
          )}
          required
          error={errors.startTime}
        >
          <Input
            type="time"
            value={form.startTime}
            onChange={(event) => handleStartTime(event.target.value)}
          />
        </Field>
        <Field
          label={label(
            "provider.events.endLabel",
            "End time",
            "admin.events.fields.endTime",
            "End time",
          )}
          required
          error={errors.endTime}
        >
          <Input
            type="time"
            value={form.endTime}
            onChange={(event) => onChange("endTime", event.target.value)}
          />
        </Field>
        <Field
          label={label(
            "provider.events.timezoneLabel",
            "Timezone",
            "admin.events.fields.timezone",
            "Timezone",
          )}
          error={errors.timezone}
        >
          <TimezoneSelect
            value={form.timezone}
            onChange={(value) => onChange("timezone", value)}
          />
        </Field>
        <Field
          label={label(
            "provider.events.deadlineLabel",
            "Registration deadline",
            "admin.events.fields.deadline",
            "Registration deadline",
          )}
          required
          error={errors.registrationDeadline}
        >
          <Input
            type="date"
            value={form.registrationDeadline}
            max={form.eventDate || undefined}
            min={minDate}
            onChange={(event) =>
              onChange("registrationDeadline", event.target.value)
            }
          />
        </Field>
        <Field
          label={label(
            "provider.events.capacityLabel",
            "Capacity",
            "admin.events.fields.capacity",
            "Max participants",
          )}
          required
          error={errors.capacity}
        >
          <Input
            type="number"
            min={1}
            max={500}
            value={form.capacity}
            onChange={(event) => onChange("capacity", event.target.value)}
          />
        </Field>
        {isAdmin && (
          <Field
            label={t("admin.events.fields.pricing")}
            hint={t("admin.events.fields.pricingHint")}
          >
            <Input value={t("admin.events.fields.freeValue")} disabled />
          </Field>
        )}
      </div>

      <Field
        label={label(
          "provider.events.linkLabel",
          "Join link",
          "admin.events.fields.link",
          "Event link",
        )}
        required
        hint={
          isAdmin
            ? t("admin.events.fields.linkHint")
            : t(
                "provider.events.linkHint",
                "The link is only sent to registered attendees.",
              )
        }
        error={errors.eventLink}
      >
        <Input
          value={form.eventLink}
          placeholder="https://meet.example.com/…"
          onChange={(event) => onChange("eventLink", event.target.value)}
        />
      </Field>

      <Field
        label={label(
          "provider.events.recordingUrlLabel",
          "Recording URL",
          "admin.events.fields.recordingUrl",
          "Recording URL",
        )}
        hint={
          isAdmin
            ? t("admin.events.fields.recordingUrlHint")
            : mode === "edit"
              ? t(
                  "provider.events.recordingUrlHint",
                  "Publish the recording link here after the session. Attendees only see it once it is set.",
                )
              : t(
                  "provider.events.recordingOptionalHint",
                  "Optional · add the recording link after the session.",
                )
        }
        error={errors.recordingUrl}
      >
        <Input
          value={form.recordingUrl}
          placeholder="https://…"
          onChange={(event) => onChange("recordingUrl", event.target.value)}
        />
      </Field>

      <Field
        label={label(
          "provider.events.notesLabel",
          "Notes for attendees",
          "admin.events.fields.notes",
          "Notes for attendees",
        )}
        hint={
          isAdmin
            ? t("admin.events.fields.notesHint", undefined, {
                count: String(form.notes || "").length,
              })
            : `${String(form.notes || "").length}/500`
        }
        error={errors.notes}
      >
        <Input
          value={form.notes}
          maxLength={500}
          onChange={(event) => onChange("notes", event.target.value)}
          placeholder={
            isAdmin
              ? t("admin.events.fields.notesPlaceholder")
              : undefined
          }
        />
      </Field>
    </div>
  );
}
