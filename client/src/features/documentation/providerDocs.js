import {
  AlertCircle,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  Flag,
  Layers,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  Settings,
  ShieldCheck,
  ShoppingBag,
  UserCircle,
  Users,
  Video,
  Wallet,
} from "lucide-react";

// Keep this file in sync with the provider portal UI. See AGENTS.md →
// "Documentation is part of the feature".
const step = (key, leadKey, textKey) => ({ key, leadKey, textKey });

export const providerDocsConfig = {
  eyebrowKey: "provider.docs.eyebrow",
  titleKey: "provider.docs.title",
  summaryKey: "provider.docs.summary",
  scopeKey: "provider.docs.scope",
  help: {
    titleKey: "provider.docs.help.title",
    textKey: "provider.docs.help.text",
    labelKey: "provider.docs.help.label",
    to: "/dashboard/report",
  },
  groups: [
    {
      id: "start",
      titleKey: "provider.docs.group.start",
      sections: [
        {
          id: "getting-started",
          icon: ListChecks,
          titleKey: "provider.docs.gettingStarted.title",
          summaryKey: "provider.docs.gettingStarted.summary",
          steps: [
            step(
              "getting-started-1",
              "provider.docs.gettingStarted.s1Title",
              "provider.docs.gettingStarted.s1Text",
            ),
            step(
              "getting-started-2",
              "provider.docs.gettingStarted.s2Title",
              "provider.docs.gettingStarted.s2Text",
            ),
            step(
              "getting-started-3",
              "provider.docs.gettingStarted.s3Title",
              "provider.docs.gettingStarted.s3Text",
            ),
            step(
              "getting-started-4",
              "provider.docs.gettingStarted.s4Title",
              "provider.docs.gettingStarted.s4Text",
            ),
            step(
              "getting-started-5",
              "provider.docs.gettingStarted.s5Title",
              "provider.docs.gettingStarted.s5Text",
            ),
          ],
          link: { to: "/dashboard/getting-started" },
          noteKey: "provider.docs.gettingStarted.note",
        },
        {
          id: "dashboard",
          icon: LayoutDashboard,
          titleKey: "provider.docs.dashboard.title",
          summaryKey: "provider.docs.dashboard.summary",
          steps: [
            step(
              "dashboard-1",
              "provider.docs.dashboard.s1Title",
              "provider.docs.dashboard.s1Text",
            ),
            step(
              "dashboard-2",
              "provider.docs.dashboard.s2Title",
              "provider.docs.dashboard.s2Text",
            ),
            step(
              "dashboard-3",
              "provider.docs.dashboard.s3Title",
              "provider.docs.dashboard.s3Text",
            ),
            step(
              "dashboard-4",
              "provider.docs.dashboard.s4Title",
              "provider.docs.dashboard.s4Text",
            ),
          ],
          link: { to: "/dashboard" },
          noteKey: "provider.docs.dashboard.note",
        },
        {
          id: "notifications",
          icon: Bell,
          titleKey: "provider.docs.notifications.title",
          summaryKey: "provider.docs.notifications.summary",
          steps: [
            step(
              "notifications-1",
              "provider.docs.notifications.s1Title",
              "provider.docs.notifications.s1Text",
            ),
            step(
              "notifications-2",
              "provider.docs.notifications.s2Title",
              "provider.docs.notifications.s2Text",
            ),
            step(
              "notifications-3",
              "provider.docs.notifications.s3Title",
              "provider.docs.notifications.s3Text",
            ),
            step(
              "notifications-4",
              "provider.docs.notifications.s4Title",
              "provider.docs.notifications.s4Text",
            ),
          ],
          link: { to: "/dashboard/notifications" },
          noteKey: "provider.docs.notifications.note",
        },
        {
          id: "verification",
          icon: ShieldCheck,
          titleKey: "provider.docs.verification.title",
          summaryKey: "provider.docs.verification.summary",
          steps: [
            step(
              "verification-1",
              "provider.docs.verification.s1Title",
              "provider.docs.verification.s1Text",
            ),
            step(
              "verification-2",
              "provider.docs.verification.s2Title",
              "provider.docs.verification.s2Text",
            ),
            step(
              "verification-3",
              "provider.docs.verification.s3Title",
              "provider.docs.verification.s3Text",
            ),
            step(
              "verification-4",
              "provider.docs.verification.s4Title",
              "provider.docs.verification.s4Text",
            ),
          ],
          link: { to: "/dashboard/verification" },
          noteKey: "provider.docs.verification.note",
        },
        {
          id: "services",
          icon: Briefcase,
          titleKey: "provider.docs.services.title",
          summaryKey: "provider.docs.services.summary",
          steps: [
            step(
              "services-1",
              "provider.docs.services.s1Title",
              "provider.docs.services.s1Text",
            ),
            step(
              "services-2",
              "provider.docs.services.s2Title",
              "provider.docs.services.s2Text",
            ),
            step(
              "services-3",
              "provider.docs.services.s3Title",
              "provider.docs.services.s3Text",
            ),
            step(
              "services-4",
              "provider.docs.services.s4Title",
              "provider.docs.services.s4Text",
            ),
            step(
              "services-5",
              "provider.docs.services.s5Title",
              "provider.docs.services.s5Text",
            ),
          ],
          link: { to: "/dashboard/services" },
          noteKey: "provider.docs.services.note",
        },
        {
          id: "service-console",
          icon: Briefcase,
          titleKey: "provider.docs.serviceConsole.title",
          summaryKey: "provider.docs.serviceConsole.summary",
          steps: [
            step(
              "service-console-1",
              "provider.docs.serviceConsole.s1Title",
              "provider.docs.serviceConsole.s1Text",
            ),
            step(
              "service-console-2",
              "provider.docs.serviceConsole.s2Title",
              "provider.docs.serviceConsole.s2Text",
            ),
            step(
              "service-console-3",
              "provider.docs.serviceConsole.s3Title",
              "provider.docs.serviceConsole.s3Text",
            ),
            step(
              "service-console-4",
              "provider.docs.serviceConsole.s4Title",
              "provider.docs.serviceConsole.s4Text",
            ),
          ],
          link: { to: "/dashboard/services" },
          noteKey: "provider.docs.serviceConsole.note",
        },
      ],
    },
    {
      id: "work",
      titleKey: "provider.docs.group.work",
      sections: [
        {
          id: "orders",
          icon: ShoppingBag,
          titleKey: "provider.docs.orders.title",
          summaryKey: "provider.docs.orders.summary",
          steps: [
            step(
              "orders-1",
              "provider.docs.orders.s1Title",
              "provider.docs.orders.s1Text",
            ),
            step(
              "orders-2",
              "provider.docs.orders.s2Title",
              "provider.docs.orders.s2Text",
            ),
            step(
              "orders-3",
              "provider.docs.orders.s3Title",
              "provider.docs.orders.s3Text",
            ),
            step(
              "orders-4",
              "provider.docs.orders.s4Title",
              "provider.docs.orders.s4Text",
            ),
            step(
              "orders-5",
              "provider.docs.orders.s5Title",
              "provider.docs.orders.s5Text",
            ),
          ],
          link: { to: "/dashboard/orders" },
          noteKey: "provider.docs.orders.note",
        },
        {
          id: "team",
          icon: Users,
          titleKey: "provider.docs.team.title",
          summaryKey: "provider.docs.team.summary",
          steps: [
            step(
              "team-1",
              "provider.docs.team.s1Title",
              "provider.docs.team.s1Text",
            ),
            step(
              "team-2",
              "provider.docs.team.s2Title",
              "provider.docs.team.s2Text",
            ),
            step(
              "team-3",
              "provider.docs.team.s3Title",
              "provider.docs.team.s3Text",
            ),
            step(
              "team-4",
              "provider.docs.team.s4Title",
              "provider.docs.team.s4Text",
            ),
            step(
              "team-5",
              "provider.docs.team.s5Title",
              "provider.docs.team.s5Text",
            ),
          ],
          link: { to: "/dashboard/team" },
          noteKey: "provider.docs.team.note",
        },
        {
          id: "events",
          icon: Calendar,
          titleKey: "provider.docs.events.title",
          summaryKey: "provider.docs.events.summary",
          steps: [
            step(
              "events-1",
              "provider.docs.events.s1Title",
              "provider.docs.events.s1Text",
            ),
            step(
              "events-2",
              "provider.docs.events.s2Title",
              "provider.docs.events.s2Text",
            ),
            step(
              "events-3",
              "provider.docs.events.s3Title",
              "provider.docs.events.s3Text",
            ),
            step(
              "events-4",
              "provider.docs.events.s4Title",
              "provider.docs.events.s4Text",
            ),
            step(
              "events-5",
              "provider.docs.events.s5Title",
              "provider.docs.events.s5Text",
            ),
            step(
              "events-6",
              "provider.docs.events.s6Title",
              "provider.docs.events.s6Text",
            ),
            step(
              "events-7",
              "provider.docs.events.s7Title",
              "provider.docs.events.s7Text",
            ),
          ],
          link: { to: "/dashboard/events" },
          noteKey: "provider.docs.events.note",
        },
        {
          id: "event-library",
          icon: Video,
          titleKey: "provider.docs.eventLibrary.title",
          summaryKey: "provider.docs.eventLibrary.summary",
          steps: [
            step(
              "event-library-1",
              "provider.docs.eventLibrary.s1Title",
              "provider.docs.eventLibrary.s1Text",
            ),
            step(
              "event-library-2",
              "provider.docs.eventLibrary.s2Title",
              "provider.docs.eventLibrary.s2Text",
            ),
            step(
              "event-library-3",
              "provider.docs.eventLibrary.s3Title",
              "provider.docs.eventLibrary.s3Text",
            ),
          ],
          link: { to: "/dashboard/events?view=library" },
          noteKey: "provider.docs.eventLibrary.note",
        },
        {
          id: "timeline",
          icon: Layers,
          titleKey: "provider.docs.timeline.title",
          summaryKey: "provider.docs.timeline.summary",
          steps: [
            step(
              "timeline-1",
              "provider.docs.timeline.s1Title",
              "provider.docs.timeline.s1Text",
            ),
            step(
              "timeline-2",
              "provider.docs.timeline.s2Title",
              "provider.docs.timeline.s2Text",
            ),
            step(
              "timeline-3",
              "provider.docs.timeline.s3Title",
              "provider.docs.timeline.s3Text",
            ),
            step(
              "timeline-4",
              "provider.docs.timeline.s4Title",
              "provider.docs.timeline.s4Text",
            ),
            step(
              "timeline-5",
              "provider.docs.timeline.s5Title",
              "provider.docs.timeline.s5Text",
            ),
          ],
          link: { to: "/dashboard/services" },
          noteKey: "provider.docs.timeline.note",
        },
        {
          id: "messages",
          icon: MessageSquare,
          titleKey: "provider.docs.messages.title",
          summaryKey: "provider.docs.messages.summary",
          steps: [
            step(
              "messages-1",
              "provider.docs.messages.s1Title",
              "provider.docs.messages.s1Text",
            ),
            step(
              "messages-2",
              "provider.docs.messages.s2Title",
              "provider.docs.messages.s2Text",
            ),
            step(
              "messages-3",
              "provider.docs.messages.s3Title",
              "provider.docs.messages.s3Text",
            ),
            step(
              "messages-4",
              "provider.docs.messages.s4Title",
              "provider.docs.messages.s4Text",
            ),
            step(
              "messages-5",
              "provider.docs.messages.s5Title",
              "provider.docs.messages.s5Text",
            ),
          ],
          link: { to: "/dashboard/messages" },
          noteKey: "provider.docs.messages.note",
        },
        {
          id: "disputes",
          icon: AlertCircle,
          titleKey: "provider.docs.disputes.title",
          summaryKey: "provider.docs.disputes.summary",
          steps: [
            step(
              "disputes-1",
              "provider.docs.disputes.s1Title",
              "provider.docs.disputes.s1Text",
            ),
            step(
              "disputes-2",
              "provider.docs.disputes.s2Title",
              "provider.docs.disputes.s2Text",
            ),
            step(
              "disputes-3",
              "provider.docs.disputes.s3Title",
              "provider.docs.disputes.s3Text",
            ),
            step(
              "disputes-4",
              "provider.docs.disputes.s4Title",
              "provider.docs.disputes.s4Text",
            ),
          ],
          link: { to: "/dashboard/disputes" },
          noteKey: "provider.docs.disputes.note",
        },
      ],
    },
    {
      id: "money",
      titleKey: "provider.docs.group.money",
      sections: [
        {
          id: "finance",
          icon: Wallet,
          titleKey: "provider.docs.finance.title",
          summaryKey: "provider.docs.finance.summary",
          steps: [
            step(
              "finance-1",
              "provider.docs.finance.s1Title",
              "provider.docs.finance.s1Text",
            ),
            step(
              "finance-2",
              "provider.docs.finance.s2Title",
              "provider.docs.finance.s2Text",
            ),
            step(
              "finance-3",
              "provider.docs.finance.s3Title",
              "provider.docs.finance.s3Text",
            ),
            step(
              "finance-4",
              "provider.docs.finance.s4Title",
              "provider.docs.finance.s4Text",
            ),
            step(
              "finance-5",
              "provider.docs.finance.s5Title",
              "provider.docs.finance.s5Text",
            ),
          ],
          link: { to: "/dashboard/finance" },
          noteKey: "provider.docs.finance.note",
        },
      ],
    },
    {
      id: "account",
      titleKey: "provider.docs.group.account",
      sections: [
        {
          id: "profile",
          icon: UserCircle,
          titleKey: "provider.docs.profile.title",
          summaryKey: "provider.docs.profile.summary",
          steps: [
            step(
              "profile-1",
              "provider.docs.profile.s1Title",
              "provider.docs.profile.s1Text",
            ),
            step(
              "profile-2",
              "provider.docs.profile.s2Title",
              "provider.docs.profile.s2Text",
            ),
            step(
              "profile-3",
              "provider.docs.profile.s3Title",
              "provider.docs.profile.s3Text",
            ),
            step(
              "profile-4",
              "provider.docs.profile.s4Title",
              "provider.docs.profile.s4Text",
            ),
            step(
              "profile-5",
              "provider.docs.profile.s5Title",
              "provider.docs.profile.s5Text",
            ),
          ],
          link: { to: "/dashboard/profile" },
          noteKey: "provider.docs.profile.note",
        },
        {
          id: "typeRequest",
          icon: Building2,
          titleKey: "provider.docs.typeRequest.title",
          summaryKey: "provider.docs.typeRequest.summary",
          steps: [
            step(
              "typeRequest-1",
              "provider.docs.typeRequest.s1Title",
              "provider.docs.typeRequest.s1Text",
            ),
            step(
              "typeRequest-2",
              "provider.docs.typeRequest.s2Title",
              "provider.docs.typeRequest.s2Text",
            ),
            step(
              "typeRequest-3",
              "provider.docs.typeRequest.s3Title",
              "provider.docs.typeRequest.s3Text",
            ),
          ],
          link: { to: "/dashboard/profile" },
          noteKey: "provider.docs.typeRequest.note",
        },
        {
          id: "settings",
          icon: Settings,
          titleKey: "provider.docs.settings.title",
          summaryKey: "provider.docs.settings.summary",
          steps: [
            step(
              "settings-1",
              "provider.docs.settings.s1Title",
              "provider.docs.settings.s1Text",
            ),
            step(
              "settings-2",
              "provider.docs.settings.s2Title",
              "provider.docs.settings.s2Text",
            ),
            step(
              "settings-3",
              "provider.docs.settings.s3Title",
              "provider.docs.settings.s3Text",
            ),
            step(
              "settings-4",
              "provider.docs.settings.s4Title",
              "provider.docs.settings.s4Text",
            ),
            step(
              "settings-5",
              "provider.docs.settings.s5Title",
              "provider.docs.settings.s5Text",
            ),
          ],
          link: { to: "/dashboard/settings" },
          noteKey: "provider.docs.settings.note",
        },
        {
          id: "report",
          icon: Flag,
          titleKey: "provider.docs.report.title",
          summaryKey: "provider.docs.report.summary",
          steps: [
            step(
              "report-1",
              "provider.docs.report.s1Title",
              "provider.docs.report.s1Text",
            ),
            step(
              "report-2",
              "provider.docs.report.s2Title",
              "provider.docs.report.s2Text",
            ),
            step(
              "report-3",
              "provider.docs.report.s3Title",
              "provider.docs.report.s3Text",
            ),
          ],
          link: { to: "/dashboard/report" },
          noteKey: "provider.docs.report.note",
        },
      ],
    },
  ],
};
