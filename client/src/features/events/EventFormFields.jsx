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
import { defaultEndTime, todayDateString } from "./eventUtils";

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
        <span style={{ fontSize: "12px", color: C.muted, lineHeight: 1.45 }}>
          {hint}
        </span>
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

function FormSection({ title, first = false, children }) {
  return (
    <section
      style={{
        display: "grid",
        gap: "10px",
        paddingTop: first ? 0 : "14px",
        borderTop: first ? "none" : `1px solid ${C.border}`,
      }}
    >
      <h3
        style={{
          margin: 0,
          fontSize: "12px",
          fontWeight: 700,
          color: C.text,
          lineHeight: 1.4,
        }}
      >
        {title}
      </h3>
      {children}
    </section>
  );
}

const IMAGE_HINT_FALLBACK =
  "Optional · JPG, PNG or WebP, max 5 MB, 4:3 recommended. Shown in the event catalogue and social previews.";

export default function EventFormFields({
  form,
  onChange,
  variant = "provider",
  mode = "create",
  errors = {},
}) {
  const t = useT();
  const isAdmin = variant === "admin";

  const fieldText = (providerKey, adminKey, fallback) =>
    isAdmin ? t(adminKey, fallback) : t(providerKey, fallback);

  const handleStartTime = (value) => {
    onChange("startTime", value);
    const currentEnd = form.endTime;
    if (!currentEnd || currentEnd <= value) {
      onChange("endTime", defaultEndTime(value));
    }
  };

  const minDate = mode === "create" ? todayDateString() : undefined;

  const titleHint = fieldText(
    "provider.events.titleHint",
    "admin.events.fields.titleHint",
    "{count}/80 characters",
  ).replace(/\{count\}/g, String(form.title || "").length);
  const descriptionHint = fieldText(
    "provider.events.descriptionHint",
    "admin.events.fields.descriptionHint",
    "{count}/2000 · minimum 100 characters",
  ).replace(/\{count\}/g, String(form.description || "").length);
  const notesHint = fieldText(
    "provider.events.notesHint",
    "admin.events.fields.notesHint",
    "{count}/500 characters",
  ).replace(/\{count\}/g, String(form.notes || "").length);

  const scheduleColumns = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "10px",
  };

  return (
    <div style={{ display: "grid", gap: "14px" }}>
      <FormSection
        first
        title={fieldText(
          "provider.events.form.sectionBasics",
          "admin.events.form.sectionBasics",
          "Basics",
        )}
      >
        <Field
          label={fieldText(
            "provider.events.titleLabel",
            "admin.events.fields.title",
            "Title",
          )}
          required
          hint={titleHint}
          error={errors.title}
        >
          <Input
            value={form.title}
            maxLength={80}
            onChange={(event) => onChange("title", event.target.value)}
            placeholder={fieldText(
              "provider.events.titlePlaceholder",
              "admin.events.fields.titlePlaceholder",
              "e.g. How to apply for a German student visa",
            )}
          />
        </Field>

        <Field
          label={fieldText(
            "provider.events.descriptionLabel",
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
            onChange={(event) => onChange("description", event.target.value)}
            placeholder={fieldText(
              "provider.events.descriptionPlaceholder",
              "admin.events.fields.descriptionPlaceholder",
              "Agenda, target audience and outcome",
            )}
          />
        </Field>

        <EventImageUpload
          label={fieldText(
            "provider.events.thumbnailLabel",
            "admin.events.fields.thumbnail",
            "Event image",
          )}
          hint={fieldText(
            "provider.events.thumbnailHint",
            "admin.events.fields.thumbnailHint",
            IMAGE_HINT_FALLBACK,
          )}
          error={errors.thumbnail}
          value={form.thumbnail}
          onChange={onChange}
        />
      </FormSection>

      <FormSection
        title={fieldText(
          "provider.events.form.sectionSchedule",
          "admin.events.form.sectionSchedule",
          "Schedule",
        )}
      >
        <div style={scheduleColumns}>
          <Field
            label={fieldText(
              "provider.events.dateLabel",
              "admin.events.fields.date",
              "Event date",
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
            label={fieldText(
              "provider.events.startLabel",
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
            label={fieldText(
              "provider.events.endLabel",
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
            label={fieldText(
              "provider.events.timezoneLabel",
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
            label={fieldText(
              "provider.events.deadlineLabel",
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
            label={fieldText(
              "provider.events.capacityLabel",
              "admin.events.fields.capacity",
              "Capacity",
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
        </div>
      </FormSection>

      <FormSection
        title={fieldText(
          "provider.events.form.sectionJoin",
          "admin.events.form.sectionJoin",
          "Join link & notes",
        )}
      >
        <Field
          label={fieldText(
            "provider.events.linkLabel",
            "admin.events.fields.link",
            "Join link",
          )}
          required
          hint={fieldText(
            "provider.events.linkHint",
            "admin.events.fields.linkHint",
            "Zoom, Teams or another session link. The link is only sent to registered attendees.",
          )}
          error={errors.eventLink}
        >
          <Input
            value={form.eventLink}
            placeholder="https://meet.example.com/…"
            onChange={(event) => onChange("eventLink", event.target.value)}
          />
        </Field>

        <Field
          label={fieldText(
            "provider.events.notesLabel",
            "admin.events.fields.notes",
            "Notes for attendees",
          )}
          hint={notesHint}
          error={errors.notes}
        >
          <Input
            value={form.notes}
            maxLength={500}
            onChange={(event) => onChange("notes", event.target.value)}
            placeholder={fieldText(
              "provider.events.notesPlaceholder",
              "admin.events.fields.notesPlaceholder",
              "Anything attendees should prepare",
            )}
          />
        </Field>
      </FormSection>

      {mode === "edit" && (
        <FormSection
          title={fieldText(
            "provider.events.form.sectionRecording",
            "admin.events.form.sectionRecording",
            "Recording",
          )}
        >
          <Field
            label={fieldText(
              "provider.events.recordingUrlLabel",
              "admin.events.fields.recordingUrl",
              "Recording URL",
            )}
            hint={fieldText(
              "provider.events.recordingUrlHint",
              "admin.events.fields.recordingUrlHint",
              "Publish the recording link here after the session. Attendees only see it once it is set.",
            )}
            error={errors.recordingUrl}
          >
            <Input
              value={form.recordingUrl}
              placeholder="https://…"
              onChange={(event) => onChange("recordingUrl", event.target.value)}
            />
          </Field>
        </FormSection>
      )}
    </div>
  );
}
