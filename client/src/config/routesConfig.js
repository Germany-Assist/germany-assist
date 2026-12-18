import { createElement, lazy } from "react";
import { Navigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  ShoppingBag,
  Wallet,
  UserCircle,
  Heart,
  MessageSquare,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  Home,
  Info,
  Briefcase as JobsIcon,
  LogIn,
  UserPlus,
  Key,
  Bell,
  Calendar,
  Settings,
  BookOpen,
  Flag,
  BarChart3,
  Phone,
  History,
  Inbox,
  ListChecks,
  UserX,
  MailPlus,
} from "lucide-react";

// Updated Dashboard
const UpdatedDashboardLayout = lazy(() => import("../features/updatedDashboard/UpdatedDashboardLayout"));
const UpdatedDashboard = lazy(() => import("../features/updatedDashboard/pages/Dashboard"));
const UpdatedGettingStarted = lazy(
  () => import("../features/updatedDashboard/pages/GettingStarted"),
);
const UpdatedMessages = lazy(() => import("../features/updatedDashboard/pages/Messages"));
const UpdatedNotifications = lazy(() => import("../features/updatedDashboard/pages/SPNotifications"));
const UpdatedOrders = lazy(() => import("../features/updatedDashboard/pages/Orders"));
const UpdatedMyServices = lazy(() => import("../features/updatedDashboard/pages/MyServices"));
const UpdatedMyEvents = lazy(() => import("../features/updatedDashboard/pages/MyEvents"));
const UpdatedTeam = lazy(() => import("../features/updatedDashboard/pages/Team"));
const UpdatedFinance = lazy(() => import("../features/updatedDashboard/pages/Finance"));
const UpdatedProfile = lazy(() => import("../features/updatedDashboard/pages/Profile"));
const UpdatedVerification = lazy(() => import("../features/updatedDashboard/pages/VerificationCentre"));
const UpdatedSettings = lazy(() => import("../features/updatedDashboard/pages/Settings"));
const UpdatedGuide = lazy(() => import("../features/updatedDashboard/pages/Guide"));
const UpdatedEventLibrary = lazy(
  () => import("../features/updatedDashboard/pages/EventLibrary"),
);
const UpdatedOrderDetail = lazy(
  () => import("../features/updatedDashboard/pages/OrderDetail"),
);
const UpdatedServiceEditor = lazy(
  () => import("../features/updatedDashboard/pages/ServiceEditor"),
);
const UpdatedServiceWorkspace = lazy(
  () => import("../features/updatedDashboard/pages/ServiceWorkspace"),
);
const UpdatedTimelineWorkspace = lazy(
  () => import("../features/updatedDashboard/pages/TimelineWorkspace"),
);
const UpdatedServiceTimelines = lazy(
  () => import("../features/updatedDashboard/pages/ServiceTimelines"),
);
const UpdatedDisputes = lazy(
  () => import("../features/updatedDashboard/pages/Disputes"),
);
const ReportProblem = lazy(() => import("../features/support/ReportProblem"));
const ProviderReportProblem = lazy(
  () => import("../features/support/ProviderReportProblem"),
);
const ClientVerification = lazy(
  () => import("../features/Dashboard/tabs/client/ClientVerification"),
);
const ClientFinance = lazy(
  () => import("../features/Dashboard/tabs/client/ClientFinance"),
);
const OnboardingPage = lazy(
  () => import("../features/onboarding/OnboardingPage"),
);

