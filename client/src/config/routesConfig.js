import { lazy } from "react";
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
} from "lucide-react";

// Updated Dashboard
const UpdatedDashboardLayout = lazy(() => import("../features/updatedDashboard/UpdatedDashboardLayout"));
const UpdatedDashboard = lazy(() => import("../features/updatedDashboard/pages/Dashboard"));
const UpdatedMessages = lazy(() => import("../features/updatedDashboard/pages/Messages"));
const UpdatedNotifications = lazy(() => import("../features/updatedDashboard/pages/SPNotifications"));
const UpdatedOrders = lazy(() => import("../features/updatedDashboard/pages/Orders"));
const UpdatedMyServices = lazy(() => import("../features/updatedDashboard/pages/MyServices"));
const UpdatedMyEvents = lazy(() => import("../features/updatedDashboard/pages/MyEvents"));
const UpdatedClients = lazy(() => import("../features/updatedDashboard/pages/Clients"));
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
const IndividualSignupPage = lazy(() => import("../features/auth/pages/IndividualSignupPage"));
const ProviderSignupPage = lazy(() => import("../features/auth/pages/ProviderSignupPage"));
const ForgotPasswordPage = lazy(
  () => import("../features/auth/pages/ForgotPasswordPage"),
);
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));
const JoinPage = lazy(() => import("../pages/JoinPage"));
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
const AdminNotifications = lazy(
  () => import("../features/Dashboard/tabs/admin/AdminNotifications"),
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

// Service Provider Tabs
const ServiceProviderGeneral = lazy(
  () =>
    import("../features/Dashboard/tabs/serviceProvider/ServiceProviderGeneral"),
);
const ServiceProviderServices = lazy(
  () =>
    import("../features/Dashboard/tabs/serviceProvider/ServiceProviderServices"),
);
const ServiceProviderFinance = lazy(
  () =>
    import("../features/Dashboard/tabs/serviceProvider/ServiceProviderFinance"),
);
const SPCreateService = lazy(
  () => import("../features/Dashboard/tabs/serviceProvider/SPCreateService"),
);
const SPManageTimelines = lazy(
  () => import("../features/Dashboard/tabs/serviceProvider/SPManageTimelines"),
);
const ServiceProviderVariants = lazy(
  () =>
    import("../features/Dashboard/tabs/serviceProvider/ServiceProviderVariants"),
);
const SPDisputes = lazy(
  () => import("../features/Dashboard/tabs/serviceProvider/SPDisputes"),
);
const ProviderVerification = lazy(
  () =>
    import("../features/Dashboard/tabs/serviceProvider/ProviderVerification"),
);
const SPNotifications = lazy(
  () => import("../features/Dashboard/tabs/serviceProvider/SPNotifications"),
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
    path: "/signup/individual",
    element: IndividualSignupPage,
    handle: { label: "Individual Sign Up", icon: UserPlus },
  },
  {
    path: "/signup/provider",
    element: ProviderSignupPage,
    handle: { label: "Provider Sign Up", icon: UserPlus },
  },
  {
    path: "/forgot-password",
    element: ForgotPasswordPage,
    handle: { label: "Forgot Password", icon: Key },
  },
  {
    path: "/join/:code",
    element: JoinPage,
    handle: { label: "Provider Invite" },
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
        handle: { label: "Report a Problem", icon: Flag },
        roles: ["client"],
      },

      // Service Provider Routes
      {
        path: "",
        element: ServiceProviderGeneral,
        handle: { label: "General", icon: LayoutDashboard },
        roles: ["service_provider_root", "service_provider_rep"],
      },
      {
        path: "services",
        element: ServiceProviderServices,
        handle: { label: "Services", icon: Briefcase },
        roles: ["service_provider_root", "service_provider_rep"],
        children: [
          {
            path: "service",
            element: ServiceProviderServices,
            handle: { label: "Manage Service" },
          },
          {
            path: "variants",
            element: ServiceProviderVariants,
            handle: { label: "Manage Variants" },
          },
          {
            path: "timelines",
            element: SPManageTimelines,
            handle: { label: "Manage Timelines" },
          },
          {
            path: "create",
            element: SPCreateService,
            handle: { label: "Create New Service" },
          },
        ],
      },
      {
        path: "notifications",
        element: SPNotifications,
        handle: { label: "Notifications", icon: MessageSquare },
        roles: ["service_provider_root", "service_provider_rep"],
      },
      {
        path: "finance",
        element: ServiceProviderFinance,
        handle: { label: "Finance", icon: Wallet },
        roles: ["service_provider_root", "service_provider_rep"],
      },
      {
        path: "disputes",
        element: SPDisputes,
        handle: { label: "Disputes", icon: AlertCircle },
        roles: ["service_provider_root", "service_provider_rep"],
      },
      {
        path: "verification",
        element: ProviderVerification,
        handle: { label: "Verification", icon: ShieldCheck },
        roles: ["service_provider_root", "service_provider_rep"],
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
        handle: { label: "My Events", icon: Calendar },
      },
      {
        path: "clients",
        element: UpdatedClients,
        handle: { label: "Clients", icon: Users },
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
        element: ReportProblem,
        handle: { label: "Report a Problem", icon: Flag },
      },
    ]
  },
];
