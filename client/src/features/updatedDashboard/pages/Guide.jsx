import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  Rocket,
  UserCircle,
  Briefcase,
  ShoppingBag,
  Wallet,
  ShieldCheck,
  MessageSquare,
  Settings,
  Mail,
  ArrowRight,
} from "lucide-react";
import { PageHeader, Card, CardHeader, Badge, Button, C } from "../ui";
import { useT } from "../../../i18n";

const QUICK_START = [
  {
    titleKey: "provider.guide.quickProfileTitle",
    textKey: "provider.guide.quickProfileText",
    to: "/updated-dashboard/profile",
    key: "profile",
  },
  {
    titleKey: "provider.guide.quickVerificationTitle",
    textKey: "provider.guide.quickVerificationText",
    to: "/updated-dashboard/verification",
    key: "verification",
  },
  {
    titleKey: "provider.guide.quickServicesTitle",
    textKey: "provider.guide.quickServicesText",
    to: "/updated-dashboard/services/new",
    key: "services",
  },
  {
    titleKey: "provider.guide.quickPayoutTitle",
    textKey: "provider.guide.quickPayoutText",
    to: "/updated-dashboard/settings",
    key: "payout",
  },
];

const CHAPTERS = [
  {
    id: "getting-started",
    icon: Rocket,
    titleKey: "provider.guide.gettingStarted.title",
    subtitleKey: "provider.guide.gettingStarted.subtitle",
    steps: [
      [
        "provider.guide.gettingStarted.s1Title",
        "provider.guide.gettingStarted.s1Text",
      ],
      [
        "provider.guide.gettingStarted.s2Title",
        "provider.guide.gettingStarted.s2Text",
      ],
      [
        "provider.guide.gettingStarted.s3Title",
        "provider.guide.gettingStarted.s3Text",
      ],
      [
        "provider.guide.gettingStarted.s4Title",
        "provider.guide.gettingStarted.s4Text",
      ],
    ],
    link: {
      labelKey: "provider.guide.gettingStarted.link",
      to: "/updated-dashboard",
    },
  },
  {
    id: "profile",
    icon: UserCircle,
    titleKey: "provider.guide.profile.title",
    subtitleKey: "provider.guide.profile.subtitle",
    steps: [
      ["provider.guide.profile.s1Title", "provider.guide.profile.s1Text"],
      ["provider.guide.profile.s2Title", "provider.guide.profile.s2Text"],
      ["provider.guide.profile.s3Title", "provider.guide.profile.s3Text"],
    ],
    link: {
      labelKey: "provider.guide.profile.link",
      to: "/updated-dashboard/profile",
    },
  },
  {
    id: "services",
    icon: Briefcase,
    titleKey: "provider.guide.services.title",
    subtitleKey: "provider.guide.services.subtitle",
    steps: [
      ["provider.guide.services.s1Title", "provider.guide.services.s1Text"],
      ["provider.guide.services.s2Title", "provider.guide.services.s2Text"],
      ["provider.guide.services.s3Title", "provider.guide.services.s3Text"],
      ["provider.guide.services.s4Title", "provider.guide.services.s4Text"],
    ],
    link: {
      labelKey: "provider.guide.services.link",
      to: "/updated-dashboard/services",
    },
  },
  {
    id: "orders",
    icon: ShoppingBag,
    titleKey: "provider.guide.orders.title",
    subtitleKey: "provider.guide.orders.subtitle",
    steps: [
      ["provider.guide.orders.s1Title", "provider.guide.orders.s1Text"],
      ["provider.guide.orders.s2Title", "provider.guide.orders.s2Text"],
      ["provider.guide.orders.s3Title", "provider.guide.orders.s3Text"],
      ["provider.guide.orders.s4Title", "provider.guide.orders.s4Text"],
    ],
    link: {
      labelKey: "provider.guide.orders.link",
      to: "/updated-dashboard/orders",
    },
  },
  {
    id: "finance",
    icon: Wallet,
    titleKey: "provider.guide.finance.title",
    subtitleKey: "provider.guide.finance.subtitle",
    steps: [
      ["provider.guide.finance.s1Title", "provider.guide.finance.s1Text"],
      ["provider.guide.finance.s2Title", "provider.guide.finance.s2Text"],
      ["provider.guide.finance.s3Title", "provider.guide.finance.s3Text"],
    ],
    link: {
      labelKey: "provider.guide.finance.link",
      to: "/updated-dashboard/finance",
    },
  },
  {
    id: "verification",
    icon: ShieldCheck,
    titleKey: "provider.guide.verification.title",
    subtitleKey: "provider.guide.verification.subtitle",
    steps: [
      [
        "provider.guide.verification.s1Title",
        "provider.guide.verification.s1Text",
      ],
      [
        "provider.guide.verification.s2Title",
        "provider.guide.verification.s2Text",
      ],
      [
        "provider.guide.verification.s3Title",
        "provider.guide.verification.s3Text",
      ],
    ],
    link: {
      labelKey: "provider.guide.verification.link",
      to: "/updated-dashboard/verification",
    },
  },
  {
    id: "messages",
    icon: MessageSquare,
    titleKey: "provider.guide.messages.title",
    subtitleKey: "provider.guide.messages.subtitle",
    steps: [
      ["provider.guide.messages.s1Title", "provider.guide.messages.s1Text"],
      ["provider.guide.messages.s2Title", "provider.guide.messages.s2Text"],
      ["provider.guide.messages.s3Title", "provider.guide.messages.s3Text"],
    ],
    link: {
      labelKey: "provider.guide.messages.link",
      to: "/updated-dashboard/messages",
    },
  },
  {
    id: "settings",
    icon: Settings,
    titleKey: "provider.guide.settings.title",
    subtitleKey: "provider.guide.settings.subtitle",
    steps: [
      ["provider.guide.settings.s1Title", "provider.guide.settings.s1Text"],
      ["provider.guide.settings.s2Title", "provider.guide.settings.s2Text"],
      ["provider.guide.settings.s3Title", "provider.guide.settings.s3Text"],
    ],
    link: {
      labelKey: "provider.guide.settings.link",
      to: "/updated-dashboard/settings",
    },
  },
];

