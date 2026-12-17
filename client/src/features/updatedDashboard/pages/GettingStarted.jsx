import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useProfile } from "../../../contexts/ProfileContext";
import { useT } from "../../../i18n";
import { reportProblemLink } from "../../support/reportProblemLink";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  EmptyState,
  Loading,
  C,
  TYPE_SCALE,
} from "../ui";
import useProviderOnboarding from "../useProviderOnboarding";
import ProviderSetupGuide from "../components/ProviderSetupGuide";

const HOW_STEPS = [
  {
    titleKey: "provider.onboarding.how.step1Title",
    textKey: "provider.onboarding.how.step1Text",
  },
  {
    titleKey: "provider.onboarding.how.step2Title",
    textKey: "provider.onboarding.how.step2Text",
  },
  {
    titleKey: "provider.onboarding.how.step3Title",
    textKey: "provider.onboarding.how.step3Text",
  },
];

const helpLinkClass =
  "inline-flex min-h-11 items-center gap-1.5 rounded px-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";

export default function GettingStarted() {
  const t = useT();
  const profileContext = useProfile();
  const { profile } = profileContext || {};
  const onboarding = useProviderOnboarding();
  const state = onboarding.state;
  const isRep =
    profile?.role === "service_provider_rep" || state?.role === "rep";

  const header = (
    <PageHeader
      title={t("provider.onboarding.title")}
      subtitle={t("provider.onboarding.subtitle")}
    />
  );

  if (isRep) {
    return (
      <div className="ga-page-enter">
        {header}
        <Card>
          <EmptyState
            title={t("provider.onboarding.rep.title")}
            text={t("provider.onboarding.rep.body")}
            action={
              <Button to="/dashboard">{t("provider.onboarding.rep.cta")}</Button>
            }
          />
        </Card>
      </div>
    );
  }

  if (onboarding.error || (!onboarding.loading && !state)) {
    return (
      <div className="ga-page-enter">
        {header}
        <Card
          role="alert"
          style={{
            padding: "18px 16px",
            display: "grid",
            gap: "10px",
            justifyItems: "start",
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: `${TYPE_SCALE.sectionTitle}px`,
              fontWeight: 600,
              color: C.text,
              lineHeight: 1.4,
            }}
          >
            {t("provider.onboarding.errorTitle")}
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: `${TYPE_SCALE.body}px`,
              color: C.muted,
              lineHeight: 1.5,
            }}
          >
            {t("provider.onboarding.errorBody")}
          </p>
          <Button variant="secondary" icon={RefreshCw} onClick={onboarding.reload}>
            {t("common.retry")}
          </Button>
        </Card>
      </div>
    );
  }

  if (onboarding.loading && !state) {
    return (
      <div className="ga-page-enter">
        {header}
        <Card role="status" aria-live="polite">
          <div
            aria-hidden="true"
            style={{
              display: "grid",
              gap: "10px",
              padding: "16px 16px 0",
            }}
          >
            <div
              style={{
                height: "12px",
                width: "36%",
                borderRadius: "999px",
                background: C.soft,
              }}
            />
            <div
              style={{
                height: "8px",
                width: "100%",
                borderRadius: "999px",
                background: C.soft,
              }}
            />
            <div
              style={{
                height: "56px",
                width: "100%",
                borderRadius: "10px",
                background: C.soft,
              }}
            />
          </div>
          <Loading label={t("provider.onboarding.loading")} />
        </Card>
      </div>
    );
  }

  const optionalTasks = state?.optionalTasks || [];

  return (
    <div className="ga-page-enter">
      {header}
      <div style={{ display: "grid", gap: "14px" }}>
        <ProviderSetupGuide
          state={state}
          onResendEmail={onboarding.resendEmail}
          emailCooldown={onboarding.emailCooldown}
          resendingEmail={onboarding.resendingEmail}
          emailMessage={onboarding.emailMessage}
          emailError={onboarding.emailError}
          onRetry={onboarding.reload}
        />

        <Card>
          <CardHeader title={t("provider.onboarding.how.title")} />
          <div
            style={{
              padding: "14px 16px",
              display: "grid",
              gap: "12px",
            }}
          >
            <ol
              style={{
                listStyle: "none",
                margin: 0,
                padding: 0,
                display: "grid",
                gap: "10px",
              }}
            >
              {HOW_STEPS.map((step, index) => (
                <li
                  key={step.titleKey}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "auto minmax(0, 1fr)",
                    gap: "10px",
                    padding: "12px",
                    borderRadius: "10px",
                    background: "rgb(var(--paper-subtle))",
                    border: `1px solid ${C.border}`,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: "26px",
                      height: "26px",
                      borderRadius: "999px",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: "rgb(var(--ink-900) / 0.06)",
                      color: C.muted,
                      fontSize: `${TYPE_SCALE.badge}px`,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {index + 1}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: `${TYPE_SCALE.sectionTitle}px`,
                        fontWeight: 600,
                        color: C.text,
                        lineHeight: 1.4,
                      }}
                    >
                      {t(step.titleKey)}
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
                      {t(step.textKey)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <div>
              <Button
                to="/dashboard/verification"
                variant="secondary"
                icon={ShieldCheck}
              >
                {t("provider.onboarding.identity.cta")}
              </Button>
            </div>
          </div>
        </Card>

        {optionalTasks.length > 0 && (
          <Card>
            <CardHeader
              title={t("provider.onboarding.optionalTitle")}
              subtitle={t("provider.onboarding.optionalHint")}
            />
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {optionalTasks.map((task, index) => (
                <li
                  key={task.key}
                  data-optional-task={task.key}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: "10px",
                    flexWrap: "wrap",
                    padding: "14px 16px",
                    borderTop:
                      index === 0 ? "none" : `1px solid ${C.border}`,
                  }}
                >
                  <div style={{ flex: "1 1 200px", minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                      }}
                    >
                      <h3
                        style={{
                          margin: 0,
                          fontSize: `${TYPE_SCALE.sectionTitle}px`,
                          fontWeight: 600,
                          color: C.text,
                          lineHeight: 1.4,
                        }}
                      >
                        {t(task.titleKey)}
                      </h3>
                      <Badge tone={task.done ? "green" : "gray"}>
                        {task.done && (
                          <CheckCircle2 size={12} aria-hidden="true" />
                        )}
                        {task.done
                          ? t("provider.onboarding.status.done")
                          : t("provider.onboarding.optional.recommended")}
                      </Badge>
                    </div>
                    <p
                      style={{
                        margin: "3px 0 0",
                        fontSize: `${TYPE_SCALE.body}px`,
                        color: C.muted,
                        lineHeight: 1.5,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {t(task.whyKey)}
                    </p>
                  </div>
                  {!task.done && task.cta?.to && (
                    <Button to={task.cta.to} variant="secondary">
                      {t(task.cta.labelKey)}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            columnGap: "16px",
            alignItems: "center",
          }}
        >
          <Link
            to="/dashboard/guide#getting-started"
            className={helpLinkClass}
            style={{
              fontSize: `${TYPE_SCALE.body}px`,
              fontWeight: 600,
              color: C.blue,
              textDecoration: "underline",
            }}
          >
            {t("provider.nav.guide")}
            <ArrowRight
              size={14}
              aria-hidden="true"
              className="rtl:rotate-180"
            />
          </Link>
          <Link
            to={reportProblemLink({ from: "/dashboard/getting-started" })}
            className={helpLinkClass}
            style={{
              fontSize: `${TYPE_SCALE.body}px`,
              fontWeight: 600,
              color: C.blue,
              textDecoration: "underline",
            }}
          >
            {t("provider.nav.reportProblem")}
            <ArrowRight
              size={14}
              aria-hidden="true"
              className="rtl:rotate-180"
            />
          </Link>
        </div>
      </div>
    </div>
  );
}