// Public Pages
const Homepage = lazy(() => import("../pages/HomePage"));
const AboutPage = lazy(() => import("../pages/AboutPage"));
const JobsPage = lazy(() => import("../pages/JobsPage"));
const ServicesPage = lazy(() => import("../pages/ServicesPage"));
const PathsPage = lazy(() => import("../pages/PathsPage"));
const PathDetailPage = lazy(() => import("../pages/PathDetailPage"));
const EventsPage = lazy(() => import("../pages/EventsPage"));
const EventDetailPage = lazy(() => import("../pages/EventDetailPage"));
const ServiceProfile = lazy(
  () => import("../features/service/serviceProfile/ServiceProfile"),
);
const ServiceProfileAdmin = lazy(
  () => import("../features/service/serviceProfile/ServiceProfileAdmin"),
);
const ServiceViewProvider = lazy(
  () => import("../features/service/serviceProfile/ServiceViewProvider"),
);
const TimelinePage = lazy(() => import("../pages/TimelinePage"));
const ProviderTimeline = lazy(() => import("../pages/ProviderTimelinePage"));
const SigninPage = lazy(() => import("../features/auth/pages/SigninPage"));
const SignupPage = lazy(() => import("../features/auth/pages/SignupPage"));
const SignupRolePage = lazy(() => import("../features/auth/pages/SignupRolePage"));
const ForgotPasswordPage = lazy(
  () => import("../features/auth/pages/ForgotPasswordPage"),
);
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));
const TeamJoinPage = lazy(() => import("../pages/TeamJoinPage"));
const ReferralLandingPage = lazy(() => import("../pages/ReferralLandingPage"));
const AffiliateSignupPage = lazy(
  () => import("../features/auth/pages/AffiliateSignupPage"),
);
const TeamRedirect = () =>
  createElement(Navigate, { to: "/dashboard/team", replace: true });
const ProviderProfilePage = lazy(
  () => import("../pages/ProviderProfilePage"),
);
const ForbiddenPage = lazy(() => import("../pages/ForbiddenPage"));
const TermsPage = lazy(() => import("../pages/legal/TermsPage"));
const PrivacyPage = lazy(() => import("../pages/legal/PrivacyPage"));
const ImprintPage = lazy(() => import("../pages/legal/ImprintPage"));

// Dashboard Layout
const DashboardPage = lazy(() => import("../pages/DashboardPage"));

// Admin Tabs
const AdminGeneral = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminGeneral"),
);
const AnalyticsPage = lazy(
  () => import("../features/analytics/AnalyticsPage"),
);
const AdminServices = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminServices"),
);
const AdminOrders = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminOrders"),
);
const AdminUsers = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminUsers"),
);
const AdminCreate = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminCreate"),
);
const AdminServiceProviders = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminServiceProviders"),
);
const AdminProfile = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminProfile"),
);
const AdminFinance = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminFinance"),
);
const AdminWithdrawals = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminWithdrawals"),
);
const AdminDisputes = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminDisputes"),
);
const AdminVerificationRequests = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminVerificationRequests"),
);
const AdminTypeRequests = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminTypeRequests"),
);
const AdminAffiliates = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminAffiliates"),
);
const AdminEmployerInvites = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminEmployerInvites"),
);
// Admin hiring marketplace oversight (ADR 0017).
const AdminHiringOverview = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminHiringOverview"),
);
const AdminHiringJobPosts = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminHiringJobPosts"),
);
const AdminHiringCandidates = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminHiringCandidates"),
);
const AdminHiringCandidateDetail = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminHiringCandidateDetail"),
);
const AdminHiringIntroductions = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminHiringIntroductions"),
);
const AdminNotifications = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminNotifications"),
);
const AdminSupportReports = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminSupportReports"),
);
const AdminSupportReportDetail = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminSupportReportDetail"),
);
const AdminAccountDeletions = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminAccountDeletions"),
);
const AdminAccountDeletionDetail = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminAccountDeletionDetail"),
);
const AdminDocumentation = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminDocumentation"),
);
const AdminChangelog = lazy(
  () => import("../features/changelog/ChangelogPage"),
);
const AdminEvents = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminEvents"),
);
const AdminCalls = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminCalls"),
);
// Trust & Safety admin section (ADR 0013).
const AdminTrustSafety = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminTrustSafety"),
);
const CreateNewSP = lazy(
  () => import("../features/Dashboard/tabs/admin/features/CreateNewSP"),
);

// Client Tabs
const ClientGeneral = lazy(
  () => import("../features/Dashboard/tabs/client/ClientGeneral"),
);
const ClientServices = lazy(
  () => import("../features/Dashboard/tabs/client/ClientServices"),
);
const ClientOrders = lazy(
  () => import("../features/Dashboard/tabs/client/ClientOrders"),
);
const ClientProfile = lazy(
  () => import("../features/Dashboard/tabs/client/ClientProfile"),
);
const ClientDisputes = lazy(
  () => import("../features/Dashboard/tabs/client/ClientDisputes"),
);
const ClientFavorite = lazy(
  () => import("../features/Dashboard/tabs/client/ClientFavorite"),
);
const ClientNotifications = lazy(
  () => import("../features/Dashboard/tabs/client/ClientNotifications"),
);
const ClientEvents = lazy(
  () => import("../features/Dashboard/tabs/client/ClientEvents"),
);
const ClientMessages = lazy(
  () => import("../features/Dashboard/tabs/client/ClientMessages"),
);
const ClientOrderDetail = lazy(
  () => import("../features/Dashboard/tabs/client/ClientOrderDetail"),
);