export default function Guide() {
  const t = useT();
  const [open, setOpen] = useState("getting-started");

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      <PageHeader
        title={t("provider.guide.title")}
        subtitle={t("provider.guide.subtitle")}
      />

      <Card
        style={{
          marginBottom: "14px",
          background:
            "linear-gradient(120deg, rgba(10, 10, 10,0.06), rgba(160, 160, 160,0.08))",
        }}
      >
        <div style={{ padding: "18px 20px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "4px",
            }}
          >
            <BookOpen size={18} color={C.blue} />
            <span style={{ fontSize: "16px", fontWeight: 700 }}>
              {t("provider.guide.welcome")}
            </span>
          </div>
          <div
            style={{
              fontSize: "12.5px",
              color: C.muted,
              maxWidth: "700px",
              lineHeight: 1.6,
            }}
          >
            {t("provider.guide.intro")}
          </div>
          <div
            style={{
              display: "flex",
              gap: "18px",
              marginTop: "14px",
              flexWrap: "wrap",
            }}
          >
            {[
              ["8", t("provider.guide.chapters")],
              ["34", t("provider.guide.steps")],
              [t("provider.guide.readTimeValue"), t("provider.guide.readTime")],
            ].map(([value, label]) => (
              <div key={label}>
                <div style={{ fontSize: "18px", fontWeight: 700 }}>{value}</div>
                <div
                  style={{
                    fontSize: "10.5px",
                    color: C.muted,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  {label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card style={{ marginBottom: "14px" }}>
        <CardHeader
          title={t("provider.guide.quickTitle")}
          subtitle={t("provider.guide.quickHint")}
        />
        <div
          className="ga-grid-4"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: "8px",
            padding: "12px 16px 16px",
          }}
        >
          {QUICK_START.map((step, index) => (
            <Link
              key={step.key}
              to={step.to}
              style={{
                textDecoration: "none",
                color: C.text,
                border: `1px solid ${C.border}`,
                borderRadius: "10px",
                padding: "12px",
                background: "#fff",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "10px",
                  fontWeight: 700,
                  color: C.muted,
                  letterSpacing: "0.06em",
                }}
              >
                {t("provider.guide.stepLabel", { number: index + 1 })}
                <Circle size={8} color={C.blue} fill={C.blue} />
              </div>
              <div
                style={{
                  fontSize: "12.5px",
                  fontWeight: 600,
                  marginTop: "5px",
                }}
              >
                {t(step.titleKey)}
              </div>
              <div
                style={{
                  fontSize: "11px",
                  color: C.muted,
                  marginTop: "3px",
                  lineHeight: 1.45,
                }}
              >
                {t(step.textKey)}
              </div>
            </Link>
          ))}
        </div>
      </Card>

      <div style={{ display: "grid", gap: "8px" }}>
        {CHAPTERS.map((chapter) => {
          const Icon = chapter.icon;
          const isOpen = open === chapter.id;
          return (
            <Card key={chapter.id} style={{ overflow: "hidden" }}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : chapter.id)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "13px 16px",
                  border: "none",
                  background: isOpen ? "rgba(10, 10, 10,0.03)" : "#fff",
                  cursor: "pointer",
                  textAlign: "left",
                  fontFamily: "Inter, sans-serif",
                }}
              >
                <div
                  style={{
                    width: "30px",
                    height: "30px",
                    borderRadius: "8px",
                    background: C.soft,
                    color: C.blue,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon size={15} />
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{ fontSize: "13px", fontWeight: 600, color: C.text }}
                  >
                    {t(chapter.titleKey)}
                  </div>
                  <div style={{ fontSize: "11px", color: C.muted }}>
                    {t(chapter.subtitleKey)}
                  </div>
                </div>
                <Badge tone="gray">
                  {t("provider.guide.stepCount", {
                    count: chapter.steps.length,
                  })}
                </Badge>
                {isOpen ? (
                  <ChevronDown size={15} color={C.muted} />
                ) : (
                  <ChevronRight size={15} color={C.muted} />
                )}
              </button>
              {isOpen && (
                <div style={{ padding: "0 16px 14px 56px" }}>
                  {chapter.steps.map(([titleKey, textKey], index) => (
                    <div
                      key={titleKey}
                      style={{
                        display: "flex",
                        gap: "9px",
                        padding: "8px 0",
                        borderTop:
                          index === 0 ? `1px solid ${C.border}` : "none",
                      }}
                    >
                      <div
                        style={{
                          width: "18px",
                          height: "18px",
                          borderRadius: "50%",
                          background: C.soft,
                          color: C.blue,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "10px",
                          fontWeight: 700,
                          flexShrink: 0,
                          marginTop: "1px",
                        }}
                      >
                        {index + 1}
                      </div>
                      <div>
                        <div style={{ fontSize: "12.5px", fontWeight: 600 }}>
                          {t(titleKey)}
                        </div>
                        <div
                          style={{
                            fontSize: "11.5px",
                            color: C.muted,
                            lineHeight: 1.55,
                            marginTop: "1px",
                          }}
                        >
                          {t(textKey)}
                        </div>
                      </div>
                    </div>
                  ))}
                  {chapter.link && (
                    <Link
                      to={chapter.link.to}
                      style={{ textDecoration: "none" }}
                    >
                      <Button variant="secondary" style={{ marginTop: "6px" }}>
                        {t(chapter.link.labelKey)} <ArrowRight size={13} />
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <Card style={{ marginTop: "14px" }}>
        <CardHeader
          title={t("provider.guide.helpTitle")}
          subtitle={t("provider.guide.helpHint")}
        />
        <div
          style={{
            padding: "14px 16px",
            display: "flex",
            gap: "10px",
            alignItems: "center",
            flexWrap: "wrap",
            fontSize: "12.5px",
            color: C.muted,
          }}
        >
          <Mail size={15} color={C.blue} />
          <span style={{ flex: 1, minWidth: "220px" }}>
            {t("provider.guide.helpText")}
          </span>
          <Link to="/updated-dashboard/settings">
            <Button variant="secondary">
              {t("provider.guide.openSettings")}
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
