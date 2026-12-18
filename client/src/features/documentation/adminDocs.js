import {
  AlertCircle,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  History,
  Inbox,
  LayoutDashboard,
  ShieldCheck,
  ShoppingBag,
  UserRound,
  UserX,
  Users,
  Wallet,
} from "lucide-react";

// Keep this file in sync with the admin dashboard UI. See AGENTS.md →
// "Documentation is part of the feature".
const step = (key, leadKey, textKey) => ({ key, leadKey, textKey });

export const adminDocsConfig = {
  eyebrowKey: "admin.docs.eyebrow",
  titleKey: "admin.docs.title",
  summaryKey: "admin.docs.summary",
  scopeKey: "admin.docs.scope",
  groups: [
    {
      id: "start",
      titleKey: "admin.docs.group.start",
      sections: [
        {
          id: "overview",
          icon: LayoutDashboard,
          titleKey: "admin.docs.overview.title",
          summaryKey: "admin.docs.overview.summary",
          steps: [
            step(
              "overview-1",
              "admin.docs.overview.s1Title",
              "admin.docs.overview.s1Text",
            ),
            step(
              "overview-2",
              "admin.docs.overview.s2Title",
              "admin.docs.overview.s2Text",
            ),
            step(
              "overview-3",
              "admin.docs.overview.s3Title",
              "admin.docs.overview.s3Text",
            ),
            step(
              "overview-4",
              "admin.docs.overview.s4Title",
              "admin.docs.overview.s4Text",
            ),
          ],
          link: { to: "/dashboard" },
          noteKey: "admin.docs.overview.note",
        },
        {
          id: "notifications",
          icon: Bell,
          titleKey: "admin.docs.notifications.title",
          summaryKey: "admin.docs.notifications.summary",
          steps: [
            step(
              "notifications-1",
              "admin.docs.notifications.s1Title",
              "admin.docs.notifications.s1Text",
            ),
            step(
              "notifications-2",
              "admin.docs.notifications.s2Title",
              "admin.docs.notifications.s2Text",
            ),
            step(
              "notifications-3",
              "admin.docs.notifications.s3Title",
              "admin.docs.notifications.s3Text",
            ),
            step(
              "notifications-4",
              "admin.docs.notifications.s4Title",
              "admin.docs.notifications.s4Text",
            ),
          ],
          link: { to: "/dashboard/notifications" },
          noteKey: "admin.docs.notifications.note",
        },
        {
          id: "support",
          icon: Inbox,
          titleKey: "admin.docs.support.title",
          summaryKey: "admin.docs.support.summary",
          steps: [
            step(
              "support-1",
              "admin.docs.support.s1Title",
              "admin.docs.support.s1Text",
            ),
            step(
              "support-2",
              "admin.docs.support.s2Title",
              "admin.docs.support.s2Text",
            ),
            step(
              "support-3",
              "admin.docs.support.s3Title",
              "admin.docs.support.s3Text",
            ),
          ],
          link: { to: "/dashboard/support-reports" },
          noteKey: "admin.docs.support.note",
        },
        {
          id: "safety",
          icon: ShieldCheck,
          titleKey: "admin.docs.safety.title",
          summaryKey: "admin.docs.safety.summary",
          steps: [
            step(
              "safety-1",
              "admin.docs.safety.s1Title",
              "admin.docs.safety.s1Text",
            ),
            step(
              "safety-2",
              "admin.docs.safety.s2Title",
              "admin.docs.safety.s2Text",
            ),
            step(
              "safety-3",
              "admin.docs.safety.s3Title",
              "admin.docs.safety.s3Text",
            ),
            step(
              "safety-4",
              "admin.docs.safety.s4Title",
              "admin.docs.safety.s4Text",
            ),
          ],
          link: { to: "/dashboard/admin/trust-safety" },
          noteKey: "admin.docs.safety.note",
        },
        {
          id: "changelog",
          icon: History,
          titleKey: "admin.docs.changelog.title",
          summaryKey: "admin.docs.changelog.summary",
          steps: [
            step(
              "changelog-1",
              "admin.docs.changelog.s1Title",
              "admin.docs.changelog.s1Text",
            ),
            step(
              "changelog-2",
              "admin.docs.changelog.s2Title",
              "admin.docs.changelog.s2Text",
            ),
            step(
              "changelog-3",
              "admin.docs.changelog.s3Title",
              "admin.docs.changelog.s3Text",
            ),
          ],
          link: { to: "/dashboard/changelog" },
          noteKey: "admin.docs.changelog.note",
        },
        {
          id: "profile",
          icon: UserRound,
          titleKey: "admin.docs.profile.title",
          summaryKey: "admin.docs.profile.summary",
          steps: [
            step(
              "profile-1",
              "admin.docs.profile.s1Title",
              "admin.docs.profile.s1Text",
            ),
            step(
              "profile-2",
              "admin.docs.profile.s2Title",
              "admin.docs.profile.s2Text",
            ),
            step(
              "profile-3",
              "admin.docs.profile.s3Title",
              "admin.docs.profile.s3Text",
            ),
            step(
              "profile-4",
              "admin.docs.profile.s4Title",
              "admin.docs.profile.s4Text",
            ),
          ],
          link: { to: "/dashboard/profile" },
          noteKey: "admin.docs.profile.note",
        },
      ],
    },
    {
      id: "people",
      titleKey: "admin.docs.group.people",
      sections: [
        {
          id: "users",
          icon: Users,
          titleKey: "admin.docs.users.title",
          summaryKey: "admin.docs.users.summary",
          steps: [
            step(
              "users-1",
              "admin.docs.users.s1Title",
              "admin.docs.users.s1Text",
            ),
            step(
              "users-2",
              "admin.docs.users.s2Title",
              "admin.docs.users.s2Text",
            ),
            step(
              "users-3",
              "admin.docs.users.s3Title",
              "admin.docs.users.s3Text",
            ),
            step(
              "users-4",
              "admin.docs.users.s4Title",
              "admin.docs.users.s4Text",
            ),
          ],
          link: { to: "/dashboard/users" },
          noteKey: "admin.docs.users.note",
        },
        {
          id: "account-deletions",
          icon: UserX,
          titleKey: "admin.docs.accountDeletions.title",
          summaryKey: "admin.docs.accountDeletions.summary",
          steps: [
            step(
              "account-deletions-1",
              "admin.docs.accountDeletions.s1Title",
              "admin.docs.accountDeletions.s1Text",
            ),
            step(
              "account-deletions-2",
              "admin.docs.accountDeletions.s2Title",
              "admin.docs.accountDeletions.s2Text",
            ),
            step(
              "account-deletions-3",
              "admin.docs.accountDeletions.s3Title",
              "admin.docs.accountDeletions.s3Text",
            ),
            step(
              "account-deletions-4",
              "admin.docs.accountDeletions.s4Title",
              "admin.docs.accountDeletions.s4Text",
            ),
          ],
          link: { to: "/dashboard/account-deletions" },
          noteKey: "admin.docs.accountDeletions.note",
        },
        {
          id: "providers",
          icon: Building2,
          titleKey: "admin.docs.providers.title",
          summaryKey: "admin.docs.providers.summary",
          steps: [
            step(
              "providers-1",
              "admin.docs.providers.s1Title",
              "admin.docs.providers.s1Text",
            ),
            step(
              "providers-2",
              "admin.docs.providers.s2Title",
              "admin.docs.providers.s2Text",
            ),
            step(
              "providers-3",
              "admin.docs.providers.s3Title",
              "admin.docs.providers.s3Text",
            ),
            step(
              "providers-4",
              "admin.docs.providers.s4Title",
              "admin.docs.providers.s4Text",
            ),
          ],
          link: { to: "/dashboard/service-providers/new" },
          noteKey: "admin.docs.providers.note",
        },
        {
          id: "verification",
          icon: ShieldCheck,
          titleKey: "admin.docs.verification.title",
          summaryKey: "admin.docs.verification.summary",
          steps: [
            step(
              "verification-1",
              "admin.docs.verification.s1Title",
              "admin.docs.verification.s1Text",
            ),
            step(
              "verification-2",
              "admin.docs.verification.s2Title",
              "admin.docs.verification.s2Text",
            ),
            step(
              "verification-3",
              "admin.docs.verification.s3Title",
              "admin.docs.verification.s3Text",
            ),
          ],
          link: { to: "/dashboard/service-providers/verification" },
          noteKey: "admin.docs.verification.note",
        },
        {
          id: "typeRequests",
          icon: Building2,
          titleKey: "admin.docs.typeRequests.title",
          summaryKey: "admin.docs.typeRequests.summary",
          steps: [
            step(
              "typeRequests-1",
              "admin.docs.typeRequests.s1Title",
              "admin.docs.typeRequests.s1Text",
            ),
            step(
              "typeRequests-2",
              "admin.docs.typeRequests.s2Title",
              "admin.docs.typeRequests.s2Text",
            ),
            step(
              "typeRequests-3",
              "admin.docs.typeRequests.s3Title",
              "admin.docs.typeRequests.s3Text",
            ),
          ],
          link: { to: "/dashboard/service-providers/type-requests" },
          noteKey: "admin.docs.typeRequests.note",
        },
        {
          id: "employers",
          icon: Building2,
          titleKey: "admin.docs.employers.title",
          summaryKey: "admin.docs.employers.summary",
          steps: [
            step(
              "employers-1",
              "admin.docs.employers.s1Title",
              "admin.docs.employers.s1Text",
            ),
            step(
              "employers-2",
              "admin.docs.employers.s2Title",
              "admin.docs.employers.s2Text",
            ),
            step(
              "employers-3",
              "admin.docs.employers.s3Title",
              "admin.docs.employers.s3Text",
            ),
          ],
          link: { to: "/dashboard/employer-invites" },
          noteKey: "admin.docs.employers.note",
        },
        {
          id: "hiring",
          icon: Users,
          titleKey: "admin.docs.hiring.title",
          summaryKey: "admin.docs.hiring.summary",
          steps: [
            step(
              "hiring-1",
              "admin.docs.hiring.s1Title",
              "admin.docs.hiring.s1Text",
            ),
            step(
              "hiring-2",
              "admin.docs.hiring.s2Title",
              "admin.docs.hiring.s2Text",
            ),
            step(
              "hiring-3",
              "admin.docs.hiring.s3Title",
              "admin.docs.hiring.s3Text",
            ),
            step(
              "hiring-4",
              "admin.docs.hiring.s4Title",
              "admin.docs.hiring.s4Text",
            ),
          ],
          link: { to: "/dashboard/hiring/overview" },
          noteKey: "admin.docs.hiring.note",
        },
      ],
    },
    {
      id: "marketplace",
      titleKey: "admin.docs.group.marketplace",
      sections: [
        {
          id: "services",
          icon: Briefcase,
          titleKey: "admin.docs.services.title",
          summaryKey: "admin.docs.services.summary",
          steps: [
            step(
              "services-1",
              "admin.docs.services.s1Title",
              "admin.docs.services.s1Text",
            ),
            step(
              "services-2",
              "admin.docs.services.s2Title",
              "admin.docs.services.s2Text",
            ),
            step(
              "services-3",
              "admin.docs.services.s3Title",
              "admin.docs.services.s3Text",
            ),
            step(
              "services-4",
              "admin.docs.services.s4Title",
              "admin.docs.services.s4Text",
            ),
            step(
              "services-5",
              "admin.docs.services.s5Title",
              "admin.docs.services.s5Text",
            ),
            step(
              "services-6",
              "admin.docs.services.s6Title",
              "admin.docs.services.s6Text",
            ),
          ],
          link: { to: "/dashboard/services" },
          noteKey: "admin.docs.services.note",
        },
        {
          id: "orders",
          icon: ShoppingBag,
          titleKey: "admin.docs.orders.title",
          summaryKey: "admin.docs.orders.summary",
          steps: [
            step(
              "orders-1",
              "admin.docs.orders.s1Title",
              "admin.docs.orders.s1Text",
            ),
            step(
              "orders-2",
              "admin.docs.orders.s2Title",
              "admin.docs.orders.s2Text",
            ),
            step(
              "orders-3",
              "admin.docs.orders.s3Title",
              "admin.docs.orders.s3Text",
            ),
            step(
              "orders-4",
              "admin.docs.orders.s4Title",
              "admin.docs.orders.s4Text",
            ),
          ],
          link: { to: "/dashboard/orders" },
        },
        {
          id: "events",
          icon: Calendar,
          titleKey: "admin.docs.events.title",
          summaryKey: "admin.docs.events.summary",
          steps: [
            step(
              "events-1",
              "admin.docs.events.s1Title",
              "admin.docs.events.s1Text",
            ),
            step(
              "events-2",
              "admin.docs.events.s2Title",
              "admin.docs.events.s2Text",
            ),
            step(
              "events-3",
              "admin.docs.events.s3Title",
              "admin.docs.events.s3Text",
            ),
            step(
              "events-4",
              "admin.docs.events.s4Title",
              "admin.docs.events.s4Text",
            ),
            step(
              "events-5",
              "admin.docs.events.s5Title",
              "admin.docs.events.s5Text",
            ),
            step(
              "events-6",
              "admin.docs.events.s6Title",
              "admin.docs.events.s6Text",
            ),
            step(
              "events-7",
              "admin.docs.events.s7Title",
              "admin.docs.events.s7Text",
            ),
            step(
              "events-8",
              "admin.docs.events.s8Title",
              "admin.docs.events.s8Text",
            ),
          ],
          link: { to: "/dashboard/events" },
          noteKey: "admin.docs.events.note",
        },
      ],
    },
    {
      id: "money",
      titleKey: "admin.docs.group.money",
      sections: [
        {
          id: "disputes",
          icon: AlertCircle,
          titleKey: "admin.docs.disputes.title",
          summaryKey: "admin.docs.disputes.summary",
          steps: [
            step(
              "disputes-1",
              "admin.docs.disputes.s1Title",
              "admin.docs.disputes.s1Text",
            ),
            step(
              "disputes-2",
              "admin.docs.disputes.s2Title",
              "admin.docs.disputes.s2Text",
            ),
            step(
              "disputes-3",
              "admin.docs.disputes.s3Title",
              "admin.docs.disputes.s3Text",
            ),
            step(
              "disputes-4",
              "admin.docs.disputes.s4Title",
              "admin.docs.disputes.s4Text",
            ),
          ],
          link: { to: "/dashboard/disputes" },
          noteKey: "admin.docs.disputes.note",
        },
        {
          id: "withdrawals",
          icon: Wallet,
          titleKey: "admin.docs.withdrawals.title",
          summaryKey: "admin.docs.withdrawals.summary",
          steps: [
            step(
              "withdrawals-1",
              "admin.docs.withdrawals.s1Title",
              "admin.docs.withdrawals.s1Text",
            ),
            step(
              "withdrawals-2",
              "admin.docs.withdrawals.s2Title",
              "admin.docs.withdrawals.s2Text",
            ),
            step(
              "withdrawals-3",
              "admin.docs.withdrawals.s3Title",
              "admin.docs.withdrawals.s3Text",
            ),
            step(
              "withdrawals-4",
              "admin.docs.withdrawals.s4Title",
              "admin.docs.withdrawals.s4Text",
            ),
          ],
          link: { to: "/dashboard/withdrawals" },
          noteKey: "admin.docs.withdrawals.note",
        },
        {
          id: "affiliates",
          icon: Users,
          titleKey: "admin.docs.affiliates.title",
          summaryKey: "admin.docs.affiliates.summary",
          steps: [
            step(
              "affiliates-1",
              "admin.docs.affiliates.s1Title",
              "admin.docs.affiliates.s1Text",
            ),
            step(
              "affiliates-2",
              "admin.docs.affiliates.s2Title",
              "admin.docs.affiliates.s2Text",
            ),
            step(
              "affiliates-3",
              "admin.docs.affiliates.s3Title",
              "admin.docs.affiliates.s3Text",
            ),
            step(
              "affiliates-4",
              "admin.docs.affiliates.s4Title",
              "admin.docs.affiliates.s4Text",
            ),
          ],
          link: { to: "/dashboard/affiliates" },
          noteKey: "admin.docs.affiliates.note",
        },
      ],
    },
  ],
};
