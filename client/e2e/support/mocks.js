const now = new Date("2026-11-30T10:00:00.000Z").toISOString();

const mockImage = (fill) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='800'%3E%3Crect width='1200' height='800' fill='%23${fill}'/%3E%3C/svg%3E`;

// jwt-decode only reads the payload; the signature is irrelevant for tests.
const mockToken = (() => {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" }))
    .toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 60 * 60, id: 1 }),
  ).toString("base64url");
  return `${header}.${payload}.test-signature`;
})();

export const clientProfile = {
  id: 2,
  firstName: "Carla",
  lastName: "Client",
  email: "client@example.com",
  role: "client",
  relatedId: null,
  relatedType: "client",
  image: null,
  isVerified: true,
  unReadNotifications: 2,
  favorites: [
    {
      id: 1,
      service: {
        id: "srv_1",
        title: "Relocation package",
        description: "End-to-end relocation support.",
      },
    },
  ],
};

export const providerProfile = {
  id: 7,
  firstName: "Pia",
  lastName: "Provider",
  email: "provider@example.com",
  role: "service_provider_root",
  relatedId: 7,
  relatedType: "ServiceProvider",
  name: "Pia Provider",
  image: null,
  isVerified: true,
  unReadNotifications: 1,
  favorites: [],
};

export const providerRepProfile = {
  ...providerProfile,
  id: 8,
  firstName: "Jonas",
  lastName: "Rep",
  email: "provider.rep@example.com",
  role: "service_provider_rep",
  name: "Jonas Rep",
};

export const adminProfile = {
  id: 9,
  firstName: "Ada",
  lastName: "Admin",
  email: "admin@example.com",
  role: "admin",
  relatedId: null,
  relatedType: "admin",
  image: null,
  isVerified: true,
  unReadNotifications: 0,
  favorites: [],
};

export const superAdminProfile = {
  id: 10,
  firstName: "Sam",
  lastName: "Super",
  email: "super@example.com",
  role: "super_admin",
  relatedId: null,
  relatedType: "admin",
  image: null,
  isVerified: true,
  unReadNotifications: 0,
  favorites: [],
};

export const serviceList = [
  {
    id: "srv_1",
    title: "Relocation package",
    description: "End-to-end relocation support with a verified specialist.",
    image: null,
    serviceProvider: "Pia Provider",
    categoryLabel: "Relocation Services",
    categoryTitle: "relocation-services",
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    rating: 4.8,
    totalReviews: 12,
    type: "oneTime",
    variants: { minPrice: 49, maxPrice: 129 },
  },
  {
    id: "srv_2",
    title: "Visa consultation",
    description: "A focused consultation for your Blue Card application.",
    image: null,
    serviceProvider: "Pia Provider",
    categoryLabel: "Visa & Immigration",
    categoryTitle: "visa-immigration",
    createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    rating: 0,
    totalReviews: 0,
    type: "oneTime",
    variants: { minPrice: 0, maxPrice: 0 },
  },
];

export const serviceDetail = {
  id: "srv_1",
  title: "Relocation package",
  description:
    "End-to-end relocation support: visa guidance, Anmeldung, and housing search.",
  type: "oneTime",
  rating: 4.8,
  totalReviews: 12,
  assets: [
    { url: mockImage("e7e7e7"), mediaType: "image" },
    { url: mockImage("d4d4d4"), mediaType: "image" },
    { url: mockImage("c2c2c2"), mediaType: "image" },
  ],
  category: { id: 1, title: "relocation", label: "Relocation" },
  serviceProvider: {
    id: 7,
    name: "Pia Provider",
    isVerified: true,
    type: "company",
    badges: [
      {
        key: "certified_teacher",
        name: "Certified Teacher",
        kind: "qualification",
        description:
          "Teaching credential for Goethe, TELC, TestDaF or an equivalent exam.",
        icon: "🎓",
      },
      {
        key: "top_rated",
        name: "Top Rated",
        kind: "performance",
        description:
          "Top 10% of the category, 4.5+ rating and 95% on-time delivery.",
        icon: "⚡",
      },
    ],
  },
  variants: [
    { id: "var_1", label: "Basic", price: 49, deliveryTime: 7 },
    { id: "var_2", label: "Premium", price: 129, deliveryTime: 3 },
  ],
  timelines: [],
  sessions: [
    { date: "2027-01-12", start: "09:00", end: "10:30" },
    { date: "2027-01-19", start: "09:00", end: "10:30" },
  ],
  meetingLink: "https://meet.example.com/relocation",
  reviews: [],
};

export const providerPublic = {
  id: 7,
  name: "Pia Provider",
  about: "Verified relocation specialist with ten years of experience.",
  image: null,
  isVerified: true,
  rating: 4.8,
  totalReviews: 12,
  type: "company",
  services: [
    {
      id: "srv_1",
      title: "Relocation package",
      rating: 4.8,
      image: null,
    },
  ],
};

export const clientOrder = {
  orderId: "ord_1",
  serviceId: "srv_1",
  serviceType: "oneTime",
  relatedId: "var_1",
  amount: 49,
  currency: "eur",
  serviceTitle: "Relocation package",
  status: "active",
  createdAt: now,
  updatedAt: now,
  client: null,
  dispute: null,
};

export const providerOrder = {
  ...clientOrder,
  client: { id: "usr_2", name: "Carla Client", email: "client@example.com" },
};

export const providerOrders = [
  providerOrder,
  {
    ...providerOrder,
    orderId: "ord_2",
    status: "completed",
    amount: 49,
    createdAt: "2026-11-12T10:00:00.000Z",
  },
  {
    ...providerOrder,
    orderId: "ord_3",
    status: "pending_completion",
    amount: 49,
    createdAt: "2026-11-20T10:00:00.000Z",
  },
];

export const orderDetail = {
  id: "ord_1",
  orderId: "ord_1",
  serviceId: "srv_1",
  serviceTitle: "Relocation package",
  serviceType: "oneTime",
  relatedId: "var_1",
  related: {
    type: "oneTime",
    id: "var_1",
    label: "Basic",
    price: 49,
    deliveryTime: 7,
  },
  variant: {
    type: "oneTime",
    id: "var_1",
    label: "Basic",
    price: 49,
    deliveryTime: 7,
  },
  timeline: null,
  amount: 49,
  currency: "eur",
  status: "active",
  createdAt: now,
  updatedAt: now,
  provider: { id: 7, name: "Pia Provider", image: null },
  client: null,
  dispute: null,
};

export const pendingCompletionOrder = {
  ...clientOrder,
  orderId: "ord_pending",
  serviceTitle: "Visa consultation",
  amount: 89,
  status: "pending_completion",
};

export const pendingCompletionOrderDetail = {
  ...orderDetail,
  id: "ord_pending",
  orderId: "ord_pending",
  serviceTitle: "Visa consultation",
  amount: 89,
  status: "pending_completion",
};

export const providerOrderDetail = {
  ...orderDetail,
  client: { id: "usr_2", name: "Carla Client", email: "client@example.com" },
};

export const dispute = {
  id: "dsp_1",
  orderId: "ord_1",
  orderStatus: "pending_completion",
  reason: "not_delivered",
  description: "The service has not been delivered yet.",
  status: "open",
  resolution: null,
  createdAt: now,
  updatedAt: now,
  providerResponse: null,
};

const providerParticipant = {
  id: 7,
  name: "Pia Provider",
  email: "provider@example.com",
};
const clientParticipant = {
  id: 2,
  name: "Carla Client",
  email: "client@example.com",
};

export const conversationForClient = {
  id: "conv_1",
  participants: [providerParticipant],
  unread: 1,
  lastMessage: {
    id: "msg_1",
    body: "Hello, I can help with that.",
    senderId: 7,
    timestamp: String(Date.now()),
    seen: false,
  },
  updatedAt: now,
};

export const conversationForProvider = {
  ...conversationForClient,
  participants: [clientParticipant],
};

export const threadForClient = {
  id: "conv_1",
  participants: [providerParticipant],
  conversation: [
    {
      id: "msg_1",
      body: "Hello, I can help with that.",
      senderId: 7,
      timestamp: String(Date.now()),
      seen: true,
    },
  ],
  updatedAt: now,
};

export const threadForProvider = {
  ...threadForClient,
  participants: [clientParticipant],
  conversation: [
    {
      id: "msg_1",
      body: "Hello, can you help?",
      senderId: 2,
      timestamp: String(Date.now()),
      seen: true,
    },
  ],
};

export const event = {
  id: "evt_1",
  title: "Blue Card Q&A",
  description: "A free live session about the Blue Card process.",
  eventDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  startTime: "18:00",
  timezone: "Europe/Berlin",
  registeredCount: 12,
  capacity: 100,
  registrationOpen: true,
  isRecorded: true,
  hostName: "Germany Assist",
  status: "active",
  isOwner: false,
  canManage: false,
};

export const providerOwnedEvent = {
  ...event,
  id: "evt_own",
  title: "Provider Career Clinic",
  description:
    "A provider-hosted clinic covering CV feedback, interview practice and salary negotiation questions for newcomers.",
  hostName: "Pia Provider",
  eventLink: "https://meet.example.com/provider-clinic",
  thumbnail: "https://example.com/thumb.png",
  notes: "Bring your CV.",
  recordingUrl: null,
  isOwner: true,
  canManage: true,
};

export const providerService = {
  id: "srv_1",
  title: "Relocation package",
  description: "End-to-end relocation support.",
  type: "oneTime",
  status: "approved",
  isPaused: false,
  rating: 4.8,
  totalReviews: 12,
  views: 210,
  purchaseCount: 3,
  activeStudents: 2,
  completedCount: 1,
  revenue: 147,
  category: { id: 1, title: "relocation", label: "Relocation" },
  serviceProvider: { id: 7, name: "Pia Provider", isVerified: true },
  reviews: [
    {
      body: "Clear guidance from start to finish.",
      rating: 5,
      user: { id: "usr_2", name: "Carla Client" },
    },
  ],
  variants: [
    {
      id: "var_1",
      label: "Basic",
      price: 49,
      deliveryTime: 7,
      participantCount: 3,
    },
  ],
  timelines: [],
  sessions: [
    { date: "2027-01-12", start: "09:00", end: "10:30" },
    { date: "2027-01-19", start: "09:00", end: "10:30" },
  ],
  meetingLink: "https://meet.example.com/relocation",
};

const timelineOrder = {
  ...providerOrder,
  orderId: "ord_tl_1",
  serviceId: "srv_timeline",
  serviceType: "timeline",
  relatedId: "tl_1",
  serviceTitle: "Scholarship Application Sprint",
  amount: 149,
  status: "active",
  createdAt: "2026-11-18T10:00:00.000Z",
  client: { id: "usr_2", name: "Carla Client", email: "client@example.com" },
};

export const providerTimelineOrders = [
  timelineOrder,
  {
    ...timelineOrder,
    orderId: "ord_tl_2",
    status: "completed",
    createdAt: "2026-11-21T10:00:00.000Z",
    client: { id: "usr_9", name: "Omar Haddad", email: "omar@example.com" },
  },
];

export const providerTimelineService = {
  ...providerService,
  id: "srv_timeline",
  title: "Scholarship Application Sprint",
  description: "A four-week sprint that gets your application ready to submit.",
  type: "timeline",
  purchaseCount: 7,
  activeStudents: 1,
  completedCount: 1,
  revenue: 298,
  views: 96,
  assets: [],
  variants: [],
  timelines: [
    {
      id: "tl_1",
      serviceId: "srv_timeline",
      label: "April Sprint",
      price: 149,
      startDate: "2027-01-04T10:00:00.000Z",
      endDate: "2027-01-31T10:00:00.000Z",
      deadlineDate: "2026-12-20T10:00:00.000Z",
      maxParticipants: 10,
      participantCount: 2,
      isArchived: false,
    },
    {
      id: "tl_2",
      serviceId: "srv_timeline",
      label: "May Sprint",
      price: 149,
      startDate: "2027-02-01T10:00:00.000Z",
      endDate: "2027-02-28T10:00:00.000Z",
      deadlineDate: "2027-01-18T10:00:00.000Z",
      maxParticipants: 10,
      participantCount: 0,
      isArchived: false,
    },
    {
      id: "tl_old",
      serviceId: "srv_timeline",
      label: "October Sprint",
      price: 129,
      startDate: "2026-10-01T10:00:00.000Z",
      endDate: "2026-10-28T10:00:00.000Z",
      deadlineDate: "2026-09-18T10:00:00.000Z",
      maxParticipants: 10,
      participantCount: 5,
      isArchived: true,
    },
  ],
};

export const providerTimelinePosts = [
  {
    id: "post_1",
    description:
      "Welcome to the April Sprint. Read the checklist before our first session.",
    commentsCount: 1,
    createdAt: "2026-11-22T10:00:00.000Z",
    isPinned: false,
    assets: [],
  },
  {
    id: "post_0",
    description:
      "Earlier update: the syllabus and session calendar are now published.",
    commentsCount: 0,
    createdAt: "2026-11-10T10:00:00.000Z",
    isPinned: false,
    assets: [],
  },
];

export const providerTimelineComments = [
  {
    id: "cmt_1",
    commentBody: "How do I prepare for the first session?",
    createdAt: "2026-11-23T09:00:00.000Z",
    isPinned: false,
    assets: [],
    user: {
      id: "usr_2",
      firstName: "Carla",
      lastName: "Client",
      email: "client@example.com",
      role: "client",
    },
  },
];

export const financeSummary = {
  available: 1200,
  escrow: 340,
  monthRevenue: 500,
  totalOrders: 3,
  activeServices: 2,
  openDisputes: 0,
  withdrawals: { requested: 0, processing: 0, paid: 0 },
};

export const adminCall = {
  id: "call_1",
  chatId: "con_1",
  orderId: "ord_1",
  order: { orderId: "ord_1", serviceTitle: "Relocation package" },
  initiatedBy: 2,
  participants: [
    {
      id: 2,
      name: "Carla Client",
      email: "client@example.com",
      role: "client",
      isProvider: false,
      isClient: true,
    },
    {
      id: 7,
      name: "Pia Provider",
      email: "provider@example.com",
      role: "service_provider_root",
      isProvider: true,
      isClient: false,
    },
  ],
  status: "ended",
  startedAt: now,
  endedAt: now,
  durationSeconds: 154,
  recordings: [
    {
      id: "rec_1",
      callId: "call_1",
      userId: 2,
      mimeType: "audio/webm",
      size: 12345,
      durationMs: 154000,
      status: "stored",
      createdAt: now,
      author: { id: 2, name: "Carla Client" },
    },
  ],
  recordingCount: 1,
};

export const adminWithdrawal = {
  id: "wd_1",
  amount: 50,
  amountCents: 5000,
  currency: "eur",
  destination: "Carla Provider · Deutsche Bank · ••••4821",
  status: "requested",
  reference: "WD-TEST1234",
  adminNote: null,
  provider: { id: 7, name: "Pia Provider", email: "provider@example.com" },
  createdAt: now,
  updatedAt: now,
};

const adminVerificationSubmitter = {
  serviceProviderId: 7,
  serviceProvider: {
    id: 7,
    name: "Pia Provider",
    email: "provider@example.com",
    isVerified: true,
  },
  submittedBy: {
    id: "u_7",
    name: "Pia Provider",
    email: "provider@example.com",
  },
};

export const adminVerificationRequests = [
  {
    id: "req_pending_identity",
    type: "identity",
    status: "pending",
    ...adminVerificationSubmitter,
    identityApproved: null,
    adminNote: null,
    assets: [
      {
        id: 9001,
        url: "https://example.com/passport.pdf",
        label: "passport.pdf",
        mediaType: "document",
      },
    ],
  },
  {
    id: "req_pending_category",
    type: "category",
    status: "pending",
    ...adminVerificationSubmitter,
    identityApproved: false,
    relatedId: "cat_1",
    adminNote: null,
    assets: [],
  },
  {
    id: "req_approved_identity",
    type: "identity",
    status: "approved",
    ...adminVerificationSubmitter,
    identityApproved: null,
    adminNote: null,
    assets: [],
  },
  {
    id: "req_admin_request",
    type: "category",
    status: "adminRequest",
    ...adminVerificationSubmitter,
    identityApproved: true,
    relatedId: "cat_1",
    adminNote: "Add a clearer scan",
    assets: [],
  },
  {
    id: "req_rejected_identity",
    type: "identity",
    status: "rejected",
    ...adminVerificationSubmitter,
    identityApproved: null,
    adminNote: "Document expired",
    assets: [],
  },
];

export const changelogPayload = {
  entries: [
    {
      id: "admin-changelog",
      date: "2026-12-14",
      type: "feature",
      title: "See what changed with every deploy",
      summary:
        "Admins and super admins now have a release ledger in the dashboard.",
      highlights: [
        "The new Changelog page lists platform updates newest first.",
        "Every entry links to affected pages, roles and source files.",
      ],
      where: [
        { label: "Changelog in the admin dashboard", to: "/dashboard/changelog" },
      ],
      actors: ["admin", "super_admin"],
      authors: [{ name: "Germany Assist team", url: "https://github.com/Germany-Assist" }],
      sourceLinks: [
        {
          label: "Changelog page",
          href: "https://github.com/Germany-Assist/germany-assist/blob/main/client/src/features/changelog/ChangelogPage.jsx",
        },
      ],
    },
    {
      id: "course-registration-deadline-default",
      date: "2026-12-12",
      type: "feature",
      title: "Course registration deadlines default to the day before",
      summary:
        "Registration deadlines start one day before a scheduled course begins.",
      highlights: [
        "Choosing a start date fills in a sensible registration deadline.",
      ],
      where: [
        { label: "Create a new service", to: "/dashboard/services/new" },
        { label: "Edit an existing service", to: "/dashboard/services/:serviceId/edit" },
      ],
      actors: ["service_provider"],
      authors: [{ name: "Amr Imad", url: "https://github.com/amr-imad" }],
      commit: "0883a1d",
      sourceLinks: [
        {
          label: "Pricing fields",
          href: "https://github.com/Germany-Assist/germany-assist/blob/main/client/src/features/service/creation/steps/PricingFields.jsx",
        },
      ],
    },
    {
      id: "session-calendar-controls",
      date: "2026-12-11",
      type: "improvement",
      title: "Date and time pickers open from the whole field",
      summary: "Scheduling a course is faster with clickable fields and bulk edits.",
      highlights: ["The whole date and time field is clickable."],
      where: [
        { label: "Public service profile", to: "/service/:serviceId" },
      ],
      actors: ["service_provider", "client"],
      authors: [{ name: "Amr Imad", url: "https://github.com/amr-imad" }],
      commit: "242b332",
      sourceLinks: [
        {
          label: "Date and time picker",
          href: "https://github.com/Germany-Assist/germany-assist/blob/main/client/src/components/ui/PickerInput.jsx",
        },
      ],
    },
    {
      id: "provider-order-visibility",
      date: "2026-12-10",
      type: "fix",
      title: "Provider orders stay visible from request to completion",
      summary: "Completed and pending orders remain in the provider order list.",
      highlights: ["Orders no longer disappear between status changes."],
      where: [
        { label: "Provider orders", to: "/dashboard/orders" },
        { label: "Provider order detail", to: "/dashboard/orders/:orderId" },
      ],
      actors: ["service_provider"],
      authors: [{ name: "Amr Imad", url: "https://github.com/amr-imad" }],
      commit: "82c68f7",
      sourceLinks: [
        {
          label: "Order repository",
          href: "https://github.com/Germany-Assist/germany-assist/blob/main/server/src/modules/order/order.repository.js",
        },
      ],
    },
  ],
  repoUrl: "https://github.com/Germany-Assist/germany-assist",
  deployed: {
    commit: "abcdef1234567890abcdef1234567890abcdef12",
    deployedAt: "2026-12-14T10:00:00.000Z",
  },
};

export const settings = {
  language: "en",
  timezone: "Europe/Berlin",
  notificationPreferences: {
    disputeAlerts: true,
    orderUpdates: true,
    payoutNotifications: true,
    verificationReminders: true,
    clientMessages: true,
    performanceReports: false,
  },
  twoFactorEnabled: false,
  twoFactorMethod: "none",
  payoutMethod: { bank: "", iban: "", holder: "" },
};

const profileForRole = (role) =>
  role === "provider_rep"
    ? providerRepProfile
    : role === "provider"
      ? providerProfile
      : role === "super_admin"
        ? superAdminProfile
        : role === "admin"
          ? adminProfile
          : clientProfile;

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

/**
 * Deterministic API mock for browser E2E. Unknown routes return a safe empty
 * envelope so no test ever touches the real backend.
 */
export async function installApiMocks(page, options = {}) {
  const role = options.role || "guest";
  const twoFactor = Boolean(options.twoFactor);
  const profile = profileForRole(role);
  const isProvider = role === "provider" || role === "provider_rep";
  const notificationItems = [
    {
      id: 1,
      message: "Your order was updated.",
      type: "order",
      isRead: false,
      createdAt: now,
      url: "",
      link: "/dashboard/orders/ord_1",
      linkType: "order",
    },
  ];

  const routeList = async (route, list, limit = 20) =>
    json(route, {
      data: list,
      total: list.length,
      totalPages: 1,
      limit,
      page: 1,
      meta: { page: 1, limit, total: list.length, totalPages: 1 },
    });

  const addedTimelinePosts = [];
  const addedTimelineComments = [];
  // Per-install copies so pin/delete tests do not leak into later tests.
  const timelinePosts = providerTimelinePosts.map((post) => ({ ...post }));
  const timelineComments = providerTimelineComments.map((comment) => ({
    ...comment,
  }));

  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, "");
    const method = request.method();

    // Auth bootstrap and session
    if (path === "/auth/refresh-token") {
      const guest = role === "guest" || options.authenticated === false;
      return guest
        ? json(route, { message: "no session" }, 401)
        : json(route, { accessToken: mockToken });
    }
    if (path === "/auth/profile") {
      return role === "guest" ? json(route, { message: "no session" }, 401) : json(route, profile);
    }
    if (path === "/auth/login" && method === "POST") {
      if (twoFactor) {
        return json(route, {
          requires2fa: true,
          challengeToken: "test-challenge",
          email: profile.email,
        });
      }
      return json(route, { user: profile, accessToken: mockToken });
    }
    if (path === "/auth/login/2fa" && method === "POST") {
      return json(route, { user: profile, accessToken: mockToken });
    }
    if (path === "/auth/logout") return json(route, { success: true });

    // Metadata / categories
    if (path === "/meta" || path === "/meta/") {
      return json(route, {
        categories: [
          { id: 1, title: "relocation", label: "Relocation", subcategories: [] },
          { id: 2, title: "visa", label: "Visa", subcategories: [] },
        ],
        serviceProviderTypes: ["freelancer", "company"],
      });
    }
    if (path === "/category") {
      return json(route, {
        data: [
          { id: 1, title: "relocation", label: "Relocation" },
          { id: 2, title: "visa", label: "Visa" },
        ],
      });
    }

    // Public catalogue and profiles
    if (path === "/service" && method === "GET") return routeList(route, serviceList);
    if (path === "/serviceProvider/7") return json(route, providerPublic);
    if (path.startsWith("/serviceProvider/")) {
      return json(route, providerPublic);
    }
    if (path === "/service/srv_1" || path === "/service/1") {
      return json(route, serviceDetail);
    }
    if (/^\/service\/[^/]+$/.test(path) && method === "GET") {
      return json(route, serviceDetail);
    }

    // Events
    if (path === "/events") return routeList(route, [event]);
    if (path === "/events/provider/mine") {
      const statusFilter = url.searchParams.get("status");
      const past = url.searchParams.get("past");
      const today = new Date().toISOString().slice(0, 10);
      let rows = [event, providerOwnedEvent];
      if (past === "true") {
        rows = rows.filter(
          (item) =>
            item.status === "completed" ||
            (item.eventDate && String(item.eventDate).slice(0, 10) < today),
        );
      }
      if (statusFilter && statusFilter !== "all") {
        rows = rows.filter((item) => item.status === statusFilter);
      }
      return json(route, {
        data: rows,
        stats: { active: 2, completed: 0, totalRegistrations: 24 },
        meta: {
          page: 1,
          limit: 12,
          total: rows.length,
          totalPages: 1,
          counts: {
            all: 2,
            active: 2,
            completed: 0,
            cancelled: 0,
            archived: 0,
          },
        },
      });
    }
    if (/^\/events\/provider\/[^/]+$/.test(path) && method === "PUT") {
      const payload = request.postDataJSON() || {};
      return json(route, { ...providerOwnedEvent, ...payload });
    }
    if (/^\/events\/provider\/[^/]+\/status$/.test(path) && method === "PATCH") {
      const payload = request.postDataJSON() || {};
      const statuses = {
        cancel: "cancelled",
        archive: "archived",
        complete: "completed",
        activate: "active",
      };
      return json(route, {
        ...providerOwnedEvent,
        status: statuses[payload.action] || providerOwnedEvent.status,
      });
    }
    if (path.startsWith("/events/") && path.endsWith("/register")) {
      return json(route, { success: true, alreadyRegistered: false, email: profile.email });
    }

    // Client orders and disputes
    if (path === "/order/client/getAll") {
      const search = (url.searchParams.get("search") || "").toLowerCase();
      const statusFilter = url.searchParams.get("status");
      let orders = [clientOrder, pendingCompletionOrder];
      if (statusFilter) {
        orders = orders.filter((order) => order.status === statusFilter);
      }
      if (search) {
        orders = orders.filter(
          (order) =>
            String(order.serviceTitle || "")
              .toLowerCase()
              .includes(search) ||
            String(order.orderId || "").toLowerCase().includes(search),
        );
      }
      return routeList(route, orders);
    }
    if (path === "/order/client/checkIfBought/srv_1") return json(route, []);
    if (/^\/order\/client\/checkIfBought\//.test(path)) return json(route, []);
    if (path === "/order/client/ord_pending") {
      return json(route, pendingCompletionOrderDetail);
    }
    if (path === "/order/client/ord_pending/confirm" && method === "POST") {
      return json(route, { success: true, message: "Delivery confirmed" });
    }
    if (path === "/order/client/ord_1") return json(route, orderDetail);
    if (path === "/dispute" && method === "GET") {
      const statusFilter = url.searchParams.get("status");
      const rows =
        statusFilter && statusFilter !== "all"
          ? [dispute].filter((item) => item.status === statusFilter)
          : [dispute];
      return json(route, {
        data: rows,
        meta: {
          page: 1,
          limit: 20,
          total: rows.length,
          totalPages: 1,
          counts: { all: 1, open: 1, in_review: 0, resolved: 0, cancelled: 0 },
        },
      });
    }
    if (path === "/dispute" && method === "POST") return json(route, { success: true });
    if (path.startsWith("/dispute/") && path.endsWith("/cancel")) {
      return json(route, { success: true });
    }
    if (path.startsWith("/dispute/") && path.endsWith("/in-review")) {
      return json(route, { success: true });
    }
    if (path.startsWith("/dispute/") && path.endsWith("/resolve")) {
      return json(route, {
        success: true,
        refundId: "re_test_123",
        payoutId: null,
      });
    }

    // Provider orders, services, finance, settings, verification
    if (path === "/order/serviceProvider/getAll") {
      const statusFilter = url.searchParams.get("status");
      const serviceFilter = url.searchParams.get("serviceId");
      const relatedFilter = url.searchParams.get("relatedId");
      const base =
        serviceFilter === "srv_timeline" || relatedFilter === "tl_1"
          ? providerTimelineOrders
          : providerOrders;
      const list = statusFilter
        ? base.filter((order) => order.status === statusFilter)
        : base;
      return routeList(route, list, 8);
    }
    if (path === "/order/provider/ord_1") return json(route, providerOrderDetail);
    if (path.startsWith("/order/serviceProvider/close/")) {
      return json(route, { success: true });
    }
    if (path === "/service/provider/services") {
      const statusFilter = url.searchParams.get("status");
      const pausedFilter = url.searchParams.get("isPaused");
      const titleFilter = (url.searchParams.get("title") || "").toLowerCase();
      let rows = [providerService];
      if (statusFilter && statusFilter !== "all") {
        rows = rows.filter((item) => item.status === statusFilter);
      }
      if (pausedFilter === "true") {
        rows = rows.filter((item) => item.isPaused);
      } else if (pausedFilter === "false") {
        rows = rows.filter((item) => !item.isPaused);
      }
      if (titleFilter) {
        rows = rows.filter(
          (item) =>
            String(item.title || "")
              .toLowerCase()
              .includes(titleFilter) ||
            String(item.description || "")
              .toLowerCase()
              .includes(titleFilter),
        );
      }
      const page = Number(url.searchParams.get("page")) || 1;
      const limit = Number(url.searchParams.get("limit")) || 10;
      const totalPages = Math.max(Math.ceil(rows.length / limit), 1);
      return json(route, {
        data: rows,
        page,
        limit,
        total: rows.length,
        totalPages,
        counts: {
          all: 1,
          approved: 1,
          paused: 0,
          draft: 0,
          pending: 0,
          rejected: 0,
          archived: 0,
        },
        meta: { page, limit, total: rows.length, totalPages },
      });
    }
    if (path === "/service/provider/services/srv_1") return json(route, providerService);
    if (path === "/service/provider/services/srv_timeline") {
      return json(route, providerTimelineService);
    }
    if (path === "/service/timeline/provider/view/tl_1") {
      return json(route, {
        success: true,
        id: "tl_1",
        serviceId: "srv_timeline",
        label: "April Sprint",
        price: 149,
        startDate: "2027-01-04T10:00:00.000Z",
        endDate: "2027-01-31T10:00:00.000Z",
        deadlineDate: "2026-12-20T10:00:00.000Z",
        maxParticipants: 10,
        isArchived: false,
        posts: {
          id: "tl_1",
          posts: [...addedTimelinePosts, ...timelinePosts],
        },
        pinnedPosts: { id: "tl_1", posts: [] },
      });
    }
    if (path === "/service/timeline/client/readTimeline/tl_1") {
      return json(route, {
        success: true,
        posts: {
          id: "tl_1",
          serviceId: "srv_timeline",
          label: "April Sprint",
          serviceTitle: "Scholarship Application Sprint",
          startDate: "2027-01-04T10:00:00.000Z",
          endDate: "2027-01-31T10:00:00.000Z",
          provider: { id: "sp_1", name: "Pia Provider", image: null },
          posts: [...addedTimelinePosts, ...timelinePosts],
        },
        pinnedPosts: { id: "tl_1", posts: [] },
      });
    }
    if (path === "/post/createNewPost" && method === "POST") {
      const payload = request.postDataJSON() || {};
      addedTimelinePosts.unshift({
        id: `post_new_${addedTimelinePosts.length + 1}`,
        description: payload.description || "",
        commentsCount: 0,
        createdAt: now,
        isPinned: Boolean(payload.isPinned),
        assets: [],
      });
      return json(route, { success: true }, 201);
    }
    if (path === "/post/comment/getPostComments/post_1") {
      return json(route, [...timelineComments, ...addedTimelineComments]);
    }
    if (path === "/post/comment" && method === "POST") {
      const payload = request.postDataJSON() || {};
      const created = {
        id: `cmt_new_${addedTimelineComments.length + 1}`,
        commentBody: payload.commentBody || "",
        parentId: payload.commentId || undefined,
        createdAt: now,
        isPinned: false,
        assets: [],
        user: {
          id: profile.id,
          firstName: profile.firstName,
          lastName: profile.lastName,
          email: profile.email,
          role: "service_provider_root",
        },
      };
      addedTimelineComments.push(created);
      return json(route, created, 201);
    }
    if (/^\/post\/comment\/[^/]+$/.test(path) && method === "DELETE") {
      const id = path.split("/").pop();
      const index = addedTimelineComments.findIndex((item) => item.id === id);
      if (index >= 0) addedTimelineComments.splice(index, 1);
      const seededIndex = timelineComments.findIndex((item) => item.id === id);
      if (seededIndex >= 0) timelineComments.splice(seededIndex, 1);
      return json(route, { success: true });
    }
    if (/^\/post\/comment\/[^/]+\/pin$/.test(path) && method === "PUT") {
      const id = path.split("/")[3];
      const payload = request.postDataJSON() || {};
      const target = [...timelineComments, ...addedTimelineComments].find(
        (item) => item.id === id,
      );
      if (target) target.isPinned = Boolean(payload.isPinned);
      return json(route, { success: true, isPinned: Boolean(payload.isPinned) });
    }
    if (/^\/post\/[^/]+\/pin$/.test(path) && method === "PUT") {
      const id = path.split("/")[2];
      const payload = request.postDataJSON() || {};
      const target = [...timelinePosts, ...addedTimelinePosts].find(
        (item) => item.id === id,
      );
      if (target) target.isPinned = Boolean(payload.isPinned);
      return json(route, { success: true, isPinned: Boolean(payload.isPinned) });
    }
    if (path === "/payouts/provider/summary") return json(route, financeSummary);
    if (path === "/payouts/provider/transactions") {
      return routeList(route, [
        {
          id: "tx_1",
          service: { title: "Relocation package" },
          client: { name: "Carla Client" },
          orderId: "ord_1",
          date: now,
          gross: 49,
          net: 44.1,
          status: "paid",
        },
      ]);
    }
    if (path === "/clients/provider/link" && method === "GET") {
      return json(route, {
        id: "inv_personal",
        code: "personalcode",
        link: "https://germany-assist.com/join/personalcode",
      });
    }
    if (path === "/clients/provider/link/regenerate" && method === "POST") {
      return json(route, {
        id: "inv_personal",
        code: "personalcode2",
        link: "https://germany-assist.com/join/personalcode2",
      });
    }
    if (path === "/clients/provider/invites" && method === "GET") {
      const statusFilter = url.searchParams.get("status");
      const inviteRows = [
        {
          id: "cinv_1",
          email: "pending.client@example.com",
          status: "pending",
          link: "https://germany-assist.com/join/pendingcode",
          createdAt: now,
        },
      ];
      const rows =
        statusFilter && statusFilter !== "all"
          ? inviteRows.filter((item) => item.status === statusFilter)
          : inviteRows;
      return json(route, {
        data: rows,
        stats: {
          total: 0,
          accepted: 0,
          pending: 1,
          thisMonth: 1,
          revoked: 0,
          all: 1,
        },
        meta: { page: 1, limit: 20, total: rows.length, totalPages: 1 },
      });
    }
    if (
      /^\/clients\/provider\/invites\/[^/]+\/regenerate$/.test(path) &&
      method === "POST"
    ) {
      return json(route, {
        id: "cinv_1",
        email: "pending.client@example.com",
        status: "pending",
        link: "https://germany-assist.com/join/newcode",
        createdAt: now,
      });
    }
    if (/^\/clients\/provider\/invites\/[^/]+$/.test(path) && method === "DELETE") {
      return json(route, { success: true });
    }
    if (path === "/clients/provider/invites" && method === "POST") {
      const payload = request.postDataJSON() || {};
      const emails = Array.isArray(payload.emails) ? payload.emails : [];
      const data = emails.map((email, index) => ({
        id: `inv_${index}`,
        email,
        status: "pending",
        link: `https://germany-assist.com/join/code${index}`,
        isNew: !String(email).startsWith("existing"),
        createdAt: now,
      }));
      const createdCount = data.filter((item) => item.isNew).length;
      return json(
        route,
        {
          data,
          meta: {
            createdCount,
            existingCount: data.length - createdCount,
          },
        },
        201,
      );
    }
    if (
      /^\/service\/timeline\/provider\/createNewTimeline$/.test(path) &&
      method === "POST"
    ) {
      return json(route, { success: true, id: "tl_new" }, 201);
    }
    if (
      /^\/service\/timeline\/provider\/archiveTimeline\/[^/]+$/.test(path) &&
      method === "PUT"
    ) {
      return json(route, { success: true });
    }
    if (path === "/payouts/provider/withdrawals") return routeList(route, []);
    if (path === "/settings/provider") return json(route, settings);
    if (path === "/settings/provider/security") return json(route, settings);
    if (path === "/settings/provider/2fa/setup") {
      return json(route, {
        secret: "JBSWY3DPEHPK3PXP",
        otpauthUrl:
          "otpauth://totp/Germany%20Assist:provider@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Germany%20Assist",
      });
    }
    if (path === "/settings/provider/2fa/enable") {
      return json(route, {
        success: true,
        recoveryCodes: ["AAAA-BBBB", "CCCC-DDDD", "EEEE-FFFF"],
      });
    }
    if (path === "/settings/provider/2fa/disable") {
      return json(route, { success: true });
    }
    if (path === "/verification-requests/provider/profile") {
      return json(route, { success: true, data: [] });
    }
    if (path === "/requests/provider/profile") {
      return json(route, { success: true, data: [] });
    }
    if (path === "/chat/conversations" && method === "GET") {
      return json(route, {
        data: [isProvider ? conversationForProvider : conversationForClient],
      });
    }
    if (/^\/chat\/conversations\/[^/]+$/.test(path) && method === "GET") {
      const base = isProvider ? threadForProvider : threadForClient;
      return json(
        route,
        options.callHistory
          ? {
              ...base,
              conversation: [
                ...base.conversation,
                {
                  id: "msg_call_1",
                  type: "call",
                  body: "",
                  callId: "call_hist_1",
                  callStatus: "ended",
                  durationSeconds: 95,
                  initiatedBy: isProvider ? 2 : 7,
                  senderId: isProvider ? 2 : 7,
                  timestamp: String(Date.now() - 60_000),
                  seen: true,
                },
              ],
            }
          : base,
      );
    }
    if (path.startsWith("/chat/conversations/order/") && method === "POST") {
      const orderId = path.split("/").pop();
      return json(
        route,
        {
          ...(isProvider ? conversationForProvider : conversationForClient),
          context: "order",
          orderId,
          order: {
            orderId,
            serviceTitle: "Relocation package",
            serviceType: "oneTime",
            amount: 49,
            currency: "eur",
            status: "active",
            client: clientParticipant,
            provider: providerParticipant,
          },
        },
        201,
      );
    }
    if (path.startsWith("/chat/conversations/timeline/") && method === "POST") {
      return json(
        route,
        {
          id: "conv_timeline",
          context: "timeline",
          participants: isProvider
            ? [{ ...clientParticipant }]
            : [providerParticipant],
          conversation: [],
          updatedAt: now,
        },
        201,
      );
    }
    if ((path === "/chat/conversations/conv_timeline" || /^\/chat\/conversations\/timeline_conv$/.test(path)) && method === "GET") {
      return json(route, {
        id: "conv_timeline",
        context: "timeline",
        participants: isProvider
          ? [{ ...clientParticipant }, { id: 9, name: "Omar Haddad", email: "omar@example.com", role: "client" }]
          : [providerParticipant],
        conversation: [],
        updatedAt: now,
      });
    }
    if (/^\/chat\/conversations\/[^/]+\/messages$/.test(path) && method === "POST") {
      const contentType = request.headers()["content-type"] || "";
      if (contentType.includes("multipart/form-data")) {
        const raw = request.postData() || "";
        const filenames = [...raw.matchAll(/filename="([^"]+)"/g)].map(
          (match) => match[1],
        );
        const bodyMatch = raw.match(/name="body"\r\n\r\n([\s\S]*?)\r\n--/);
        return json(route, {
          id: `msg_${Date.now()}`,
          body: bodyMatch?.[1] || "",
          senderId: profile.id,
          timestamp: String(Date.now()),
          seen: false,
          attachments: filenames.map((name, index) => ({
            id: `att_${index}`,
            name,
            size: 2048,
            mediaType: name.toLowerCase().endsWith(".png") ? "image" : "document",
            url:
              name.toLowerCase().endsWith(".png")
                ? "data:image/png;base64,iVBORw0KGgo="
                : "data:application/pdf;base64,AA==",
          })),
        });
      }
      const payload = request.postDataJSON() || {};
      return json(route, {
        id: `msg_${Date.now()}`,
        body: payload.body || "",
        senderId: profile.id,
        timestamp: String(Date.now()),
        seen: false,
      });
    }
    if (/^\/chat\/conversations\/[^/]+\/seen$/.test(path)) {
      return json(route, { success: true });
    }
    if (/^\/chat\/conversations\/provider\/[^/]+$/.test(path)) {
      return json(route, isProvider ? conversationForProvider : conversationForClient, 201);
    }
    if (path === "/chat/admin/calls" && method === "GET") {
      return json(route, {
        data: [adminCall],
        total: 1,
        stats: {
          total: 1,
          recorded: 1,
          totalDurationSeconds: 154,
          missed: 0,
        },
      });
    }
    if (/^\/chat\/recordings\/[^/]+\/audio$/.test(path) && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "audio/webm",
        body: Buffer.from("mock-audio"),
      });
    }
    if (/^\/chat\/recordings\/[^/]+\/url$/.test(path) && method === "GET") {
      return json(route, {
        id: "rec_1",
        callId: "call_1",
        mimeType: "audio/webm",
        durationMs: 154000,
        url: "data:audio/webm;base64,AAAA",
      });
    }
    if (
      /^\/chat\/calls\/[^/]+\/recordings$/.test(path) &&
      method === "GET"
    ) {
      return json(route, [
        {
          id: "rec_hist_1",
          callId: "call_hist_1",
          userId: isProvider ? 2 : 7,
          mimeType: "audio/webm",
          size: 4096,
          durationMs: 95000,
          status: "stored",
          createdAt: now,
          author: isProvider ? clientParticipant : providerParticipant,
        },
      ]);
    }

    // Notifications
    if (path === "/notification") {
      const isRead = url.searchParams.get("isRead");
      const list =
        isRead === "false"
          ? notificationItems.filter((item) => !item.isRead)
          : notificationItems;
      return json(route, {
        notifications: list,
        meta: {
          total: list.length,
          pages: 1,
          unread: notificationItems.filter((item) => !item.isRead).length,
        },
      });
    }
    if (path === "/notification/markAllAsRead" && method === "PUT") {
      notificationItems.forEach((item) => {
        item.isRead = true;
      });
      return json(route, { success: true });
    }
    if (path === "/notification/updateRead" && method === "PUT") {
      const payload = request.postDataJSON() || {};
      const ids = (payload.notificationIds || []).map(String);
      const markAs = payload.markAs === "unread" ? false : true;
      notificationItems.forEach((item) => {
        if (ids.includes(String(item.id))) item.isRead = markAs;
      });
      return json(route, { success: true });
    }
    if (path.startsWith("/notification/")) return json(route, { success: true });

    // Admin changelog
    if (path === "/changelog" || path === "/changelog/") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { success: false, message: "Improper Role" }, 403);
      }
      return json(route, { success: true, data: changelogPayload });
    }

    // Admin overview
    if (path === "/dashboard/admin/services") {
      return json(route, { totalServices: 4, pendingServices: 1, approvedServices: 3 });
    }
    if (path === "/dashboard/admin/finance") {
      return json(route, { totalRevenue: 1200, escrow: 340, payouts: 800 });
    }
    if (path === "/order/admin") return routeList(route, [providerOrder]);
    if (path === "/payouts/admin/withdrawals" && method === "GET") {
      return json(route, {
        data: [adminWithdrawal],
        meta: { page: 1, totalPages: 1, total: 1 },
      });
    }
    if (path.startsWith("/payouts/admin/withdrawals/")) {
      return json(route, {
        ...adminWithdrawal,
        status: path.endsWith("/pay")
          ? "paid"
          : path.endsWith("/reject")
            ? "failed"
            : "processing",
      });
    }
    if (path === "/user/admin/all") return routeList(route, [clientProfile]);
    if (
      path === "/requests/admin" ||
      path === "/verification-requests/admin"
    ) {
      const status = url.searchParams.get("status");
      const type = url.searchParams.get("type");
      const counts = adminVerificationRequests.reduce(
        (acc, item) => {
          acc[item.status] += 1;
          return acc;
        },
        { pending: 0, approved: 0, adminRequest: 0, rejected: 0 },
      );
      const matching = adminVerificationRequests.filter(
        (item) =>
          (!status || item.status === status) &&
          (!type || item.type === type),
      );
      return json(route, {
        success: true,
        data: matching,
        meta: {
          page: 1,
          limit: 10,
          total: matching.length,
          totalPages: 1,
          counts,
        },
      });
    }
    if (
      /^\/verification-requests\/[^/]+\/assets\/[^/]+\/download$/.test(path) &&
      method === "GET"
    ) {
      return route.fulfill({
        status: 200,
        headers: {
          "content-type": "application/pdf",
          "content-disposition": 'attachment; filename="passport.pdf"',
        },
        body: "%PDF-1.4 fixture",
      });
    }

    // Reviews
    if (path.startsWith("/review/serviceUser/")) return json(route, null);
    if (path.startsWith("/review/service/")) return routeList(route, []);

    // Safe defaults for anything else
    if (method === "GET") {
      return json(route, { data: [], total: 0, totalPages: 1, page: 1, limit: 20 });
    }
    return json(route, { success: true });
  });
}

export const expectNoHorizontalScroll = async (page) => {
  const result = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  if (result.scrollWidth > result.clientWidth + 1) {
    throw new Error(
      `Horizontal overflow: ${result.scrollWidth}px > ${result.clientWidth}px`,
    );
  }
};
