import React, { useEffect, useState } from "react";
import { useT } from "../../i18n";
import { Field, Input, Textarea } from "../updatedDashboard/ui";
import TimezoneSelect from "./TimezoneSelect";
import {
  defaultEndTime,
  todayDateString,
} from "./eventUtils";

function ThumbnailPreview({ url }) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [url]);
  if (!url || failed) return null;
  return (
    <div style={{ marginBottom: "2px" }}>
      <img
        src={url}
        alt={t("provider.events.thumbnailPreview", "Event thumbnail preview")}
        onError={() => setFailed(true)}
        style={{
          width: "100%",
          maxHeight: "140px",
          objectFit: "cover",
          borderRadius: "9px",
          border: "1px solid rgb(var(--ink-900) / 0.10)",
        }}
      />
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

      <Field
        label={label(
          "provider.events.thumbnailLabel",
          "Thumbnail URL",
          "admin.events.fields.thumbnail",
          "Thumbnail URL",
        )}
        hint={
          isAdmin
            ? t("admin.events.fields.thumbnailHint")
            : t("provider.events.thumbnailHint", "Shown in the event catalogue and in social previews.")
        }
        error={errors.thumbnail}
      >
        <Input
          value={form.thumbnail}
          placeholder="https://…"
          onChange={(event) => onChange("thumbnail", event.target.value)}
        />
      </Field>
      <ThumbnailPreview url={String(form.thumbnail || "").trim()} />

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
            max={1000}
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
