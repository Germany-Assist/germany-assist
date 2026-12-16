/* eslint-disable react-refresh/only-export-components */
import React from "react";
import {
  AlertCircle,
  Award,
  Briefcase,
  CheckCircle2,
  Circle,
  Clock,
  LockKeyhole,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCircle,
} from "lucide-react";
import { useT } from "../../../i18n";
import { Badge, Button, Card, C, TYPE_SCALE } from "../ui";

const STATUS_META = {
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

const TASK_ICONS = {
  email: Mail,
  profile: UserCircle,
  identity: ShieldCheck,
  category: Award,
  service: Briefcase,
};

export function formatEmailCooldown(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(safe / 60);
  return `${minutes}:${String(safe % 60).padStart(2, "0")}`;
}

function taskParams(state) {
  return { email: state?.email || "" };
}

export function taskDetailText(t, task, state) {
  if (!task || task.status === "done" || !task.detailKey) return "";
  if (task.detailKey === task.whyKey) return "";
  return t(task.detailKey, taskParams(state));
}

export function taskWhyText(t, task, state) {
  return t(task.whyKey, taskParams(state));
}

export default function ProviderSetupGuide({
  state,
  onResendEmail,
  emailCooldown = 0,
  resendingEmail = false,
  emailMessage = "",
  emailError = "",
  compact = false,
  onRetry,
}) {
  const t = useT();
  if (!state) return null;
  const tasks = state.tasks || [];
  const nextTask = state.nextTask;
  const progressPercent = state.total
    ? Math.round((state.completed / state.total) * 100)
    : 0;

  const renderCta = (task, { variant = "secondary" } = {}) => {
    if (!task || task.done || !task.cta) return null;
    const { cta } = task;
    if (cta.action === "resendEmail") {
      const cooling = emailCooldown > 0;
      const disabled = cooling || resendingEmail;
      return (
        <div style={{ display: "grid", gap: "6px", justifyItems: "start" }}>
          <Button
            variant={variant}
            icon={Mail}
            onClick={onResendEmail}
            disabled={disabled}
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
              {t("provider.onboarding.email.sent", taskParams(state))}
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
    if (cta.action === "reloadServices") {
      return (
        <Button variant={variant} icon={RefreshCw} onClick={onRetry}>
          {t(cta.labelKey)}
        </Button>
      );
    }
    if (cta.to) {
      return (
        <Button variant={variant} to={cta.to}>
          {t(cta.labelKey)}
        </Button>
      );
    }
    return null;
  };

  const statusBadge = (task) => {
    const meta = STATUS_META[task.status] || STATUS_META.todo;
    const Icon = meta.icon;
    return (
      <Badge tone={meta.tone}>
        <Icon size={12} aria-hidden="true" />
        {t(meta.labelKey)}
      </Badge>
    );
  };

  const taskRow = (task, index) => {
    const TaskIcon = TASK_ICONS[task.key] || Circle;
    const done = task.done;
    const why = taskWhyText(t, task, state);
    const detail = taskDetailText(t, task, state);
    const isNext = nextTask?.key === task.key && !state.isComplete;
    return (
      <li
        key={task.key}
        data-task={task.key}
        style={{
          display: "grid",
          gridTemplateColumns: "auto minmax(0, 1fr)",
          gap: "10px",
          padding: "14px 16px",
          borderTop: index === 0 ? "none" : `1px solid ${C.border}`,
          background: isNext ? "rgb(var(--c-emerald-600) / 0.045)" : "transparent",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: "28px",
            height: "28px",
            borderRadius: "999px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: done
              ? "rgb(var(--c-emerald-600) / 0.12)"
              : "rgb(var(--ink-900) / 0.06)",
            color: done ? C.green : C.muted,
            fontSize: "12px",
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {done ? (
            <CheckCircle2 size={16} aria-hidden="true" />
          ) : task.status === "locked" ? (
            <LockKeyhole size={14} aria-hidden="true" />
          ) : (
            index + 1
          )}
        </div>
        <div style={{ minWidth: 0, display: "grid", gap: "8px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: "8px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ minWidth: 0, flex: "1 1 180px" }}>
              <h3
                style={{
                  margin: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: `${TYPE_SCALE.sectionTitle}px`,
                  fontWeight: 600,
                  color: done ? C.muted : C.text,
                  lineHeight: 1.4,
                }}
              >
                <TaskIcon size={14} aria-hidden="true" />
                <span>{t(task.titleKey)}</span>
              </h3>
              <p
                style={{
                  margin: "3px 0 0",
                  fontSize: `${TYPE_SCALE.body}px`,
                  color: C.muted,
                  lineHeight: 1.5,
                  overflowWrap: "anywhere",
                }}
              >
                {why}
              </p>
              {detail && (
                <p
                  style={{
                    margin: "3px 0 0",
                    fontSize: `${TYPE_SCALE.body}px`,
                    color: task.status === "action_needed" ? C.warn : C.text,
                    lineHeight: 1.5,
                    overflowWrap: "anywhere",
                  }}
                >
                  {detail}
                </p>
              )}
              {task.note && (
                <p
                  style={{
                    margin: "3px 0 0",
                    fontSize: `${TYPE_SCALE.meta}px`,
                    color: C.warn,
                    lineHeight: 1.5,
                    overflowWrap: "anywhere",
                  }}
                >
                  {t("provider.onboarding.reviewerNote", { note: task.note })}
                </p>
              )}
            </div>
            <span style={{ display: "inline-flex", flexShrink: 0 }}>
              {statusBadge(task)}
            </span>
          </div>
          {renderCta(task, { variant: "secondary" })}
        </div>
      </li>
    );
  };

  if (compact) {
    return (
      <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {tasks.map((task, index) => taskRow(task, index))}
      </ol>
    );
  }

  const ProgressIcon = CheckCircle2;

  return (
    <div style={{ display: "grid", gap: "14px" }}>
      <Card>
        <div
          style={{
            padding: "16px",
            borderBottom: `1px solid ${C.border}`,
            display: "grid",
            gap: "12px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                fontSize: `${TYPE_SCALE.badge}px`,
                fontWeight: 700,
                color: C.green,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
              }}
            >
              {t("provider.onboarding.eyebrow")}
            </span>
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
              height: "6px",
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

          {state.isComplete ? (
            <div
              role="status"
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "10px",
                padding: "13px 14px",
                borderRadius: "10px",
                background: "rgb(var(--c-emerald-600) / 0.08)",
                border: "1px solid rgb(var(--c-emerald-600) / 0.18)",
              }}
            >
              <ProgressIcon
                size={18}
                style={{ color: C.green, flexShrink: 0, marginTop: "1px" }}
                aria-hidden="true"
              />
              <div style={{ minWidth: 0 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: `${TYPE_SCALE.sectionTitle}px`,
                    fontWeight: 600,
                    color: C.text,
                  }}
                >
                  {t("provider.onboarding.completeTitle")}
                </p>
                <p
                  style={{
                    margin: "3px 0 0",
                    fontSize: `${TYPE_SCALE.body}px`,
                    color: C.muted,
                    lineHeight: 1.5,
                  }}
                >
                  {t("provider.onboarding.completeBody")}
                </p>
                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    flexWrap: "wrap",
                    marginTop: "10px",
                  }}
                >
                  <Button to="/dashboard">{t("provider.onboarding.rep.cta")}</Button>
                  <Button to="/dashboard/services" variant="secondary">
                    {t("provider.myServices.title")}
                  </Button>
                </div>
              </div>
            </div>
          ) : nextTask ? (
            <div
              style={{
                display: "grid",
                gap: "6px",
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
              <p
                style={{
                  margin: 0,
                  fontSize: `${TYPE_SCALE.sectionTitle}px`,
                  fontWeight: 600,
                  color: C.text,
                }}
              >
                {t(nextTask.titleKey)}
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: `${TYPE_SCALE.body}px`,
                  color: C.muted,
                  lineHeight: 1.5,
                  overflowWrap: "anywhere",
                }}
              >
                {nextTask.status === "action_needed" && taskDetailText(t, nextTask, state)
                  ? taskDetailText(t, nextTask, state)
                  : taskWhyText(t, nextTask, state)}
              </p>
              {nextTask.note && (
                <p
                  style={{
                    margin: 0,
                    fontSize: `${TYPE_SCALE.meta}px`,
                    color: C.warn,
                    lineHeight: 1.5,
                  }}
                >
                  {t("provider.onboarding.reviewerNote", {
                    note: nextTask.note,
                  })}
                </p>
              )}
              <div style={{ marginTop: "4px" }}>
                {renderCta(nextTask, { variant: "primary" })}
              </div>
            </div>
          ) : null}

          {state.allWaiting && !state.isComplete && (
            <p
              role="status"
              style={{
                margin: 0,
                fontSize: `${TYPE_SCALE.body}px`,
                color: C.muted,
                lineHeight: 1.5,
              }}
            >
              {t("provider.onboarding.allWaiting")}
            </p>
          )}
        </div>
        <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {tasks.map((task, index) => taskRow(task, index))}
        </ol>
      </Card>
    </div>
  );
}

export { STATUS_META, TASK_ICONS };
