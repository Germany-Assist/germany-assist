import {
  AlertCircle,
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  Flag,
  Heart,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  Settings,
  ShieldCheck,
  ShoppingBag,
  UserCircle,
  Users,
  Wallet,
} from "lucide-react";
import { routeLabelKey } from "../../utils/routeUtils";

/**
 * Sidebar navigation model shared by every dashboard shell.
 *
 * Each group renders as a plain list of rows; groups are separated by a
 * hairline rule instead of an uppercase section label so the rail stays quiet.
 * Providers use the curated list below; admins and clients are built from the
 * role-filtered route tree so a new route shows up without editing this file.
 */

export const providerNavGroups = [
  [
    { to: "/dashboard", end: true, icon: LayoutDashboard, labelKey: "nav.dashboard" },
    {
      to: "/dashboard/getting-started",
      icon: ListChecks,
      labelKey: "provider.onboarding.title",
      providerAccess: "owner",
    },
    {
      to: "/dashboard/messages",
      icon: MessageSquare,
      labelKey: "home.messages",
      badge: "messages",
    },
    {
      to: "/dashboard/notifications",
      icon: Bell,
      labelKey: "provider.nav.notifications",
      badge: "notifications",
    },
  ],
  [
    { to: "/dashboard/orders", icon: ShoppingBag, labelKey: "home.orders" },
    { to: "/dashboard/services", icon: Briefcase, labelKey: "home.myServices" },
    {
      to: "/dashboard/team",
      icon: Users,
      labelKey: "provider.nav.team",
      providerAccess: "team",
    },
    {
      to: "/dashboard/disputes",
      icon: AlertCircle,
      labelKey: "provider.nav.disputes",
    },
    { to: "/dashboard/events", icon: Calendar, labelKey: "home.events" },
    {
      to: "/dashboard/finance",
      icon: Wallet,
      labelKey: "home.finance",
      providerAccess: "finance",
    },
  ],
  [
    { to: "/dashboard/profile", icon: UserCircle, labelKey: "provider.nav.profile" },
    {
      to: "/dashboard/verification",
      icon: ShieldCheck,
      labelKey: "provider.nav.verificationCentre",
      badge: "verification",
    },
    { to: "/dashboard/settings", icon: Settings, labelKey: "provider.nav.settings" },
    { to: "/dashboard/report", icon: Flag, labelKey: "provider.nav.reportProblem" },
  ],
];

const ADMIN_GROUPS = [
  ["General", "Analytics", "Support reports", "Trust & Safety", "Notifications"],
  [
    "Users",
    "Account deletions",
    "Service Providers",
    "Service",
    "Orders",
    "Events",
    "Calls",
  ],
  // Hiring marketplace oversight (ADR 0017): one operational group for the
  // employer hiring marketplace — overview, job posts, invites, candidates,
  // introductions.
  [
    "Hiring overview",
    "Hiring job posts",
    "Employer invites",
    "Hiring candidates",
    "Hiring introductions",
  ],
  ["Finance", "Affiliates"],
  ["Profile", "Changelog", "Documentation", "Report a problem"],
];

const CLIENT_GROUPS = [
  ["General", "Messages", "Notifications"],
  ["Orders", "Disputes", "Events", "Favorite"],
  ["Finance", "Profile", "Verification", "Report a problem"],
];

const ADMIN_ROLES = ["admin", "super_admin"];
const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];

export function isProviderRole(role) {
  return PROVIDER_ROLES.includes(role);
}

/**
 * Affiliate portal navigation (ADR 0014 D4, extended by ADR 0018 D1): five
 * items — Overview, Referrals, Commissions, Payouts, Guide.
 */
export const affiliateNavGroups = [
  [
    { to: "/dashboard", end: true, icon: LayoutDashboard, labelKey: "affiliate.nav.overview" },
    { to: "/dashboard/referrals", icon: Users, labelKey: "affiliate.nav.referrals" },
    { to: "/dashboard/commissions", icon: Wallet, labelKey: "affiliate.nav.commissions" },
    { to: "/dashboard/payouts", icon: Wallet, labelKey: "affiliate.nav.payouts" },
    { to: "/dashboard/guide", icon: BookOpen, labelKey: "affiliate.nav.guide" },
  ],
];

export function isAffiliateRole(role) {
  return role === "affiliate";
}

/**
 * Employer portal navigation (ADR 0015). Operate-mode hiring surface: overview,
 * job posts, candidate search, introductions, messages, team (root only) and
 * the company profile. Reuses the shared sidebar shell.
 */
