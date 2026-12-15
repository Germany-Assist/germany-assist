import React, { useEffect, useState } from "react";
import {
  CalendarCheck,
  CalendarPlus,
  Mail,
  User,
  Briefcase,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useProfile } from "../../contexts/ProfileContext";
import { registerForEvent } from "../../api/providerPortalApi";
import { useT } from "../../i18n";
import {
  Modal,
  Button,
  Input,
  Field,
  Badge,
  ErrorBox,
  errorText,
  C,
} from "../updatedDashboard/ui";
import {
  eventCalendarUrl,
  eventDateLabel,
  eventTimeLabel,
} from "./eventUtils";

function withHighlightedEmail(text, email) {
  const parts = String(text).split("{email}");
  return parts.map((part, index) => (
    <React.Fragment key={index}>
      {index > 0 && <strong style={{ color: C.text }}>{email}</strong>}
      {part}
    </React.Fragment>
  ));
}

export default function EventRegistrationModal({
  event,
  open,
  onClose,
  onRegistered,
}) {
  const t = useT();
  const { isAuthenticated } = useAuth();
  const { profile } = useProfile();
  const [form, setForm] = useState({ name: "", profession: "", email: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!open) return;
    setForm({ name: "", profession: "", email: "" });
    setError("");
    setResult(null);
    setSaving(false);
  }, [open, event?.id]);

  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    if (!event || saving) return;
    if (!isAuthenticated) {
      if (form.name.trim().length < 2) {
        setError(t("public.events.nameRequired", "Please enter your full name."));
        return;
      }
      if (form.profession.trim().length < 2) {
        setError(t("public.events.professionRequired", "Please enter your profession."));
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        setError(t("public.events.emailInvalid", "Please enter a valid email address."));
        return;
      }
    }
    setSaving(true);
    setError("");
    try {
      const data = await registerForEvent(
        event.id,
        isAuthenticated
          ? {}
          : {
              name: form.name.trim(),
              profession: form.profession.trim(),
              email: form.email.trim(),
            },
      );
      setResult(data);
      onRegistered?.(data);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setSaving(false);
    }
  };

  const signedInName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    profile?.email ||
    t("public.events.yourAccount", "your account");
  const signedInEmail = profile?.email;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        result
          ? t("public.events.registeredTitle", "You're registered 🎉")
          : t("public.events.registerTitle", "Register for this event")
      }
      subtitle={event?.title}
      width={480}
    >
      {result ? (
        <div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              gap: "8px",
              padding: "8px 0 4px",
            }}
          >
            <div
              style={{
                width: "46px",
                height: "46px",
                borderRadius: "50%",
                background: "rgba(5,150,105,0.12)",
                color: C.green,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CheckCircle2 size={24} />
            </div>
            <div style={{ fontSize: "15px", fontWeight: 700 }}>
              {result.alreadyRegistered
                ? t("public.events.alreadyRegistered", "You were already registered")
                : t("public.events.confirmed", "Registration confirmed")}
            </div>
            <div
              style={{
                fontSize: "12.5px",
                color: C.muted,
                lineHeight: 1.6,
                maxWidth: "360px",
              }}
            >
              {result.alreadyRegistered ? (
                result.emailQueued === true ? (
                  withHighlightedEmail(
                    t(
                      "public.events.alreadyRegisteredResent",
                      "You were already registered for {email}. We sent another confirmation email with the session join link.",
                    ),
                    result.email,
                  )
                ) : result.emailAttempted && result.emailQueued === false ? (
                  withHighlightedEmail(
                    t(
                      "public.events.alreadyRegisteredResendFailed",
                      "You were already registered for {email}, but we could not resend the confirmation email. Use the join link from your original email or contact support.",
                    ),
                    result.email,
                  )
                ) : (
                  withHighlightedEmail(
                    t(
                      "public.events.alreadyRegisteredNoEmail",
                      "You were already registered for {email}. No new email was sent — use the join link from your original confirmation email.",
                    ),
                    result.email,
                  )
                )
              ) : result.emailQueued === false ? (
                t(
                  "public.events.savedNoEmail",
                  "Your registration is saved for {email}, but we could not send the confirmation email. Contact support if you need the join link.",
                  { email: result.email },
                )
              ) : (
                withHighlightedEmail(
                  t(
                    "public.events.sentLink",
                    "We sent the session join link to {email}. Check your inbox (and spam folder) before the session.",
                  ),
                  result.email,
                )
              )}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                background: C.light,
                border: `1px solid ${C.border}`,
                borderRadius: "8px",
                padding: "8px 11px",
                marginTop: "4px",
                fontSize: "12px",
                color: C.muted,
              }}
            >
              <Mail size={13} color={C.blue} />
              {eventDateLabel(event)} · {eventTimeLabel(event)}
            </div>
            {event?.id && (
              <a
                href={eventCalendarUrl(event.id)}
                download
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  marginTop: "8px",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: C.blue,
                  minHeight: "36px",
                }}
              >
                <CalendarPlus size={14} aria-hidden="true" />
                {t("public.events.addToCalendar", "Add to calendar")}
              </a>
            )}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: "18px",
            }}
          >
            <Button onClick={onClose}>{t("public.events.done", "Done")}</Button>
          </div>
        </div>
      ) : (
        <div>
          <ErrorBox>{error}</ErrorBox>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "7px",
              marginBottom: "12px",
              flexWrap: "wrap",
            }}
          >
            <Badge tone="sky">{t("public.events.free", "Free")}</Badge>
            <Badge tone="blue">
              <CalendarCheck size={10} />{" "}
              {eventDateLabel(event)} · {eventTimeLabel(event)}
            </Badge>
            {event?.isRecorded && (
              <Badge tone="green">
                {t("public.events.recordingIncluded", "Recording included")}
              </Badge>
            )}
          </div>

          {event?.registrationOpen === false ? (
            <div
              style={{
                background: "rgba(217,119,6,0.08)",
                border: "1px solid rgba(217,119,6,0.20)",
                borderRadius: "8px",
                padding: "11px 13px",
                fontSize: "12.5px",
                color: C.warn,
              }}
            >
              {t(
                "public.events.closedNotice",
                "Registration is closed for this event. The deadline has passed or all seats are taken.",
              )}
            </div>
          ) : isAuthenticated ? (
            <div style={{ display: "grid", gap: "10px" }}>
              <div
                style={{
                  background: C.light,
                  border: `1px solid ${C.border}`,
                  borderRadius: "9px",
                  padding: "11px 13px",
                  fontSize: "12.5px",
                }}
              >
                <div style={{ color: C.muted, fontSize: "11px", marginBottom: "2px" }}>
                  {t("public.events.registeringAs", "Registering as")}
                </div>
                <div style={{ fontWeight: 600 }}>{signedInName}</div>
                {signedInEmail && (
                  <div style={{ fontSize: "11.5px", color: C.muted }}>
                    {signedInEmail}
                  </div>
                )}
              </div>
              <div style={{ fontSize: "12px", color: C.muted, lineHeight: 1.6 }}>
                {t(
                  "public.events.signedInNote",
                  "We will email the session join link to your account email. The session is free and recording is included.",
                )}
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gap: "10px" }}>
              <Field label={t("public.events.fullName", "Full name")} required>
                <Input
                  value={form.name}
                  onChange={(event) => update("name", event.target.value)}
                  placeholder={t("public.events.fullNamePlaceholder", "Your full name")}
                  autoComplete="name"
                />
              </Field>
              <Field label={t("public.events.profession", "Profession")} required>
                <Input
                  value={form.profession}
                  onChange={(event) => update("profession", event.target.value)}
                  placeholder={t(
                    "public.events.professionPlaceholder",
                    "e.g. Student, Engineer, Teacher",
                  )}
                  autoComplete="organization-title"
                />
              </Field>
              <Field
                label={t("common.email")}
                required
                hint={t(
                  "public.events.emailHint",
                  "We will send the session join link to this address.",
                )}
              >
                <Input
                  type="email"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  placeholder={t("public.events.emailPlaceholder", "you@example.com")}
                  autoComplete="email"
                />
              </Field>
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "8px",
              marginTop: "16px",
            }}
          >
            <Button variant="secondary" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button
              icon={isAuthenticated ? User : Briefcase}
              loading={saving}
              disabled={event?.registrationOpen === false}
              onClick={submit}
            >
              {isAuthenticated
                ? t("public.events.confirmRegistration", "Confirm registration")
                : t("public.events.registerFree", "Register free")}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
