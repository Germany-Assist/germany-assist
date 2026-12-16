import React from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  LockKeyhole,
  Mail,
} from "lucide-react";
import { useT } from "../../../i18n";
import { Badge, Button, Card, C, TYPE_SCALE } from "../ui";
import {
  formatEmailCooldown,
  taskDetailText,
  taskWhyText,
} from "./ProviderSetupGuide";

const CARD_STATUS = {
  done: {
    icon: CheckCircle2,
    tone: "green",
    labelKey: "provider.onboarding.status.done",
  },
  todo: {
    icon: Circle,
    tone: "gray",
    labelKey: "provider.onboarding.status.todo",
  },
  waiting: {
    icon: Clock,
    tone: "blue",
    labelKey: "provider.onboarding.status.waiting",
  },
  action_needed: {
    icon: AlertCircle,
    tone: "warn",
    labelKey: "provider.onboarding.status.actionNeeded",
  },
  locked: {
    icon: LockKeyhole,
    tone: "gray",
    labelKey: "provider.onboarding.status.locked",
  },
};

export default function ProviderSetupCard({
  state,
  onDismiss,
  onResendEmail,
  emailCooldown = 0,
  resendingEmail = false,
  emailMessage = "",
  emailError = "",
}) {
  const t = useT();
  if (!state || !state.applicable || state.isComplete) return null;
  const nextTask = state.nextTask;
  if (!nextTask) return null;
  const tasks = state.tasks || [];
  const remaining = tasks.filter((task) => !task.done);
  const nextMeta = CARD_STATUS[nextTask.status] || CARD_STATUS.todo;
  const NextIcon = nextMeta.icon;
  const progressPercent = state.total
    ? Math.round((state.completed / state.total) * 100)
    : 0;
  const reason =
    nextTask.status === "action_needed" && taskDetailText(t, nextTask, state)
      ? taskDetailText(t, nextTask, state)
      : nextTask.status === "waiting" || nextTask.status === "locked"
        ? taskDetailText(t, nextTask, state) || taskWhyText(t, nextTask, state)
        : taskWhyText(t, nextTask, state);

  const renderNextAction = () => {
    const cta = nextTask.cta;
    if (!cta) return null;
    if (cta.action === "resendEmail") {
      const cooling = emailCooldown > 0;
      return (
        <div style={{ display: "grid", gap: "6px", justifyItems: "start" }}>
          <Button
            icon={Mail}
            onClick={onResendEmail}
            disabled={cooling || resendingEmail}
          >
            {resendingEmail
              ? t("provider.onboarding.email.sending")
              : cooling
                ? t("provider.onboarding.email.cooldown", {
                    time: formatEmailCooldown(emailCooldown),
                  })
                : t(cta.labelKey)}
          </Button>
          {emailMessage === "sent" && (
            <p
              role="status"
              style={{
                margin: 0,
                fontSize: `${TYPE_SCALE.meta}px`,
                color: C.green,
                lineHeight: 1.5,
              }}
            >
              {t("provider.onboarding.email.sent", {
                email: state.email || "",
              })}
            </p>
          )}
          {emailError && (
            <p
              role="alert"
              style={{
                margin: 0,
                fontSize: `${TYPE_SCALE.meta}px`,
                color: C.red,
                lineHeight: 1.5,
              }}
            >
              {t("provider.onboarding.email.error")}
            </p>
          )}
        </div>
      );
    }
    if (cta.action === "reloadServices") return null;
    if (cta.to) {
      return <Button to={cta.to}>{t(cta.labelKey)}</Button>;
    }
    return null;
  };

  return (
    <section
      aria-labelledby="provider-setup-card-title"
      style={{ marginBottom: "16px" }}
    >
      <Card style={{ padding: "16px" }}>
      <div style={{ display: "grid", gap: "12px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: `${TYPE_SCALE.meta}px`,
                fontWeight: 700,
                color: C.green,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
              }}
            >
              {t("provider.onboarding.eyebrow")}
            </div>
            <h2
              id="provider-setup-card-title"
              style={{
                margin: "3px 0 0",
                fontSize: "16px",
                fontWeight: 700,
                color: C.text,
                lineHeight: 1.35,
              }}
            >
              {t("provider.onboarding.cardTitle")}
            </h2>
          </div>
          <Button
            variant="ghost"
            onClick={onDismiss}
            aria-label={t("provider.onboarding.dismissAria")}
            style={{ fontSize: `${TYPE_SCALE.meta}px` }}
          >
            {t("provider.onboarding.dismiss")}
          </Button>
        </div>

        <div style={{ display: "grid", gap: "6px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
            }}
          >
            <span
              style={{
                fontSize: `${TYPE_SCALE.meta}px`,
                fontWeight: 600,
                color: C.muted,
              }}
            >
              {t("provider.onboarding.progress", {
                done: state.completed,
                total: state.total,
              })}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={state.total}
            aria-valuenow={state.completed}
            aria-label={t("provider.onboarding.progressAria")}
            style={{
              height: "5px",
              width: "100%",
              borderRadius: "999px",
              background: "rgb(var(--ink-900) / 0.08)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${progressPercent}%`,
                height: "100%",
                borderRadius: "999px",
                background: C.blue,
                transition: "width 0.2s ease",
              }}
            />
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gap: "8px",
            padding: "13px 14px",
            borderRadius: "10px",
            background: "rgb(var(--paper-subtle))",
            border: `1px solid ${C.border}`,
          }}
        >
          <span
            style={{
              fontSize: `${TYPE_SCALE.meta}px`,
              fontWeight: 700,
              color: C.green,
            }}
          >
            {t("provider.onboarding.nextStep")}
          </span>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "7px",
              flexWrap: "wrap",
            }}
          >
            <NextIcon
              size={15}
              aria-hidden="true"
              style={{
                color:
                  nextTask.status === "action_needed" ? C.warn : C.text,
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontSize: `${TYPE_SCALE.sectionTitle}px`,
                fontWeight: 600,
                color: C.text,
              }}
            >
              {t(nextTask.titleKey)}
            </span>
            <Badge tone={nextMeta.tone}>
              {t(nextMeta.labelKey)}
            </Badge>
          </div>
          <p
            style={{
              margin: 0,
              fontSize: `${TYPE_SCALE.body}px`,
              color: C.muted,
              lineHeight: 1.5,
              overflowWrap: "anywhere",
            }}
          >
            {reason}
          </p>
          {nextTask.note && (
            <p
              style={{
                margin: 0,
                fontSize: `${TYPE_SCALE.meta}px`,
                color: C.warn,
                lineHeight: 1.5,
                overflowWrap: "anywhere",
              }}
            >
              {t("provider.onboarding.reviewerNote", { note: nextTask.note })}
            </p>
          )}
          {state.allWaiting && (
            <p
              role="status"
              style={{
                margin: 0,
                fontSize: `${TYPE_SCALE.meta}px`,
                color: C.muted,
                lineHeight: 1.5,
              }}
            >
              {t("provider.onboarding.allWaiting")}
            </p>
          )}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
              marginTop: "2px",
            }}
          >
            {renderNextAction()}
            <Button
              to="/dashboard/getting-started"
              variant="secondary"
              icon={ArrowRight}
            >
              {t("provider.onboarding.viewGuide")}
            </Button>
          </div>
        </div>

        {remaining.length > 0 && (
          <ul
            style={{
              listStyle: "none",
              margin: 0,
              padding: 0,
              display: "grid",
              gap: "6px",
            }}
          >
            {remaining.map((task) => {
              const meta = CARD_STATUS[task.status] || CARD_STATUS.todo;
              const Icon = meta.icon;
              return (
                <li
                  key={task.key}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                    flexWrap: "wrap",
                    fontSize: `${TYPE_SCALE.meta}px`,
                    color: C.muted,
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      minWidth: 0,
                    }}
                  >
                    <Icon
                      size={12}
                      aria-hidden="true"
                      style={{ flexShrink: 0 }}
                    />
                    <span>{t(task.titleKey)}</span>
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      fontWeight: 600,
                    }}
                  >
                    {t(meta.labelKey)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      </Card>
    </section>
  );
}