export const employerNavGroups = [
  [
    { to: "/dashboard", end: true, icon: LayoutDashboard, labelKey: "employer.nav.overview" },
    { to: "/dashboard/job-posts", icon: Briefcase, labelKey: "employer.nav.jobPosts" },
    { to: "/dashboard/candidates", icon: Users, labelKey: "employer.nav.candidates" },
    { to: "/dashboard/introductions", icon: ListChecks, labelKey: "employer.nav.introductions" },
  ],
  [
    {
      to: "/dashboard/messages",
      icon: MessageSquare,
      labelKey: "employer.nav.messages",
      badge: "messages",
    },
    {
      to: "/dashboard/notifications",
      icon: Bell,
      labelKey: "provider.nav.notifications",
      badge: "notifications",
    },
  ],
  [
    {
      to: "/dashboard/team",
      icon: Users,
      labelKey: "employer.nav.team",
      employerAccess: "root",
    },
    { to: "/dashboard/profile", icon: UserCircle, labelKey: "employer.nav.profile" },
    { to: "/dashboard/report", icon: Flag, labelKey: "provider.nav.reportProblem" },
  ],
];

export function isEmployerRole(role) {
  return role === "employer_root" || role === "employer_rep";
}

export function getEmployerNavGroups(flags = {}) {
  return employerNavGroups
    .map((group) =>
      group.filter((item) => {
        if (item.employerAccess === "root") return Boolean(flags.isRoot);
        return true;
      }),
    )
    .filter((group) => group.length > 0);
}

export function getProviderNavGroups(flags = {}) {
  return providerNavGroups
    .map((group) =>
      group.filter((item) => {
        if (item.providerAccess === "owner") return Boolean(flags.isOwner);
        if (item.providerAccess === "team") return Boolean(flags.canInviteTeam);
        if (item.providerAccess === "finance") {
          return Boolean(flags.canAccessFinance);
        }
        return true;
      }),
    )
    .filter((group) => group.length > 0);
}

function childItems(route, label) {
  return (route.children || [])
    .filter(
      (child) =>
        child.path &&
        !String(child.path).includes(":") &&
        child.handle?.label &&
        child.handle.label !== label,
    )
    .map((child) => ({
      to: route.path
        ? `/dashboard/${route.path}/${child.path}`
        : `/dashboard/${child.path}`,
      label: child.handle.label,
      labelKey: routeLabelKey(child.handle.label),
    }));
}

const ROUTE_BADGES = {
  Notifications: "notifications",
  Messages: "messages",
  "Trust & Safety": "safety",
};

// Admin-only badges (ADR-ENG-EVENTS-RECORDING-01 D2): the Events row shows the
// count of recordings pending admin escalation. Scoped by role so the client
// Events row never fetches the admin-only count endpoint.
const ADMIN_ROUTE_BADGES = {
  Events: "recordings",
};

function routeItems(routes, role) {
  const roleBadges = ADMIN_ROLES.includes(role) ? ADMIN_ROUTE_BADGES : {};
  return routes.map((route) => {
    const label = route.handle?.label || route.path || "Dashboard";
    return {
      to: route.path ? `/dashboard/${route.path}` : "/dashboard",
      end: !route.path,
      label,
      labelKey: routeLabelKey(label),
      icon: route.handle?.icon,
      badge: ROUTE_BADGES[label] || roleBadges[label],
      children: childItems(route, label),
    };
  });
}

function groupOrderFor(role) {
  return ADMIN_ROLES.includes(role) ? ADMIN_GROUPS : CLIENT_GROUPS;
}

export function buildRouteNavGroups(routes = [], role) {
  const items = routeItems(routes, role);
  const byLabel = new Map(items.map((item) => [item.label, item]));
  const used = new Set();

  const groups = groupOrderFor(role)
    .map((labels) =>
      labels
        .map((label) => byLabel.get(label))
        .filter((item) => item && !used.has(item.label)),
    )
    .map((group) => {
      group.forEach((item) => used.add(item.label));
      return group;
    })
    .filter((group) => group.length > 0);

  // A new route without a group placement still gets a home instead of
  // disappearing from the sidebar.
  const leftovers = items.filter((item) => !used.has(item.label));
  if (leftovers.length > 0) {
    groups.push(leftovers);
  }

  return groups;
}

export function getNavGroups({ role, routes = [] }) {
  if (isAffiliateRole(role)) return affiliateNavGroups;
  if (isEmployerRole(role)) {
    return getEmployerNavGroups({ isRoot: role === "employer_root" });
  }
  return isProviderRole(role)
    ? providerNavGroups
    : buildRouteNavGroups(routes, role);
}

export function findNavItem(groups, predicate) {
  for (const group of groups) {
    const item = group.find(predicate);
    if (item) return item;
  }
  return null;
}

export function navItemLabel(item, t) {
  if (!item) return "";
  if (item.labelKey) return t(item.labelKey, item.label);
  return item.label || "";
}