// Affiliate portal (ADR 0014 D4) — minimal Operate-mode dashboard.
const AffiliateOverview = lazy(
  () => import("../features/affiliatePortal/pages/AffiliateOverview"),
);
const AffiliateReferrals = lazy(
  () => import("../features/affiliatePortal/pages/AffiliateReferrals"),
);
const AffiliateCommissions = lazy(
  () => import("../features/affiliatePortal/pages/AffiliateCommissions"),
);
const AffiliatePayouts = lazy(
  () => import("../features/affiliatePortal/pages/AffiliatePayouts"),
);
const AffiliateGuide = lazy(
  () => import("../features/affiliatePortal/pages/AffiliateGuide"),
);

// Employer portal (ADR 0015) — invite-only hiring on Germany Assist.
const EmployerJoinPage = lazy(
  () => import("../features/auth/pages/EmployerJoinPage"),
);
const EmployerOverview = lazy(
  () => import("../features/employerPortal/pages/EmployerOverview"),
);
const EmployerJobPosts = lazy(
  () => import("../features/employerPortal/pages/EmployerJobPosts"),
);
const EmployerJobPostEditor = lazy(
  () => import("../features/employerPortal/pages/EmployerJobPostEditor"),
);
const EmployerCandidateSearch = lazy(
  () => import("../features/employerPortal/pages/EmployerCandidateSearch"),
);
const EmployerCandidateProfile = lazy(
  () => import("../features/employerPortal/pages/EmployerCandidateProfile"),
);
const EmployerIntroductions = lazy(
  () => import("../features/employerPortal/pages/EmployerIntroductions"),
);
const EmployerTeam = lazy(
  () => import("../features/employerPortal/pages/EmployerTeam"),
);
const EmployerProfile = lazy(
  () => import("../features/employerPortal/pages/EmployerProfile"),
);

