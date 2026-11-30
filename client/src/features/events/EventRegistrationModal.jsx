import React, { useEffect, useState } from "react";
import { CalendarCheck, Mail, User, Briefcase, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useProfile } from "../../contexts/ProfileContext";
import { registerForEvent } from "../../api/providerPortalApi";
import {
  Modal,
  Button,
  Input,
  Field,
  Badge,
  ErrorBox,
  errorText,
  formatDate,
  C,
} from "../updatedDashboard/ui";

export default function EventRegistrationModal({
  event,
  open,
  onClose,
  onRegistered,
}) {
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
    if (!event) return;
    if (!isAuthenticated) {
      if (form.name.trim().length < 2) {
        setError("Please enter your full name.");
        return;
      }
      if (form.profession.trim().length < 2) {
        setError("Please enter your profession.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        setError("Please enter a valid email address.");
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
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const signedInName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    profile?.email ||
    "your account";
  const signedInEmail = profile?.email;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={result ? "You're registered 🎉" : "Register for this event"}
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
                ? "You were already registered"
                : "Registration confirmed"}
            </div>
            <div
              style={{
                fontSize: "12.5px",
                color: C.muted,
                lineHeight: 1.6,
                maxWidth: "360px",
              }}
            >
              We sent the Google Meet link to{" "}
              <strong style={{ color: C.text }}>{result.email}</strong>. Check
              your inbox (and spam folder) before the session.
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
                fontSize: "11.5px",
                color: C.muted,
              }}
            >
              <Mail size={13} color={C.blue} />
              {formatDate(event?.eventDate)} · {event?.startTime} ·{" "}
              {event?.timezone}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: "18px",
            }}
          >
            <Button onClick={onClose}>Done</Button>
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
            <Badge tone="sky">FREE</Badge>
            <Badge tone="blue">
              <CalendarCheck size={10} />{" "}
              {formatDate(event?.eventDate)} · {event?.startTime}
            </Badge>
            {event?.isRecorded && <Badge tone="green">Always recorded</Badge>}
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
              Registration is closed for this event. The deadline has passed or
              all seats are taken.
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
                  Registering as
                </div>
                <div style={{ fontWeight: 600 }}>{signedInName}</div>
                {signedInEmail && (
                  <div style={{ fontSize: "11.5px", color: C.muted }}>
                    {signedInEmail}
                  </div>
                )}
              </div>
              <div style={{ fontSize: "12px", color: C.muted, lineHeight: 1.6 }}>
                We will email the Google Meet link to your account email. The
                session is free and always recorded.
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gap: "10px" }}>
              <Field label="Full name" required>
                <Input
                  value={form.name}
                  onChange={(event) => update("name", event.target.value)}
                  placeholder="Your full name"
                  autoComplete="name"
                />
              </Field>
              <Field label="Profession" required>
                <Input
                  value={form.profession}
                  onChange={(event) => update("profession", event.target.value)}
                  placeholder="e.g. Student, Engineer, Teacher"
                  autoComplete="organization-title"
                />
              </Field>
              <Field
                label="Email address"
                required
                hint="We will send the Google Meet link to this address."
              >
                <Input
                  type="email"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  placeholder="you@example.com"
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
              Cancel
            </Button>
            <Button
              icon={isAuthenticated ? User : Briefcase}
              loading={saving}
              disabled={event?.registrationOpen === false}
              onClick={submit}
            >
              {isAuthenticated ? "Confirm registration" : "Register free"}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