export const routesConfig = [
  {
    path: "/",
    element: Homepage,
    handle: { label: "Home", icon: Home },
  },
  {
    path: "/about",
    element: AboutPage,
    handle: { label: "About Us", icon: Info },
  },
  {
    path: "/jobs",
    element: JobsPage,
    handle: { label: "Jobs", icon: JobsIcon },
  },
  {
    path: "/signin",
    element: SigninPage,
    handle: { label: "Sign In", icon: LogIn },
  },
  {
    path: "/signup",
    element: SignupPage,
    handle: { label: "Sign Up", icon: UserPlus },
  },
  {
    path: "/signup/client",
    element: SignupRolePage,
    handle: { label: "Client Sign Up", icon: UserPlus },
  },
  {
    path: "/signup/individual",
    element: SignupRolePage,
    handle: { label: "Client Sign Up", icon: UserPlus },
  },
  {
    path: "/signup/freelancer",
    element: SignupRolePage,
    handle: { label: "Freelancer Sign Up", icon: UserPlus },
  },
  {
    path: "/signup/company",
    element: SignupRolePage,
    handle: { label: "Company Sign Up", icon: UserPlus },
  },
  {
    path: "/signup/provider",
    element: SignupRolePage,
    handle: { label: "Provider Sign Up", icon: UserPlus },
  },
  {
    path: "/forgot-password",
    element: ForgotPasswordPage,
    handle: { label: "Forgot Password", icon: Key },
  },
  {
    path: "/join/team/:token",
    element: TeamJoinPage,
    handle: { label: "Team Invite" },
  },
  {
    // Referral landing (ADR 0014 D2): sets the first-touch ga_ref cookie,
    // then redirects to client signup.
    path: "/r/:code",
    element: ReferralLandingPage,
    handle: { label: "Referral" },
  },
  {
    // Invite-only affiliate signup (ADR 0014 D7). Not linked from the public
    // site; only admin-generated invite URLs reach this page.
    path: "/affiliate-signup/:code",
    element: AffiliateSignupPage,
    handle: { label: "Affiliate Signup" },
  },
  {
    // Invite-only employer signup (ADR 0015). Not linked from the public
    // site; only admin/employer-generated invite URLs reach this page.
    path: "/join/employer/:token",
    element: EmployerJoinPage,
    handle: { label: "Employer Signup" },
  },
  {
    path: "/services",
    element: ServicesPage,
    handle: { label: "Services" },
  },
  {
    path: "/paths",
    element: PathsPage,
    handle: { label: "Paths" },
  },
  {
    path: "/paths/:professionId/:countryCode",
    element: PathDetailPage,
    handle: { label: "Relocation path" },
  },
  {
    path: "/events",
    element: EventsPage,
    handle: { label: "Events", icon: Calendar },
  },
  {
    path: "/events/:id",
    element: EventDetailPage,
    handle: { label: "Event Details", icon: Calendar },
  },
  {
    path: "/service/:serviceId",
    element: ServiceProfile,
    handle: { label: "Service Profile" },
  },
  {
    path: "/service-provider/:providerId",
    element: ProviderProfilePage,
    handle: { label: "Provider Profile" },
  },
  {
    path: "/legal/terms",
    element: TermsPage,
    handle: { label: "Terms of Service" },
  },
  {
    path: "/legal/privacy",
    element: PrivacyPage,
    handle: { label: "Privacy Policy" },
  },
  {
    path: "/legal/imprint",
    element: ImprintPage,
    handle: { label: "Imprint" },
  },
  {
    path: "/onboarding",
    element: OnboardingPage,
    handle: { label: "Onboarding" },
    roles: ["client"],
  },
  {
    path: "/forbidden",
    element: ForbiddenPage,
    handle: { label: "Forbidden" },
  },
  {
    path: "/admin/service/:id",
    element: ServiceProfileAdmin,
    handle: { label: "Service Admin View" },
    roles: ["admin", "super_admin"],
  },
  {
    path: "/provider/service/:id",
    element: ServiceViewProvider,
    handle: { label: "Service Provider View" },
    roles: ["service_provider_root", "service_provider_rep"],
  },
  {
    path: "/timeline/:timelineId",
    element: TimelinePage,
    handle: { label: "Timeline" },
  },
  {
    path: "/provider/timeline/:id",
    element: ProviderTimeline,
    handle: { label: "Provider Timeline" },
    roles: ["service_provider_root", "service_provider_rep"],
  },
  {
    path: "/dashboard",
    element: DashboardPage,
    handle: { label: "Dashboard" },
    roles: ["admin", "super_admin", "client"],
    children: [
      // Admin Routes
      {
        path: "",
        element: AdminGeneral,
        handle: { label: "General", icon: LayoutDashboard },
        roles: ["admin", "super_admin"],
      },
      {
        path: "analytics",
        element: AnalyticsPage,
        handle: { label: "Analytics", icon: BarChart3 },
        roles: ["super_admin"],
      },
      {
        path: "users",
        element: AdminUsers,
        handle: { label: "Users", icon: Users },
        roles: ["admin", "super_admin"],
        children: [
          {
            path: "create",
            element: AdminCreate,
            handle: { label: "Create New Admin" },
            roles: ["super_admin"],
          },
        ],
      },
      {
        path: "services",
        element: AdminServices,
        handle: { label: "Service", icon: Briefcase },
        roles: ["admin", "super_admin"],
      },
      {
        path: "orders",
        element: AdminOrders,
        handle: { label: "Orders", icon: ShoppingBag },
        roles: ["admin", "super_admin"],
      },
      {
        path: "events",
        element: AdminEvents,
        handle: { label: "Events", icon: Calendar },
        roles: ["admin", "super_admin"],
      },
      {
        path: "calls",
        element: AdminCalls,
        handle: { label: "Calls", icon: Phone },
        roles: ["admin", "super_admin"],
      },
      {
        // Trust & Safety admin section (ADR 0013): signal feed, risk
        // dashboard, provider risk profiles and alert rules.
        path: "admin/trust-safety",
        element: AdminTrustSafety,
        handle: { label: "Trust & Safety", icon: ShieldAlert },
        roles: ["admin", "super_admin"],
      },
      {
        path: "finance",
        element: AdminFinance,
        handle: { label: "Finance", icon: Wallet },
        roles: ["admin", "super_admin"],
      },
      {
        path: "withdrawals",
        element: AdminWithdrawals,
        handle: { label: "Withdrawals", icon: Wallet },
        roles: ["admin", "super_admin"],
      },
      {
        path: "affiliates",
        element: AdminAffiliates,
        handle: { label: "Affiliates", icon: Users },
        roles: ["admin", "super_admin"],
      },
      {
        path: "employer-invites",
        element: AdminEmployerInvites,
        handle: { label: "Employer invites", icon: MailPlus },
        roles: ["admin", "super_admin"],
      },
      // Admin hiring marketplace (ADR 0017): oversight of every job post,
      // invite, candidate interaction and introduction on the platform.
      {
        path: "hiring/overview",
        element: AdminHiringOverview,
        handle: { label: "Hiring overview", icon: LayoutDashboard },
        roles: ["admin", "super_admin"],
      },
      {
        path: "hiring/job-posts",
        element: AdminHiringJobPosts,
        handle: { label: "Hiring job posts", icon: Briefcase },
        roles: ["admin", "super_admin"],
      },
      {
        path: "hiring/candidates",
        element: AdminHiringCandidates,
        handle: { label: "Hiring candidates", icon: Users },
        roles: ["admin", "super_admin"],
        children: [
          {
            path: ":id",
            element: AdminHiringCandidateDetail,
            handle: { label: "Hiring candidates" },
            roles: ["admin", "super_admin"],
          },
        ],
      },
      {
        path: "hiring/introductions",
        element: AdminHiringIntroductions,
        handle: { label: "Hiring introductions", icon: ListChecks },
        roles: ["admin", "super_admin"],
      },
      {
        path: "disputes",
        element: AdminDisputes,
        handle: { label: "Disputes", icon: AlertCircle },
        roles: ["admin", "super_admin"],
      },
      {
        path: "service-providers",
        element: AdminServiceProviders,
        handle: { label: "Service Providers", icon: Users },
        roles: ["admin", "super_admin"],
        children: [
          {
            path: "new",
            element: CreateNewSP,
            handle: { label: "New Service Provider" },
          },
          {
            path: "verification",
            element: AdminVerificationRequests,
            handle: { label: "Verification Requests" },
          },
          {
            path: "type-requests",
            element: AdminTypeRequests,
            handle: { label: "Type requests" },
          },
        ],
      },
      {
        path: "profile",
        element: AdminProfile,
        handle: { label: "Profile", icon: UserCircle },
        roles: ["admin", "super_admin"],
      },
      {
        path: "notifications",
        element: AdminNotifications,
        handle: { label: "Notifications", icon: MessageSquare },
        roles: ["admin", "super_admin"],
      },
      {
        path: "support-reports",
        element: AdminSupportReports,
        handle: { label: "Support reports", icon: Inbox },
        roles: ["admin", "super_admin"],
        children: [
          {
            path: ":reportId",
            element: AdminSupportReportDetail,
            handle: { label: "Support reports", icon: Inbox },
          },
        ],
      },
      {
        path: "account-deletions",
        element: AdminAccountDeletions,
        handle: { label: "Account deletions", icon: UserX },
        roles: ["admin", "super_admin"],
        children: [
          {
            path: ":requestId",
            element: AdminAccountDeletionDetail,
            handle: { label: "Account deletions", icon: UserX },
          },
        ],
      },
      {
        path: "documentation",
        element: AdminDocumentation,
        handle: { label: "Documentation", icon: BookOpen },
        roles: ["super_admin"],
      },
      {
        path: "changelog",
        element: AdminChangelog,
        handle: { label: "Changelog", icon: History },
        roles: ["admin", "super_admin"],
      },
      {
        path: "report",
        element: ReportProblem,
        handle: { label: "Report a problem", icon: Flag },
        roles: ["admin", "super_admin"],
      },

      // Client Routes
      {
        path: "",
        element: ClientGeneral,
        handle: { label: "General", icon: LayoutDashboard },
        roles: ["client"],
      },
      {
        path: "orders",
        element: ClientOrders,
        handle: { label: "Orders", icon: ShoppingBag },
        roles: ["client"],
        children: [
          {
            path: ":orderId",
            element: ClientOrderDetail,
            handle: { label: "Order Details" },
          },
        ],
      },
      {
        path: "notifications",
        element: ClientNotifications,
        handle: { label: "Notifications", icon: MessageSquare },
        roles: ["client"],
      },
      {
        path: "events",
        element: ClientEvents,
        handle: { label: "Events", icon: Calendar },
        roles: ["client"],
      },
      {
        path: "favorite",
        element: ClientFavorite,
        handle: { label: "Favorite", icon: Heart },
        roles: ["client"],
      },
      {
        path: "profile",
        element: ClientProfile,
        handle: { label: "Profile", icon: UserCircle },
        roles: ["client"],
      },
      {
        path: "disputes",
        element: ClientDisputes,
        handle: { label: "Disputes", icon: AlertCircle },
        roles: ["client"],
      },
      {
        path: "finance",
        element: ClientFinance,
        handle: { label: "Finance", icon: Wallet },
        roles: ["client"],
      },
      {
        path: "verification",
        element: ClientVerification,
        handle: { label: "Verification", icon: ShieldCheck },
        roles: ["client"],
      },
      {
        path: "messages",
        element: ClientMessages,
        handle: { label: "Messages", icon: MessageSquare },
        roles: ["client"],
      },
      {
        path: "report",
        element: ReportProblem,
        handle: { label: "Report a problem", icon: Flag },
        roles: ["client"],
      },
    ],
  },
  {
    path: "*",
    element: NotFoundPage,
    handle: { label: "Not Found" },
  },
  // Provider portal. Shares the /dashboard URL with the client/admin portal;
  // role-based route filtering keeps the two trees separate.
  {
    path: "/dashboard",
    element: UpdatedDashboardLayout,
    handle: { label: "Dashboard", icon: LayoutDashboard },
    roles: ["service_provider_root", "service_provider_rep"],
    children: [
      {
        path: "",
        element: UpdatedDashboard,
        handle: { label: "Dashboard", icon: LayoutDashboard },
      },
      {
        path: "getting-started",
        element: UpdatedGettingStarted,
        handle: { label: "Getting started", icon: ListChecks },
        roles: ["service_provider_root", "service_provider_rep"],
      },
      {
        path: "messages",
        element: UpdatedMessages,
        handle: { label: "Messages", icon: MessageSquare },
      },
      {
        path: "notifications",
        element: UpdatedNotifications,
        handle: { label: "Notifications", icon: Bell },
      },
      {
        path: "orders",
        element: UpdatedOrders,
        handle: { label: "Orders", icon: ShoppingBag },
        children: [
          {
            path: ":orderId",
            element: UpdatedOrderDetail,
            handle: { label: "Order Details" },
          },
        ],
      },
      {
        path: "event-library",
        element: UpdatedEventLibrary,
        handle: { label: "Event Library", icon: Calendar },
      },
      {
        path: "services",
        element: UpdatedMyServices,
        handle: { label: "My Services", icon: Briefcase },
        children: [
          {
            path: "new",
            element: UpdatedServiceEditor,
            handle: { label: "New Service" },
          },
          {
            path: ":serviceId",
            element: UpdatedServiceWorkspace,
            handle: { label: "Service" },
          },
          {
            path: ":serviceId/edit",
            element: UpdatedServiceEditor,
            handle: { label: "Edit Service" },
          },
          {
            path: ":serviceId/timelines",
            element: UpdatedServiceTimelines,
            handle: { label: "Timelines" },
          },
          {
            path: ":serviceId/timelines/:timelineId",
            element: UpdatedTimelineWorkspace,
            handle: { label: "Timeline" },
          },
        ],
      },
      {
        path: "disputes",
        element: UpdatedDisputes,
        handle: { label: "Disputes", icon: AlertCircle },
      },
      {
        path: "events",
        element: UpdatedMyEvents,
        handle: { label: "Events", icon: Calendar },
      },
      {
        path: "team",
        element: UpdatedTeam,
        handle: { label: "Team", icon: Users },
      },
      {
        path: "clients",
        element: TeamRedirect,
        handle: { label: "Team", icon: Users },
      },
      {
        path: "finance",
        element: UpdatedFinance,
        handle: { label: "Finance", icon: Wallet },
      },
      {
        path: "profile",
        element: UpdatedProfile,
        handle: { label: "Profile", icon: UserCircle },
      },
      {
        path: "verification",
        element: UpdatedVerification,
        handle: { label: "Verification Centre", icon: ShieldCheck },
      },
      {
        path: "settings",
        element: UpdatedSettings,
        handle: { label: "Settings", icon: Settings },
      },
      {
        path: "guide",
        element: UpdatedGuide,
        handle: { label: "Guide", icon: BookOpen },
      },
      {
        path: "report",
        element: ProviderReportProblem,
        handle: { label: "Report a problem", icon: Flag },
      },
    ]
  },
  // Affiliate portal (ADR 0014 D4). Shares the /dashboard URL with the other
  // shells; role-based route filtering keeps the trees separate. Minimal
  // Operate-mode surface: Overview, Commissions, Payouts, Guide.
  {
    path: "/dashboard",
    element: UpdatedDashboardLayout,
    handle: { label: "Dashboard", icon: LayoutDashboard },
    roles: ["affiliate"],
    children: [
      {
        path: "",
        element: AffiliateOverview,
        handle: { label: "Overview", icon: LayoutDashboard },
        roles: ["affiliate"],
      },
      {
        path: "referrals",
        element: AffiliateReferrals,
        handle: { label: "Referrals", icon: Users },
        roles: ["affiliate"],
      },
      {
        path: "commissions",
        element: AffiliateCommissions,
        handle: { label: "Commissions", icon: Wallet },
        roles: ["affiliate"],
      },
      {
        path: "payouts",
        element: AffiliatePayouts,
        handle: { label: "Payouts", icon: Wallet },
        roles: ["affiliate"],
      },
      {
        path: "guide",
        element: AffiliateGuide,
        handle: { label: "Guide", icon: BookOpen },
        roles: ["affiliate"],
      },
    ],
  },
  // Employer portal (ADR 0015). Shares the /dashboard URL with the other
  // shells; role-based route filtering keeps the trees separate. Invite-only
  // hiring: overview, job posts, candidate search (opted-in clients only),
  // introductions pipeline, messages, team (root only) and company profile.
  {
    path: "/dashboard",
    element: UpdatedDashboardLayout,
    handle: { label: "Dashboard", icon: LayoutDashboard },
    roles: ["employer_root", "employer_rep"],
    children: [
      {
        path: "",
        element: EmployerOverview,
        handle: { label: "Overview", icon: LayoutDashboard },
        roles: ["employer_root", "employer_rep"],
      },
      {
        path: "job-posts",
        element: EmployerJobPosts,
        handle: { label: "Job posts", icon: Briefcase },
        roles: ["employer_root", "employer_rep"],
        children: [
          {
            path: "new",
            element: EmployerJobPostEditor,
            handle: { label: "New job post" },
            roles: ["employer_root", "employer_rep"],
          },
          {
            path: ":id/edit",
            element: EmployerJobPostEditor,
            handle: { label: "Edit job post" },
            roles: ["employer_root", "employer_rep"],
          },
        ],
      },
      {
        path: "candidates",
        element: EmployerCandidateSearch,
        handle: { label: "Candidate search", icon: Users },
        roles: ["employer_root", "employer_rep"],
        children: [
          {
            path: ":id",
            element: EmployerCandidateProfile,
            handle: { label: "Candidate" },
            roles: ["employer_root", "employer_rep"],
          },
        ],
      },
      {
        path: "introductions",
        element: EmployerIntroductions,
        handle: { label: "Introductions", icon: ListChecks },
        roles: ["employer_root", "employer_rep"],
      },
      {
        path: "messages",
        element: UpdatedMessages,
        handle: { label: "Messages", icon: MessageSquare },
        roles: ["employer_root", "employer_rep"],
      },
      {
        path: "notifications",
        element: UpdatedNotifications,
        handle: { label: "Notifications", icon: Bell },
        roles: ["employer_root", "employer_rep"],
      },
      {
        path: "team",
        element: EmployerTeam,
        handle: { label: "Team", icon: Users },
        roles: ["employer_root"],
      },
      {
        path: "profile",
        element: EmployerProfile,
        handle: { label: "Company profile", icon: UserCircle },
        roles: ["employer_root", "employer_rep"],
      },
      {
        path: "report",
        element: ProviderReportProblem,
        handle: { label: "Report a problem", icon: Flag },
        roles: ["employer_root", "employer_rep"],
      },
    ],
  },
];
