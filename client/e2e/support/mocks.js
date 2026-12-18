const now = new Date("2026-11-30T10:00:00.000Z").toISOString();

// ISO timestamp `days` before the real current time — used by fixtures whose
// UI renders relative times ("2 days ago") so specs stay boundary-safe.
const isoDaysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString();

const utcDateDaysAgo = (days) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
};

const mockImage = (fill) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='800'%3E%3Crect width='1200' height='800' fill='%23${fill}'/%3E%3C/svg%3E`;

// jwt-decode only reads the payload; the signature is irrelevant for tests.
const buildMockToken = (id = 1) => {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" }))
    .toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 60 * 60, id }),
  ).toString("base64url");
  return `${header}.${payload}.test-signature`;
};

export const clientProfile = {
  id: 2,
  firstName: "Carla",
  lastName: "Client",
  email: "client@example.com",
  role: "client",
  relatedId: null,
  relatedType: "client",
  dob: "1990-01-01T00:00:00.000Z",
  createdAt: "2026-01-15T09:00:00.000Z",
  phoneNumber: "+49 30 1234567",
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
  providerAccess: {
    provider: {
      id: 7,
      name: "Pia Provider",
      type: "company",
      isVerified: true,
    },
    role: "service_provider_root",
    permissions: [
      { action: "access", resource: "financial" },
      { action: "create", resource: "service" },
      { action: "update", resource: "service" },
    ],
    flags: {
      isActive: true,
      isOwner: true,
      isOrganization: true,
      canInviteTeam: true,
      canAccessFinance: true,
    },
  },
};

export const providerRepProfile = {
  ...providerProfile,
  id: 8,
  firstName: "Jonas",
  lastName: "Rep",
  email: "provider.rep@example.com",
  role: "service_provider_rep",
  name: "Jonas Rep",
  providerAccess: {
    provider: {
      id: 7,
      name: "Pia Provider",
      type: "company",
      isVerified: true,
    },
    role: "service_provider_rep",
    permissions: [
      { action: "create", resource: "service" },
      { action: "update", resource: "service" },
    ],
    flags: {
      isActive: true,
      isOwner: false,
      isOrganization: true,
      canInviteTeam: false,
      canAccessFinance: false,
    },
  },
};

export const providerFinanceRepProfile = {
  ...providerRepProfile,
  id: 11,
  firstName: "Fiona",
  lastName: "Finance",
  email: "provider.finance@example.com",
  name: "Fiona Finance",
  providerAccess: {
    provider: {
      id: 7,
      name: "Pia Provider",
      type: "company",
      isVerified: true,
    },
    role: "service_provider_rep",
    permissions: [
      { action: "access", resource: "financial" },
      { action: "create", resource: "service" },
      { action: "update", resource: "service" },
    ],
    flags: {
      isActive: true,
      isOwner: false,
      isOrganization: true,
      canInviteTeam: false,
      canAccessFinance: true,
    },
  },
};

export const adminProfile = {
  id: 9,
  firstName: "Ada",
  lastName: "Admin",
  email: "admin@example.com",
  role: "admin",
  relatedId: null,
  relatedType: "admin",
  dob: "1990-01-01T00:00:00.000Z",
  createdAt: "2026-01-15T09:00:00.000Z",
  identityVerified: true,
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
  dob: "1988-05-12T00:00:00.000Z",
  createdAt: "2026-01-10T09:00:00.000Z",
  identityVerified: true,
  image: null,
  isVerified: true,
  unReadNotifications: 0,
  favorites: [],
};

export const affiliateProfile = {
  id: 11,
  firstName: "Fiona",
  lastName: "Affiliate",
  email: "affiliate@example.com",
  role: "affiliate",
  relatedId: 11,
  relatedType: "Affiliate",
  dob: null,
  createdAt: "2026-11-01T09:00:00.000Z",
  identityVerified: false,
  image: null,
  isVerified: true,
  unReadNotifications: 0,
  favorites: [],
};

// Affiliate portal fixtures (ADR 0014). Amounts are cents.
export const affiliateOverview = {
  profile: {
    referralCode: "refmock1234",
    commissionRate: 0.01,
    status: "active",
    cookieDays: 30,
  },
  referralUrl: "http://localhost:4173/r/refmock1234",
  stats: {
    pendingReviewCents: 500,
    payableCents: 1200,
    paidCents: 3400,
    referralCount: 3,
    completedOrderCount: 2,
    payoutMinimumCents: 5000,
    pendingBalanceCents: 1200,
  },
  recentCommissions: [
    {
      id: 1,
      date: now,
      serviceTitle: "Relocation package",
      orderGrossCents: 10000,
      amountCents: 100,
      currency: "eur",
      status: "pending",
      paidAt: null,
    },
  ],
};

export const affiliateCommissionRows = [
  {
    id: 1,
    date: now,
    serviceTitle: "Relocation package",
    orderGrossCents: 10000,
    amountCents: 100,
    currency: "eur",
    status: "pending",
    paidAt: null,
  },
  {
    id: 2,
    date: now,
    serviceTitle: "Visa consultation",
    orderGrossCents: 20000,
    amountCents: 200,
    currency: "eur",
    status: "paid",
    paidAt: now,
  },
];

// Referrals page fixture (ADR 0018 D1). Rows deliberately carry no client
// identifier — the API never returns one (privacy by design).
export const affiliateReferrals = {
  data: [
    {
      signedUpAt: isoDaysAgo(2),
      orderCount: 2,
      completedOrderCount: 2,
      commissionCents: 300,
      status: "active",
    },
    {
      // 40 days ago renders in the "months ago" branch of the relative-time
      // formatter (weeks branch ends at 34 days) — safely off the boundary.
      signedUpAt: isoDaysAgo(40),
      orderCount: 0,
      completedOrderCount: 0,
      commissionCents: 0,
      status: "signed_up",
    },
  ],
  summary: {
    totalSignups: 2,
    totalOrders: 2,
    totalCompletedOrders: 2,
    conversionRate: 50,
  },
  meta: { page: 1, totalPages: 1, total: 2 },
};

export const affiliateReferralsEmpty = {
  data: [],
  summary: {
    totalSignups: 0,
    totalOrders: 0,
    totalCompletedOrders: 0,
    conversionRate: 0,
  },
  meta: { page: 1, totalPages: 1, total: 0 },
};

export const affiliatePayouts = {
  payoutMethod: null,
  payoutMinimumCents: 5000,
  pendingBalanceCents: 1200,
  batches: [
    {
      id: 1,
      periodMonth: "2026-11",
      amountCents: 3400,
      currency: "eur",
      status: "paid",
      reference: "SEPA-2026-11-001",
      paidAt: now,
      createdAt: now,
    },
  ],
};

export const adminAffiliateRows = [
  {
    id: 11,
    name: "Fiona Affiliate",
    email: "affiliate@example.com",
    referralCode: "refmock1234",
    commissionRate: 0.01,
    status: "active",
    createdAt: now,
    referralCount: 3,
    lifetimeCommissionCents: 4600,
    payableBalanceCents: 1200,
    paidCents: 3400,
  },
];

export const adminAffiliateDetail = {
  ...adminAffiliateRows[0],
  cookieDays: 30,
  payoutMethod: null,
  referrals: [
    {
      id: 2,
      email: "client@example.com",
      name: "Carla Client",
      signedUpAt: now,
      orderCount: 2,
      commissionCents: 300,
    },
  ],
  commissions: affiliateCommissionRows.map((row) => ({
    ...row,
    clientEmail: "client@example.com",
    clientName: "Carla Client",
  })),
  batches: affiliatePayouts.batches,
};

export const adminAffiliateBatches = [
  {
    id: 1,
    periodMonth: "2026-11",
    amountCents: 3400,
    currency: "eur",
    status: "paid",
    reference: "SEPA-2026-11-001",
    paidAt: now,
    createdAt: now,
    adminNote: null,
    affiliateName: "Fiona Affiliate",
    affiliateEmail: "affiliate@example.com",
  },
  {
    id: 2,
    periodMonth: "2026-12",
    amountCents: 6000,
    currency: "eur",
    status: "pending",
    reference: null,
    paidAt: null,
    createdAt: now,
    adminNote: null,
    affiliateName: "Fiona Affiliate",
    affiliateEmail: "affiliate@example.com",
  },
];

export const adminAffiliateInvites = [
  {
    id: 1,
    code: "invitemock1",
    email: "invited@example.com",
    commissionRate: null,
    status: "pending",
    createdAt: now,
    acceptedAt: null,
    affiliateEmail: null,
  },
];

export const serviceList = [
  {
    id: "srv_1",
    title: "Relocation package",
    description: "End-to-end relocation support with a verified specialist.",
    image: null,
    serviceProvider: "Pia Provider",
    serviceProviderId: "prov_1",
    serviceProviderVerified: true,
    serviceProviderType: "company",
    categoryLabel: "Relocation Services",
    categoryTitle: "relocation-services",
    deliveryMode: "online",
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
    serviceProviderId: "prov_1",
    serviceProviderVerified: false,
    serviceProviderType: "company",
    categoryLabel: "Visa & Immigration",
    categoryTitle: "visa-immigration",
    deliveryMode: "online",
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

export const approvedVerificationRequests = [
  {
    id: "req_identity_approved",
    type: "identity",
    status: "approved",
    adminNote: null,
    assets: [],
    createdAt: "2026-11-20T10:00:00.000Z",
    updatedAt: "2026-11-21T10:00:00.000Z",
  },
  {
    id: "req_category_approved",
    type: "category",
    status: "approved",
    relatedId: "1",
    categoryLabel: "Relocation",
    credentialKey: "relocation_experience",
    adminNote: null,
    assets: [],
    createdAt: "2026-11-22T10:00:00.000Z",
    updatedAt: "2026-11-23T10:00:00.000Z",
  },
];

// Provider fixture for first-run onboarding scenarios: verified email,
// unverified identity, no photo/bio, no verification requests, no services.
export const freshFreelancerOptions = {
  role: "provider",
  providerType: "freelancer",
  profile: { isVerified: true },
  providerProfile: {
    type: "freelancer",
    image: null,
    about: "",
    isVerified: false,
  },
  verificationRequests: [],
  providerServices: [],
  settings: {
    twoFactorEnabled: false,
    payoutMethod: { bank: "", iban: "", holder: "" },
  },
};

const futureDeadline = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

export const clientOrder = {
  orderId: "ord_1",
  serviceId: "srv_1",
  serviceType: "oneTime",
  relatedId: "var_1",
  relatedLabel: "Basic",
  amount: 49,
  currency: "eur",
  serviceTitle: "Relocation package",
  status: "active",
  createdAt: now,
  updatedAt: now,
  dueAt: futureDeadline,
  client: null,
  provider: { name: "Pia Provider", image: null, isVerified: true },
  dispute: null,
};

export const providerOrder = {
  ...clientOrder,
  client: { id: "usr_2", name: "Carla Client", email: "client@example.com" },
};

// Provider orders fixture intentionally covers all six order statuses plus an
// active-dispute and a resolved-dispute row. Rows beyond the original ord_1..3
// use non-srv_1 service ids so the service workspace (serviceId=srv_1) still
// sees exactly its three original bookings; count-based specs should derive
// expectations from the filtered fixture instead of hard-coding 3.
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
  {
    ...providerOrder,
    orderId: "ord_pending",
    serviceId: "srv_2",
    relatedId: "var_2",
    serviceTitle: "Visa consultation",
    amount: 89,
    status: "pending_acceptance",
    acceptanceDeadline: futureDeadline,
    dueAt: futureDeadline,
    createdAt: "2026-11-25T10:00:00.000Z",
  },
  {
    ...providerOrder,
    orderId: "ord_cancelled",
    serviceId: "srv_3",
    relatedId: "var_3",
    serviceTitle: "Tax return help",
    amount: 75,
    status: "cancelled",
    cancellationRequestedBy: "client",
    cancellationReason: "Plans changed",
    createdAt: "2026-11-18T10:00:00.000Z",
  },
  {
    ...providerOrder,
    orderId: "ord_refunded",
    serviceId: "srv_4",
    relatedId: "var_4",
    serviceTitle: "Career coaching",
    amount: 99,
    status: "refunded",
    createdAt: "2026-11-15T10:00:00.000Z",
  },
  {
    ...providerOrder,
    orderId: "ord_disputed",
    serviceId: "srv_5",
    relatedId: "var_5",
    serviceTitle: "Contract review",
    amount: 120,
    status: "active",
    createdAt: "2026-11-22T10:00:00.000Z",
    dispute: {
      id: "dsp_provider_active",
      status: "in_review",
      reason: "late_delivery",
      resolution: null,
      resolvedAt: null,
      createdAt: "2026-11-23T10:00:00.000Z",
      updatedAt: "2026-11-24T10:00:00.000Z",
    },
  },
  {
    ...providerOrder,
    orderId: "ord_resolved",
    serviceId: "srv_6",
    relatedId: "var_6",
    serviceTitle: "Anmeldung Express",
    amount: 60,
    status: "completed",
    createdAt: "2026-11-10T10:00:00.000Z",
    dispute: {
      id: "dsp_provider_resolved",
      status: "resolved",
      reason: "poor_quality",
      resolution: "provider_won",
      resolvedAt: "2026-11-16T10:00:00.000Z",
      createdAt: "2026-11-11T10:00:00.000Z",
      updatedAt: "2026-11-16T10:00:00.000Z",
    },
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
  dueAt: futureDeadline,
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
  dueAt: futureDeadline,
  reviewEndsAt: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
};

export const activeDisputeOrder = {
  ...clientOrder,
  orderId: "ord_disputed",
  serviceTitle: "Contract review",
  amount: 120,
  status: "active",
  relatedLabel: "Standard",
  dispute: {
    id: "dsp_active",
    status: "in_review",
    reason: "service_not_delivered",
    resolution: null,
    resolvedAt: null,
    createdAt: now,
    updatedAt: now,
  },
};

export const completedOrder = {
  ...clientOrder,
  orderId: "ord_completed",
  serviceTitle: "Tax return help",
  amount: 75,
  status: "completed",
  dueAt: futureDeadline,
};

export const resolvedDisputeOrder = {
  ...clientOrder,
  orderId: "ord_resolved",
  serviceTitle: "Career coaching",
  amount: 99,
  status: "refunded",
  dispute: {
    id: "dsp_resolved",
    status: "resolved",
    reason: "late_delivery",
    resolution: "buyer_won",
    resolvedAt: now,
    createdAt: now,
    updatedAt: now,
  },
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
  eventDate: "2027-01-20",
  startTime: "18:00",
  endTime: "19:00",
  timezone: "Europe/Berlin",
  registrationDeadline: "2027-01-18",
  registeredCount: 12,
  capacity: 100,
  spotsLeft: 88,
  registrationOpen: true,
  registrationClosedReason: null,
  eventStartAt: "2027-01-20T17:00:00.000Z",
  eventEndAt: "2027-01-20T18:00:00.000Z",
  isRecorded: true,
  recordingUrl: null,
  recordingAvailable: false,
  hostName: "Germany Assist",
  host: {
    id: null,
    name: "Germany Assist",
    image: null,
    isVerified: true,
    type: "platform",
  },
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
  host: {
    id: "prov_7",
    name: "Pia Provider",
    image: null,
    isVerified: true,
    type: "company",
  },
  eventLink: "https://meet.example.com/provider-clinic",
  thumbnail: "https://example.com/thumb.png",
  notes: "Bring your CV.",
  recordingUrl: null,
  isOwner: true,
  canManage: true,
};

export const pastRecordingEvent = {
  id: "evt_recorded",
  title: "Anmeldung Workshop Recording",
  description:
    "A practical workshop covering the Anmeldung appointment, required forms and how to register your address in Germany.",
  eventDate: "2026-11-10",
  startTime: "17:00",
  endTime: "18:00",
  timezone: "Europe/Berlin",
  registrationDeadline: "2026-11-09",
  registeredCount: 55,
  capacity: 60,
  spotsLeft: 5,
  registrationOpen: false,
  registrationClosedReason: "completed",
  isRecorded: true,
  recordingUrl: "https://example.com/recordings/anmeldung.mp4",
  recordingPublishedAt: "2026-11-11T09:00:00.000Z",
  recordingAvailable: true,
  hostName: "Germany Assist",
  host: {
    id: null,
    name: "Germany Assist",
    image: null,
    isVerified: true,
    type: "platform",
  },
  status: "completed",
  isOwner: false,
  canManage: false,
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
      sessions: [
        { date: "2027-01-12", start: "09:00", end: "10:30" },
        { date: "2027-01-19", start: "09:00", end: "10:30" },
      ],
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
  escrowGross: 425,
  monthRevenue: 500,
  totalOrders: 6,
  activeServices: 2,
  openDisputes: 1,
  platformFeeRate: 0.2,
  platformFeePercent: 20,
  pendingEarnings: { count: 2, gross: 425, fee: 85, net: 340 },
  orderBreakdown: {
    all: { count: 9, gross: 2800, fee: 360, net: 1440 },
    pendingEarnings: { count: 2, gross: 425, fee: 85, net: 340 },
    disputedEarnings: { count: 1, gross: 150, fee: 30, net: 120 },
    totalEarnings: { count: 3, gross: 625, fee: 125, net: 500 },
    otherStates: { count: 3, gross: 1200, fee: 40, net: 160 },
    byState: {
      pending_acceptance: { count: 1, gross: 200, fee: 40, net: 160 },
      active: { count: 1, gross: 300, fee: 60, net: 240 },
      pending_completion: { count: 1, gross: 125, fee: 25, net: 100 },
      completed: { count: 3, gross: 625, fee: 125, net: 500 },
      cancelled: { count: 1, gross: 500, fee: 0, net: 0 },
      refunded: { count: 1, gross: 500, fee: 0, net: 0 },
    },
  },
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
  {
    id: "req_pending_badge",
    type: "badge",
    status: "pending",
    ...adminVerificationSubmitter,
    identityApproved: true,
    credentialKey: "teaching_certificate",
    adminNote: null,
    assets: [],
  },
];

export const adminUsers = [
  {
    id: "usr_client_registry",
    firstName: "Carla",
    lastName: "Client",
    email: "client@example.com",
    phoneNumber: "+49 151 11111111",
    role: "client",
    providerType: null,
    relatedId: null,
    relatedType: "client",
    isVerified: true,
    identityVerified: true,
    createdAt: "2026-10-01T09:00:00.000Z",
    image: null,
  },
  {
    id: "usr_unverified_provider",
    firstName: "Pia",
    lastName: "Provider",
    email: "provider@example.com",
    phoneNumber: "+49 151 22222222",
    role: "service_provider_root",
    providerType: "company",
    relatedId: 7,
    relatedType: "ServiceProvider",
    isVerified: false,
    identityVerified: false,
    createdAt: "2026-10-12T09:00:00.000Z",
    image: null,
  },
  {
    id: "usr_freelancer_provider",
    firstName: "Liam",
    lastName: "Freelancer",
    email: "freelancer@example.com",
    phoneNumber: "+49 151 33333333",
    role: "service_provider_root",
    providerType: "freelancer",
    relatedId: 8,
    relatedType: "ServiceProvider",
    isVerified: true,
    identityVerified: true,
    createdAt: "2026-10-10T09:00:00.000Z",
    image: null,
  },
  {
    id: "usr_admin_registry",
    firstName: "Ada",
    lastName: "Admin",
    email: "admin@example.com",
    phoneNumber: null,
    role: "admin",
    providerType: null,
    relatedId: null,
    relatedType: "admin",
    isVerified: true,
    identityVerified: false,
    createdAt: "2026-09-15T09:00:00.000Z",
    image: null,
  },
];

export const adminProviders = [
  {
    id: 7,
    name: "Pia Provider",
    about: "Verified relocation specialist with ten years of experience.",
    image: null,
    isVerified: true,
    totalReviews: 12,
    rating: 4.8,
    type: "company",
    city: "Berlin",
    country: "DE",
  },
  {
    id: 12,
    name: "New Ecole",
    about: "Language school preparing newcomers for German exams.",
    image: null,
    isVerified: false,
    totalReviews: 0,
    rating: 0,
    type: "school",
    city: "Munich",
    country: "DE",
  },
];

export const adminServices = [
  {
    id: "srv_admin_pending",
    title: "Pending Visa Sprint",
    description: "A fast-track visa consultation waiting for admin approval.",
    type: "oneTime",
    status: "pending",
    isPaused: false,
    rejectionReason: null,
    serviceProvider: "Pia Provider",
    categoryLabel: "Visa & Immigration",
    views: 12,
    rating: 0,
    totalReviews: 0,
    assets: [{ url: mockImage("e7e7e7"), mediaType: "image", thumb: false }],
    variants: {
      variants: [
        { id: "var_a1", label: "Basic", price: 79, deliveryTime: 5 },
        { id: "var_a2", label: "Premium", price: 149, deliveryTime: 2 },
      ],
      minPrice: 79,
      maxPrice: 149,
    },
    timelines: undefined,
  },
  {
    id: "srv_admin_approved",
    title: "Approved Relocation Package",
    description: "Live relocation support package with sessions.",
    type: "timeline",
    status: "approved",
    isPaused: false,
    rejectionReason: null,
    serviceProvider: "Pia Provider",
    categoryLabel: "Relocation",
    views: 120,
    rating: 4.8,
    totalReviews: 12,
    assets: [{ url: mockImage("d4d4d4"), mediaType: "image", thumb: false }],
    timelines: {
      timelines: [
        {
          id: "tl_admin_1",
          label: "Spring Cohort",
          price: 199,
          startDate: "2027-03-01T10:00:00.000Z",
          endDate: "2027-03-29T10:00:00.000Z",
        },
      ],
      minPrice: 199,
      maxPrice: 199,
    },
  },
  {
    id: "srv_admin_archived",
    title: "Archived Career Clinic",
    description: "Old career clinic kept for audit and restore testing.",
    type: "oneTime",
    status: "archived",
    isPaused: false,
    rejectionReason: "Superseded listing",
    serviceProvider: "New Ecole",
    categoryLabel: "Career Coaching",
    views: 5,
    rating: 0,
    totalReviews: 0,
    assets: [{ url: mockImage("c2c2c2"), mediaType: "image", thumb: false }],
    variants: {
      variants: [{ id: "var_a3", label: "Clinic", price: 39, deliveryTime: 7 }],
      minPrice: 39,
      maxPrice: 39,
    },
  },
];

export const adminServiceDetail = {
  id: "srv_admin_pending",
  title: "Pending Visa Sprint",
  description:
    "A fast-track visa consultation waiting for admin approval, covering documents, appointments and next steps.",
  type: "oneTime",
  status: "pending",
  views: 12,
  rating: 4.5,
  totalReviews: 3,
  isPaused: false,
  rejectionReason: null,
  category: { id: "cat_2", title: "visa", label: "Visa" },
  subCategory: { id: "sub_2", title: "visa", label: "Visa" },
  serviceProvider: {
    id: 7,
    name: "Pia Provider",
    email: "provider@example.com",
    phoneNumber: "+49 151 22222222",
    isVerified: true,
    type: "company",
    badges: [],
  },
  variants: [
    { id: "var_a1", label: "Basic", price: 79, deliveryTime: 5 },
    { id: "var_a2", label: "Premium", price: 149, deliveryTime: 2 },
  ],
  timelines: [],
  assets: [
    { url: mockImage("e7e7e7"), mediaType: "image" },
  ],
  reviews: [],
  reviewInsights: {
    service: {
      id: "srv_admin_pending",
      totalReviews: 3,
      averageRating: 4.7,
      timeline: [
        { date: utcDateDaysAgo(42), count: 1 },
        { date: utcDateDaysAgo(18), count: 1 },
        { date: utcDateDaysAgo(4), count: 1 },
      ],
    },
    provider: {
      id: 7,
      totalReviews: 18,
      totalApprovedServices: 4,
      totalDisputes: 2,
      categories: [
        {
          categoryId: "cat_2",
          categoryTitle: "visa",
          categoryLabel: "Visa",
          reviewCount: 8,
        },
        {
          categoryId: "cat_1",
          categoryTitle: "relocation",
          categoryLabel: "Relocation",
          reviewCount: 7,
        },
        {
          categoryId: "cat_3",
          categoryTitle: "career",
          categoryLabel: "Career",
          reviewCount: 3,
        },
        {
          categoryId: "cat_4",
          categoryTitle: "language",
          categoryLabel: "Language",
          reviewCount: 0,
        },
      ],
      disputes: [
        {
          id: "dsp_admin_1",
          orderId: "ord_admin_dispute_1",
          serviceId: "srv_admin_approved",
          serviceTitle: "Approved Relocation Package",
          clientName: "Carla Client",
          reason: "poor_quality",
          description: "The session did not match the description.",
          status: "resolved",
          resolution: "buyer_won",
          resolutionNote: "Refund issued after review.",
          createdAt: "2026-11-15T08:00:00.000Z",
          resolvedAt: "2026-11-25T10:00:00.000Z",
        },
        {
          id: "dsp_admin_2",
          orderId: "ord_admin_dispute_2",
          serviceId: "srv_admin_pending",
          serviceTitle: "Pending Visa Sprint",
          clientName: "Carla Client",
          reason: "late_delivery",
          description: "The delivery was later than agreed.",
          status: "open",
          resolution: null,
          resolutionNote: null,
          createdAt: "2026-11-28T08:00:00.000Z",
          resolvedAt: null,
        },
      ],
    },
  },
};

export const adminServiceDetailNoReviews = {
  ...adminServiceDetail,
  id: "srv_admin_pending_empty",
  reviewInsights: {
    service: {
      id: "srv_admin_pending_empty",
      totalReviews: 0,
      averageRating: null,
      timeline: [],
    },
    provider: {
      ...adminServiceDetail.reviewInsights.provider,
      totalDisputes: 0,
      disputes: [],
    },
  },
};

export const adminEvents = [
  {
    id: "evt_admin_active",
    title: "Blue Card Live Q&A",
    description:
      "A free live session walking through the Blue Card process, required documents, and common questions from international candidates preparing to move to Germany.",
    thumbnail: null,
    eventDate: "2027-01-20",
    startTime: "18:00",
    endTime: "19:00",
    timezone: "Europe/Berlin",
    registrationDeadline: "2027-01-18",
    eventLink: "https://meet.google.com/abc-defg-hij",
    capacity: 100,
    registeredCount: 12,
    spotsLeft: 88,
    registrationOpen: true,
    notes: "Bring your questions.",
    price: 0,
    isRecorded: true,
    recordingUrl: null,
    status: "active",
    hostName: "Germany Assist",
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "evt_admin_completed",
    title: "Anmeldung Workshop",
    description:
      "A practical recorded workshop covering the Anmeldung appointment, required forms, and how to register your address after arriving in Germany.",
    thumbnail: null,
    eventDate: "2026-11-10",
    startTime: "17:00",
    endTime: "18:00",
    timezone: "Europe/Berlin",
    registrationDeadline: "2026-11-09",
    eventLink: "https://meet.google.com/completed-room",
    capacity: 60,
    registeredCount: 55,
    spotsLeft: 5,
    registrationOpen: false,
    notes: null,
    price: 0,
    isRecorded: true,
    recordingUrl: null,
    status: "completed",
    hostName: "Germany Assist",
    createdAt: "2026-11-01T09:00:00.000Z",
    updatedAt: "2026-11-11T09:00:00.000Z",
  },
  {
    id: "evt_admin_archived",
    title: "Archived Housing Session",
    description:
      "An older session about housing search that has been archived and can be restored by admins to reopen registration for future attendees.",
    thumbnail: null,
    eventDate: "2026-09-10",
    startTime: "19:00",
    endTime: "20:00",
    timezone: "Europe/Berlin",
    registrationDeadline: "2026-09-09",
    eventLink: "https://meet.google.com/archived-room",
    capacity: 40,
    registeredCount: 20,
    spotsLeft: 20,
    registrationOpen: false,
    notes: null,
    price: 0,
    isRecorded: true,
    recordingUrl: "https://example.com/recording.mp4",
    status: "archived",
    hostName: "Germany Assist",
    createdAt: "2026-09-01T09:00:00.000Z",
    updatedAt: "2026-09-11T09:00:00.000Z",
  },
];

const adminOrderProvider = {
  id: "prov_1",
  name: "Pia Provider",
  image: null,
  isVerified: true,
};

export const adminOrders = [
  {
    ...providerOrder,
    provider: adminOrderProvider,
    payoutId: null,
    payoutStatus: null,
    amountToPay: null,
    payout: null,
  },
  {
    ...providerOrder,
    orderId: "ord_timeline_admin",
    serviceId: "srv_timeline",
    serviceType: "timeline",
    relatedId: "tl_1",
    serviceTitle: "Scholarship Application Sprint",
    amount: 149,
    status: "completed",
    provider: adminOrderProvider,
    payoutId: "po_admin_1",
    payoutStatus: "pending",
    amountToPay: 119.2,
    payout: {
      id: "po_admin_1",
      status: "pending",
      amount: 149,
      amountToPay: 119.2,
      currency: "eur",
      createdAt: "2026-11-23T10:00:00.000Z",
      updatedAt: "2026-11-23T10:00:00.000Z",
    },
  },
  {
    ...providerOrder,
    orderId: "ord_disputed_admin",
    serviceId: "srv_2",
    serviceTitle: "Visa consultation",
    amount: 89,
    status: "pending_completion",
    createdAt: "2026-11-22T10:00:00.000Z",
    provider: adminOrderProvider,
    payoutId: null,
    payoutStatus: null,
    amountToPay: null,
    payout: null,
    dispute: { id: "dsp_1", status: "open" },
  },
];

export const analyticsMockData = {
  overview: {
    northStar: { value: 42, previous: 38, change: 10.5 },
    cards: [
      { key: "visitors", labelKey: "analytics.overview.cards.visitors", value: 1234, previous: 1000, change: 23.4, format: "number" },
      { key: "registrations", labelKey: "analytics.overview.cards.registrations", value: 80, previous: 70, change: 14.3, format: "number" },
      { key: "activatedUsers", labelKey: "analytics.overview.cards.activated", value: 55, previous: 50, change: 10, format: "number" },
      { key: "paidOrders", labelKey: "analytics.overview.cards.paidOrders", value: 25, previous: 20, change: 25, format: "number" },
      { key: "gmv", labelKey: "analytics.overview.cards.gmv", value: 2400, previous: 2100, change: 14.3, format: "money" },
      { key: "netRevenue", labelKey: "analytics.overview.cards.netRevenue", value: 360, previous: 320, change: 12.5, format: "money" },
      { key: "disputeRate", labelKey: "analytics.overview.cards.disputeRate", value: 2.5, previous: 3, change: -16.7, format: "percent", invertDelta: true },
      { key: "verificationBacklog", labelKey: "analytics.overview.cards.backlog", value: 4, previous: 6, change: -33.3, format: "number", invertDelta: true },
    ],
    guardrails: {
      disputeRate: 2.5,
      refundRate: 1.1,
      paymentFailureRate: 0.8,
      medianResponseHours: 3.2,
      backlogAgeHours: 12,
      top10ProviderShare: 48.5,
    },
    deltas: [
      { key: "visitors", labelKey: "analytics.overview.cards.visitors", change: 23.4 },
      { key: "paidOrders", labelKey: "analytics.overview.cards.paidOrders", change: 25 },
    ],
    series: [
      { date: "2026-11-01", visitors: 100, registrations: 5, paidOrders: 2, gmv: 120 },
      { date: "2026-11-02", visitors: 140, registrations: 8, paidOrders: 3, gmv: 260 },
    ],
  },
  traffic: {
    series: [
      { date: "2026-11-01", visitors: 100, sessions: 120, pageviews: 300 },
      { date: "2026-11-02", visitors: 140, sessions: 160, pageviews: 420 },
    ],
    channels: [
      { channel: "organic", visitors: 800, sessions: 920 },
      { channel: "direct", visitors: 434, sessions: 500 },
    ],
    countries: [
      { country: "de", visitors: 500, sessions: 600, share: 40.5 },
      { country: "in", visitors: 300, sessions: 350, share: 24.3 },
    ],
    landingPages: [{ path: "/services", visitors: 300 }],
    devices: [{ device: "mobile", visitors: 700, share: 56.7 }],
    languages: [{ locale: "en", visitors: 900, share: 72.9 }],
  },
  geography: {
    countries: [
      { country: "de", visitors: 500, registrations: 10, paidOrders: 4, gmv: 400 },
    ],
    corridors: [
      { nationality: "in", countryOfResidence: "de", registrations: 15, activated: 8, paidOrders: 3, gmv: 250, conversion: 20 },
    ],
  },
  registrations: {
    totalChange: 8.2,
    series: [
      { date: "2026-11-01", count: 4 },
      { date: "2026-11-02", count: 6 },
    ],
    byRole: [
      { role: "client", count: 60 },
      { role: "service_provider_root", count: 20 },
    ],
    byCountry: [
      { country: "de", count: 30 },
      { country: "in", count: 25 },
    ],
    byNationality: [
      { nationality: "in", count: 28 },
      { nationality: "eg", count: 12 },
    ],
    funnel: {
      signupStarted: 100,
      signupSubmitted: 80,
      emailVerified: 70,
      profileCompleted: 60,
      firstAction: 40,
      firstOrder: 25,
    },
    cohorts: [
      { cohort: "2026-11", size: 20, d7: 40, d30: 25, d90: 10 },
    ],
    timeToValue: { medianHours: 12, p90Hours: 48, medianHoursChange: -5 },
    quality: {
      verifiedPct: 80,
      profileCompletePct: 75,
      duplicateEmails: 1,
      providerRejectionRate: 5,
    },
  },
  marketplace: {
    providers: { total: 12, active: 9, new: 2, churned: 1 },
    listings: { total: 30, live: 20, pending: 6, rejected: 4 },
    approval: { medianHours: 5 },
    acceptance: { rate: 82 },
    fill: { rate: 76 },
    response: { medianHours: 2.5 },
    concentration: [
      { providerId: 7, name: "Pia Provider", share: 45 },
      { providerId: 12, name: "New Ecole", share: 20 },
    ],
    byCategory: [
      { category: "relocation", services: 5, orders: 12, gmv: 600 },
    ],
    byCountry: [{ country: "de", providers: 7, services: 15 }],
  },
  revenue: {
    totals: {
      gmv: 12000,
      netRevenue: 1800,
      takeRate: 15,
      aov: 80,
      paidOrders: 150,
      refunds: 2,
      refundAmount: 120,
      failedPayments: 3,
      escrow: 900,
      payouts: 1500,
    },
    series: [
      { date: "2026-11-01", gmv: 400, orders: 5 },
      { date: "2026-11-02", gmv: 520, orders: 6 },
    ],
    byCategory: [
      { category: "relocation", gmv: 800, orders: 10 },
    ],
    byCountry: [{ country: "de", gmv: 900, orders: 12 }],
    failures: [{ reason: "card_declined", count: 2 }],
  },
  retention: {
    cohorts: [
      {
        cohort: "2026-11",
        size: 20,
        periods: [
          { offset: 7, retained: 12, pct: 60 },
          { offset: 30, retained: 8, pct: 40 },
          { offset: 90, retained: 4, pct: 20 },
        ],
      },
    ],
    providerRetention: [
      {
        cohort: "2026-11",
        size: 10,
        periods: [{ offset: 30, retained: 7, pct: 70 }],
      },
    ],
    repeatRate: 32,
    repeatGmvShare: 40,
  },
  operations: {
    verification: {
      pending: 4,
      approved: 20,
      rejected: 2,
      avgAgeHours: 10,
      passRate: 90.9,
    },
    disputes: {
      open: 2,
      inReview: 1,
      resolved: 12,
      avgResolutionHours: 24,
      refundRate: 8.3,
    },
    reviews: { count: 45, avgRating: 4.7, lowRatings: 2 },
    support: { open: 0, resolved: 0, avgResponseHours: 0 },
  },
  paths: {
    starts: 120,
    completed: 45,
    completionRate: 37.5,
    byPath: [
      { pathId: "nurse-germany-de", starts: 30, completed: 15, completionRate: 50 },
    ],
    steps: [{ stepId: "recognize", completed: 25, dropOff: 5 }],
    byCountry: [{ country: "de", starts: 10, completed: 5 }],
  },
  alerts: {
    alerts: [
      {
        id: "verification_backlog",
        severity: "warning",
        title: "Verification backlog",
        detail: "5 verification requests have been pending for more than 48h.",
        value: 5,
        threshold: 5,
        createdAt: now,
      },
    ],
  },
};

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

// Deterministic support-report fixtures covering every status, several
// reporters and a failed notification. Pass `supportReports: supportReports`
// (or a subset) to installApiMocks to seed reporter history and the admin queue.
export const supportReports = [
  {
    id: "rpt_1",
    reference: "SR-2026-A1B2C3",
    category: "order",
    subject: "Provider has not delivered the session",
    message:
      "The session booked for 12 December did not take place and the provider has not replied.",
    status: "received",
    sourcePath: "/dashboard/orders/ord_1",
    orderId: "ord_1",
    serviceId: "srv_1",
    context: { locale: "en", theme: "light", build: "test-build" },
    internalNote: "",
    reporter: {
      id: 2,
      name: "Carla Client",
      email: "client@example.com",
      role: "client",
    },
    reporterRole: "client",
    providerName: null,
    notificationFailedAt: null,
    resolvedAt: null,
    createdAt: "2026-12-16T09:15:00.000Z",
    updatedAt: "2026-12-16T09:15:00.000Z",
  },
  {
    id: "rpt_2",
    reference: "SR-2026-D4E5F6",
    category: "payment",
    subject: "Payout not showing in finance",
    message:
      "The payout marked as paid is missing from my finance tab and order list.",
    status: "in_review",
    sourcePath: "/dashboard/finance",
    orderId: null,
    serviceId: null,
    context: { locale: "de", theme: "light" },
    internalNote: "Checking the provider payout ledger.",
    reporter: {
      id: 7,
      name: "Pia Provider",
      email: "provider@example.com",
      role: "service_provider_root",
    },
    reporterRole: "service_provider_root",
    providerName: "Pia Provider",
    notificationFailedAt: null,
    resolvedAt: null,
    createdAt: "2026-12-15T14:20:00.000Z",
    updatedAt: "2026-12-16T08:00:00.000Z",
  },
  {
    id: "rpt_3",
    reference: "SR-2026-G7H8I9",
    category: "account",
    subject: "Cannot update my account email",
    message:
      "The profile page will not save my new email address after signing in again.",
    status: "resolved",
    sourcePath: "/dashboard/profile",
    orderId: null,
    serviceId: null,
    context: { locale: "en", theme: "dark" },
    internalNote: "Resolved with the reporter over email.",
    reporter: {
      id: 2,
      name: "Carla Client",
      email: "client@example.com",
      role: "client",
    },
    reporterRole: "client",
    providerName: null,
    notificationFailedAt: null,
    resolvedAt: "2026-12-15T16:00:00.000Z",
    createdAt: "2026-12-14T08:30:00.000Z",
    updatedAt: "2026-12-15T16:00:00.000Z",
  },
  {
    id: "rpt_4",
    reference: "SR-2026-J1K2L3",
    category: "technical",
    subject: "Document upload fails on service editor",
    message:
      "Uploading a PDF cover document stops at the progress bar and never finishes.",
    status: "in_review",
    sourcePath: "/dashboard/services/srv_1",
    orderId: null,
    serviceId: "srv_1",
    context: { locale: "en", theme: "dark", build: "test-build" },
    internalNote: "",
    reporter: {
      id: 2,
      name: "Carla Client",
      email: "client@example.com",
      role: "client",
    },
    reporterRole: "client",
    providerName: null,
    notificationFailedAt: "2026-12-14T09:00:00.000Z",
    resolvedAt: null,
    createdAt: "2026-12-13T11:05:00.000Z",
    updatedAt: "2026-12-14T09:00:00.000Z",
  },
];

const profileForRole = (role) =>
  role === "provider_rep"
    ? providerRepProfile
    : role === "provider_finance"
      ? providerFinanceRepProfile
      : role === "provider"
        ? providerProfile
        : role === "super_admin"
          ? superAdminProfile
          : role === "admin"
            ? adminProfile
            : role === "affiliate"
              ? affiliateProfile
              : clientProfile;

const TEAM_ROLE_ALIASES = {
  provider: "provider",
  owner: "provider",
  service_provider_root: "provider",
  provider_rep: "provider_rep",
  operations: "provider_rep",
  service_provider_rep: "provider_rep",
  provider_finance: "provider_finance",
  finance: "provider_finance",
  operations_finance: "provider_finance",
};

const json = (route, body, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });

const mockApprovalCoverPresent = (service) =>
  Array.isArray(service?.assets) &&
  service.assets.some(
    (asset) =>
      asset &&
      asset.thumb !== true &&
      String(asset.mediaType || "").toLowerCase() === "image",
  );

const mockLowQualityText = (value) => {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (text.length < 20 && /[.!?]/.test(text) === false) return true;
  if (text.length < 20) return true;
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length < 4) return true;
  const lower = text.toLowerCase();
  if (/\b(lorem ipsum|placeholder|this is a test|test service|testing service)\b/i.test(lower)) {
    return true;
  }
  const placeholder = new Set([
    "test", "testing", "asdf", "qwerty", "asdfghjkl", "lorem", "ipsum",
    "placeholder", "dummy", "untitled", "sdsd", "fdfd", "abcde", "xxxx", "xxx",
  ]);
  const tokens = lower.split(/[^a-z0-9]+/).filter(Boolean);
  if (tokens.length === 1 && placeholder.has(tokens[0])) return true;
  if (tokens.some((token) => placeholder.has(token) && token !== "test" && token !== "testing")) {
    return true;
  }
  for (const token of tokens) {
    if (token.length >= 10) {
      for (let unit = 1; unit <= Math.min(8, Math.floor(token.length / 3)); unit += 1) {
        if (token.length % unit === 0 && token.slice(0, unit).repeat(token.length / unit) === token) {
          return true;
        }
      }
    }
    if (token.length >= 8 && new Set(token).size / token.length < 0.25) return true;
    if (/([a-z0-9])\1{5,}/.test(token)) return true;
  }
  return false;
};

const mockApprovalProblems = (service) => {
  const problems = [];
  if (!mockApprovalCoverPresent(service)) {
    problems.push("A cover image is required before approval.");
  }
  const title = String(service?.title || "").replace(/\s+/g, " ").trim();
  const description = String(service?.description || "").replace(/\s+/g, " ").trim();
  const titleWords = title.toLowerCase().split(/\s+/).filter(Boolean);
  const titleBad =
    title.length < 3 ||
    titleWords.length === 0 ||
    (titleWords.length === 1 &&
      new Set(["test", "testing", "asdf", "qwerty", "lorem", "ipsum", "placeholder", "dummy"]).has(titleWords[0]));
  if (titleBad || mockLowQualityText(description)) {
    problems.push(
      "The title or description looks like placeholder or repeated text. Ask the provider to rewrite it before approval.",
    );
  }
  return problems;
};

/**
 * Deterministic API mock for browser E2E. Unknown routes return a safe empty
 * envelope so no test ever touches the real backend.
 */
export async function installApiMocks(page, options = {}) {
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const role = options.teamRole
    ? TEAM_ROLE_ALIASES[options.teamRole] || options.role || "guest"
    : options.role || "guest";
  // Signed-in dashboard/portal specs assume a returning visitor who has
  // already answered the consent prompt. Guest specs can opt out with
  // `consent: "undecided"` to exercise the first-visit banner.
  if (role !== "guest" && options.consent !== "undecided") {
    await page.addInitScript(() => {
      try {
        localStorage.setItem(
          "ga:analytics:consent:v1",
          JSON.stringify({ analytics: false, marketing: false, version: "1" }),
        );
      } catch {
        // Storage may be unavailable; consent defaults remain untouched.
      }
    });
  }
  const twoFactor = Boolean(options.twoFactor);
  const adminTwoFactorState = {
    enabled: Boolean(options.adminTwoFactor),
    method: options.adminTwoFactor ? "authenticator" : "none",
  };
  const profile = clone(profileForRole(role));
  const isProvider = ["provider", "provider_rep", "provider_finance"].includes(
    role,
  );
  if (isProvider && profile.providerAccess) {
    const providerType =
      options.providerType ||
      profile.providerAccess.provider?.type ||
      "company";
    profile.providerAccess.provider.type = providerType;
    if (providerType === "freelancer") {
      profile.providerAccess.flags.isOrganization = false;
      profile.providerAccess.flags.canInviteTeam = false;
    }
    if (options.providerAccess) {
      const override = options.providerAccess;
      const directFlags = {};
      [
        "isActive",
        "isOwner",
        "isOrganization",
        "canInviteTeam",
        "canAccessFinance",
      ].forEach((key) => {
        if (typeof override[key] === "boolean") directFlags[key] = override[key];
      });
      profile.providerAccess = {
        ...profile.providerAccess,
        ...(override.role ? { role: override.role } : {}),
        ...(override.permissions
          ? { permissions: clone(override.permissions) }
          : {}),
        provider: {
          ...profile.providerAccess.provider,
          ...(override.provider ? clone(override.provider) : {}),
        },
        flags: {
          ...profile.providerAccess.flags,
          ...directFlags,
          ...(override.flags ? clone(override.flags) : {}),
        },
      };
    }
  }
  if (options.profile && typeof options.profile === "object") {
    const profileOverride = clone(options.profile);
    if (profileOverride.providerAccess && profile.providerAccess) {
      profile.providerAccess = {
        ...profile.providerAccess,
        ...profileOverride.providerAccess,
        provider: {
          ...profile.providerAccess.provider,
          ...(profileOverride.providerAccess.provider || {}),
        },
        flags: {
          ...profile.providerAccess.flags,
          ...(profileOverride.providerAccess.flags || {}),
        },
      };
      delete profileOverride.providerAccess;
    }
    Object.assign(profile, profileOverride);
  }
  const sessionToken = buildMockToken(profile.id);
  const notificationItems = options.notifications
    ? options.notifications.map((item) => ({ ...item }))
    : [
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

  const notificationIsVisibleForRole = (item) => {
    if (role === "admin") {
      const tag = String(item?.tag || "").trim().toLowerCase();
      if (tag === "analytics_alert" || tag === "analytics_digest") return false;
    }
    return true;
  };
  const visibleNotificationItems = () =>
    notificationItems.filter(notificationIsVisibleForRole);
  const notificationCategoryOf = (item) => {
    const raw = String(item?.category || "").trim().toLowerCase();
    if (["orders", "finance", "verification", "system"].includes(raw)) {
      return raw;
    }
    if (raw) return raw;
    const metadata =
      item?.metadata && typeof item.metadata === "object" ? item.metadata : {};
    const text = [item?.title, item?.message, item?.url]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (/(verif|identity|kyc|credential|document)/.test(text)) {
      return "verification";
    }
    if (
      /(dispute|order|service|delivery|deadline|accept|cancel|booking)/.test(
        text,
      ) ||
      metadata.orderId ||
      metadata.serviceId
    ) {
      return "orders";
    }
    if (
      /(payout|withdraw|refund|wallet|earning|funds|invoice|balance|payment)/.test(
        text,
      )
    ) {
      return "finance";
    }
    if (raw === "account") return "account";
    if (/account-deletion|account_deletion/.test(text)) return "account";
    const linkType = String(item?.linkType || "").trim().toLowerCase();
    if (linkType === "finance") return "finance";
    if (linkType === "verification") return "verification";
    if (linkType === "order" || linkType === "service") return "orders";
    return "system";
  };
  const notificationIsUrgent = (item) => {
    if (typeof item?.isUrgent === "boolean") return item.isUrgent;
    const text = [item?.title, item?.message, item?.url]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return (
      item?.type === "alert" ||
      /(dispute|urgent|overdue|late delivery|deadline|security|new login|wants to work)/.test(
        text,
      )
    );
  };
  const parseNotificationCategoryQuery = (categoryQuery, urgentQuery) => {
    let wantsUrgent;
    if (typeof urgentQuery === "string") {
      const normalized = urgentQuery.trim().toLowerCase();
      if (normalized === "true") wantsUrgent = true;
      else if (normalized === "false") wantsUrgent = false;
    } else if (typeof urgentQuery === "boolean") {
      wantsUrgent = urgentQuery;
    }
    const categories = [];
    if (typeof categoryQuery === "string" && categoryQuery.trim()) {
      for (const raw of categoryQuery.split(",")) {
        const token = raw.trim().toLowerCase();
        if (!token) continue;
        if (token === "urgent") {
          wantsUrgent = true;
          continue;
        }
        if (
          ["orders", "finance", "verification", "system", "account"].includes(
            token,
          ) &&
          !categories.includes(token)
        ) {
          categories.push(token);
        }
      }
    }
    return {
      categories,
      isUrgent: wantsUrgent === undefined ? null : wantsUrgent,
    };
  };
  const parseNotificationDate = (value) => {
    if (!value) return null;
    const date = new Date(value);
    const time = date.getTime();
    return Number.isNaN(time) ? null : time;
  };
  const notificationCounts = () => {
    const visible = visibleNotificationItems();
    const categories = {
      all: visible.length,
      urgent: 0,
      orders: 0,
      finance: 0,
      verification: 0,
      system: 0,
      account: 0,
    };
    let unread = 0;
    visible.forEach((item) => {
      if (!item.isRead) unread += 1;
      if (notificationIsUrgent(item)) categories.urgent += 1;
      const category = notificationCategoryOf(item);
      if (Object.prototype.hasOwnProperty.call(categories, category)) {
        categories[category] += 1;
      }
    });
    return { unread, categories };
  };
  const providerSettingsState = (() => {
    const override =
      options.settings && typeof options.settings === "object"
        ? clone(options.settings)
        : {};
    return {
      ...settings,
      ...override,
      notificationPreferences: {
        ...settings.notificationPreferences,
        ...(override.notificationPreferences || {}),
      },
      payoutMethod: {
        ...settings.payoutMethod,
        ...(override.payoutMethod || {}),
      },
    };
  })();

  const routeList = async (route, list, limit = 20) =>
    json(route, {
      data: list,
      total: list.length,
      totalPages: 1,
      limit,
      page: 1,
      meta: { page: 1, limit, total: list.length, totalPages: 1 },
    });

  // In-memory support reports so POSTs from the composer show up immediately in
  // reporter history and the admin queue. Empty by default to keep unrelated
  // pages quiet; tests can seed fixtures or custom rows.
  const isAdminRole = ["admin", "super_admin"].includes(role);
  const supportEmail = options.supportEmail ?? "support@germany-assist.com";
  const normalizeSupportReport = (raw) => {
    const reporter = raw.reporter || {};
    return {
      id: raw.id,
      reference: raw.reference,
      category: raw.category || "other",
      subject: raw.subject || "",
      message: raw.message || "",
      status: raw.status || "received",
      sourcePath: raw.sourcePath ?? null,
      orderId: raw.orderId ?? null,
      serviceId: raw.serviceId ?? null,
      context: raw.context ?? null,
      internalNote: raw.internalNote || "",
      reporter: {
        id: reporter.id ?? null,
        name: reporter.name || reporter.email || "Unknown reporter",
        email: reporter.email || "",
        role: reporter.role || raw.reporterRole || "client",
      },
      reporterRole: raw.reporterRole || reporter.role || "client",
      providerName: raw.providerName ?? null,
      notificationFailedAt: raw.notificationFailedAt ?? null,
      resolvedAt: raw.resolvedAt ?? null,
      createdAt: raw.createdAt || now,
      updatedAt: raw.updatedAt || raw.createdAt || now,
    };
  };
  const seededSupportReports =
    options.supportReports === true
      ? clone(supportReports)
      : Array.isArray(options.supportReports)
        ? clone(options.supportReports)
        : [];
  const supportReportsData = seededSupportReports.map(normalizeSupportReport);
  const supportReporter = {
    id: profile.id ?? null,
    name:
      [profile.firstName, profile.lastName].filter(Boolean).join(" ").trim() ||
      profile.name ||
      profile.email ||
      "Unknown reporter",
    email: profile.email || "",
    role: profile.role || "client",
  };
  const providerNameForProfile = isProvider
    ? profile.providerAccess?.provider?.name || profile.name || null
    : null;
  let supportReportSeq = 0;
  let supportIdSeq = 0;
  const supportReference = () =>
    `SR-2026-TEST${String(supportReportSeq).padStart(2, "0")}`;
  const supportReportFull = (report) => ({
    id: report.id,
    reference: report.reference,
    category: report.category,
    subject: report.subject,
    message: report.message,
    status: report.status,
    sourcePath: report.sourcePath,
    orderId: report.orderId,
    serviceId: report.serviceId,
    context: report.context,
    internalNote: report.internalNote,
    reporter: { ...report.reporter },
    providerName: report.providerName,
    reporterRole: report.reporterRole,
    notificationFailedAt: report.notificationFailedAt,
    resolvedAt: report.resolvedAt,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
  });
  const supportReportMine = (report) => ({
    id: report.id,
    reference: report.reference,
    category: report.category,
    subject: report.subject,
    message: report.message,
    status: report.status,
    sourcePath: report.sourcePath,
    orderId: report.orderId,
    serviceId: report.serviceId,
    context: report.context,
    resolvedAt: report.resolvedAt,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
  });
  const supportReportAdminRow = (report) => ({
    id: report.id,
    reference: report.reference,
    category: report.category,
    subject: report.subject,
    status: report.status,
    reporter: { ...report.reporter },
    providerName: report.providerName,
    sourcePath: report.sourcePath,
    orderId: report.orderId,
    serviceId: report.serviceId,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
    resolvedAt: report.resolvedAt,
    notificationFailedAt: report.notificationFailedAt,
  });
  const sortSupportReports = (list) =>
    list.slice().sort((left, right) => {
      const leftTime = new Date(left.createdAt).getTime() || 0;
      const rightTime = new Date(right.createdAt).getTime() || 0;
      return rightTime - leftTime;
    });

  // Account deletion (self-service grace period + admin review).
  const ACCOUNT_DELETION_GRACE_DAYS = 14;
  const ACCOUNT_DELETION_GRACE_HOURS = 336;
  const ACCOUNT_DELETION_GRACE_MS =
    ACCOUNT_DELETION_GRACE_HOURS * 60 * 60 * 1000;
  const ACCOUNT_DELETION_PHRASES = {
    en: "DELETE MY ACCOUNT",
    de: "MEIN KONTO LÖSCHEN",
    ar: "حذف حسابي",
  };
  const ACCOUNT_DELETION_REASONS = [
    "no_longer_needed",
    "privacy_concern",
    "too_expensive",
    "switched_service",
    "other",
  ];
  const ACCOUNT_DELETION_ACTIVE_STATUSES = ["scheduled", "blocked"];
  const accountDeletionLog = Array.isArray(options.accountDeletionLog)
    ? options.accountDeletionLog
    : null;
  const adminAccountDeletionLog = Array.isArray(
    options.adminAccountDeletionLog,
  )
    ? options.adminAccountDeletionLog
    : null;
  const logAccountDeletion = (entry) => {
    if (accountDeletionLog) accountDeletionLog.push(clone(entry));
  };
  const logAdminAccountDeletion = (entry) => {
    if (adminAccountDeletionLog) adminAccountDeletionLog.push(clone(entry));
  };
  const isActiveDeletionRequest = (request) =>
    Boolean(
      request &&
        ACCOUNT_DELETION_ACTIVE_STATUSES.includes(String(request.status || "")),
    );
  const isAdminAccountDeletion = isAdminRole;
  // `authenticated: false` models a logged-out first visit that signs in
  // through the form; once the mock /auth/login succeeds, role-scoped account
  // endpoints must behave as signed in, matching the other route mocks.
  const isSignedInMockUser = role !== "guest";
  const accountDeletionIso = (offsetMs = 0) =>
    new Date(Date.now() + offsetMs).toISOString();
  const normaliseDeletionRequest = (raw, defaults = {}) => {
    if (!raw || typeof raw !== "object") return null;
    const source = clone(raw);
    const requestedAt =
      source.requestedAt || defaults.requestedAt || accountDeletionIso(0);
    const requestedTime = new Date(requestedAt).getTime();
    const scheduledFor =
      source.scheduledFor ||
      defaults.scheduledFor ||
      new Date(
        (Number.isFinite(requestedTime) ? requestedTime : Date.now()) +
          ACCOUNT_DELETION_GRACE_MS,
      ).toISOString();
    const status = source.status || defaults.status || "scheduled";
    const active = ACCOUNT_DELETION_ACTIVE_STATUSES.includes(status);
    const scheduledTime = new Date(scheduledFor).getTime();
    const computedRemaining =
      active && Number.isFinite(scheduledTime)
        ? Math.max(0, scheduledTime - Date.now())
        : 0;
    return {
      ...source,
      id: source.id || defaults.id || "adr_self_1",
      status,
      reasonCategory:
        source.reasonCategory ?? defaults.reasonCategory ?? null,
      reasonText: source.reasonText ?? defaults.reasonText ?? null,
      requestedAt,
      scheduledFor,
      blockedAt: source.blockedAt ?? null,
      blockedReason: source.blockedReason ?? null,
      cancelledAt: source.cancelledAt ?? null,
      cancelledBy: source.cancelledBy ?? null,
      cancelledByAdminId: source.cancelledByAdminId ?? null,
      completedAt: source.completedAt ?? null,
      adminNote: source.adminNote ?? null,
      adminNotes: Array.isArray(source.adminNotes)
        ? clone(source.adminNotes)
        : [],
      reminderSentAt: source.reminderSentAt ?? null,
      timeRemainingMs:
        source.timeRemainingMs !== undefined &&
        source.timeRemainingMs !== null
          ? source.timeRemainingMs
          : computedRemaining,
      createdAt: source.createdAt || requestedAt,
      updatedAt: source.updatedAt || requestedAt,
    };
  };
  let currentDeletionRequest = normaliseDeletionRequest(
    options.accountDeletion,
    { id: "adr_self_1" },
  );
  const defaultPrecheckPayload = () => ({
    eligibility: {
      canRequest: true,
      adminExcluded: false,
      recentAuthLockUntil: null,
    },
    blockers: [],
    availableBalance: 0,
    currency: "eur",
    financeLink: null,
    finalBalanceWithdrawal: {
      eligible: false,
      amount: 0,
      currency: "eur",
      canWithdraw: false,
    },
    currentRequest: null,
    reAuth: {
      requiresPassword: true,
      requiresEmailCode: false,
      requiresTotp: false,
    },
  });
  const configuredAccountDeletionPrecheck = () => {
    const base = defaultPrecheckPayload();
    const raw =
      options.accountDeletionPrecheck &&
      typeof options.accountDeletionPrecheck === "object"
        ? clone(options.accountDeletionPrecheck)
        : {};
    const blockers = Array.isArray(raw.blockers)
      ? clone(raw.blockers)
      : base.blockers;
    const eligibility = {
      ...base.eligibility,
      ...(raw.eligibility && typeof raw.eligibility === "object"
        ? clone(raw.eligibility)
        : {}),
    };
    if (raw.eligibility?.canRequest === undefined) {
      eligibility.canRequest =
        blockers.length === 0 && !eligibility.adminExcluded;
    }
    return {
      ...base,
      ...raw,
      eligibility,
      blockers,
      finalBalanceWithdrawal: {
        ...base.finalBalanceWithdrawal,
        ...(raw.finalBalanceWithdrawal &&
        typeof raw.finalBalanceWithdrawal === "object"
          ? clone(raw.finalBalanceWithdrawal)
          : {}),
      },
      reAuth: {
        ...base.reAuth,
        ...(raw.reAuth && typeof raw.reAuth === "object"
          ? clone(raw.reAuth)
          : {}),
      },
    };
  };
  const currentAccountDeletionPrecheck = () => {
    const configured = configuredAccountDeletionPrecheck();
    return {
      ...configured,
      currentRequest: currentDeletionRequest
        ? clone(currentDeletionRequest)
        : configured.currentRequest ?? null,
    };
  };
  const seedAccountDeletionTime = Date.now();
  const seedDeletionRequestedAt = new Date(
    seedAccountDeletionTime - 2 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const seedDeletionScheduledFor = new Date(
    seedAccountDeletionTime + 12 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const normaliseAdminDeletionRow = (raw, index) => {
    const source = raw && typeof raw === "object" ? clone(raw) : {};
    const id = source.id || `adr_admin_${index + 1}`;
    const baseRequest = normaliseDeletionRequest(
      {
        ...source,
        id,
        requestedAt: source.requestedAt || seedDeletionRequestedAt,
        scheduledFor: source.scheduledFor || seedDeletionScheduledFor,
      },
      { id },
    );
    const user =
      source.user && typeof source.user === "object"
        ? clone(source.user)
        : {
            id: `usr_admin_${index + 1}`,
            name: source.userName || source.email || "Unknown user",
            email: source.email || null,
            role: source.role || "client",
          };
    const blockers = Array.isArray(source.blockers)
      ? clone(source.blockers)
      : [];
    const related =
      source.related && typeof source.related === "object"
        ? clone(source.related)
        : {};
    return {
      ...baseRequest,
      user,
      blockers,
      blockersCount:
        typeof source.blockersCount === "number"
          ? source.blockersCount
          : blockers.length,
      auditHistory: Array.isArray(source.auditHistory)
        ? clone(source.auditHistory)
        : [],
      related: {
        user: related.user ? clone(related.user) : clone(user),
        withdrawals: Array.isArray(related.withdrawals)
          ? clone(related.withdrawals)
          : [],
        orders: Array.isArray(related.orders) ? clone(related.orders) : [],
      },
    };
  };
  const adminAccountDeletionRows = Array.isArray(options.accountDeletionAdmin)
    ? options.accountDeletionAdmin.map((row, index) =>
        normaliseAdminDeletionRow(row, index),
      )
    : [];
  const adminDeletionRemainingMs = (row) => {
    if (!row || row.status !== "scheduled") return 0;
    const target = row.scheduledFor
      ? new Date(row.scheduledFor).getTime()
      : Number.NaN;
    return Number.isFinite(target) ? Math.max(0, target - Date.now()) : 0;
  };
  const adminDeletionRowPayload = (row) => {
    const payload = clone(row);
    payload.timeRemainingMs = adminDeletionRemainingMs(row);
    payload.blockersCount =
      typeof payload.blockersCount === "number" && payload.blockers.length === 0
        ? payload.blockersCount
        : Array.isArray(payload.blockers)
          ? payload.blockers.length
          : 0;
    return payload;
  };
  const findAdminDeletionRow = (rawId) =>
    adminAccountDeletionRows.find(
      (row) => String(row.id) === String(rawId),
    ) || null;

  const addedTimelinePosts = [];
  const addedTimelineComments = [];
  // Per-install copies so pin/delete tests do not leak into later tests.
  const timelinePosts = providerTimelinePosts.map((post) => ({ ...post }));
  const timelineComments = providerTimelineComments.map((comment) => ({
    ...comment,
  }));

  const adminUsersData = clone(adminUsers);
  const adminProvidersData = clone(adminProviders);
  const adminServicesData = clone(adminServices);
  if (Array.isArray(options.extraAdminServices)) {
    adminServicesData.unshift(...clone(options.extraAdminServices));
  }
  const adminEventsData = clone(adminEvents);
  const pastRecordingsData = [clone(pastRecordingEvent)];
  const eventCommentsState = {};
  const registrationsState = {};
  const clientRegistrationsState = [];
  const defaultRegistrations = (eventId) => [
    {
      id: `reg_${eventId}_1`,
      eventId,
      name: "Carla Client",
      email: "client@example.com",
      profession: "Student",
      status: "confirmed",
      createdAt: "2026-12-01T10:00:00.000Z",
      confirmationSentAt: "2026-12-01T10:01:00.000Z",
      reminder24SentAt: "2026-12-19T09:00:00.000Z",
      reminder1SentAt: null,
    },
    {
      id: `reg_${eventId}_2`,
      eventId,
      name: "Omar Haddad",
      email: "omar@example.com",
      profession: "Engineer",
      status: "confirmed",
      createdAt: "2026-12-02T10:00:00.000Z",
      confirmationSentAt: "2026-12-02T10:01:00.000Z",
      reminder24SentAt: null,
      reminder1SentAt: null,
    },
  ];
  const adminOrdersData = clone(adminOrders);
  const adminWithdrawalsData = [clone(adminWithdrawal)];
  const adminDisputesData = [clone(dispute)];
  const verificationData = clone(adminVerificationRequests);
  let adminCreatedCounter = 1;
  let createdServiceCounter = 0;
  let signupSession = null;
  const readSignupField = (raw, name) => {
    const match = raw.match(
      new RegExp(`name="${name}"\\r?\\n\\r?\\n([^\\r\\n]*)`),
    );
    return match ? match[1] : "";
  };
  const buildSignupSession = (path, raw) => {
    const email =
      readSignupField(raw, "email") ||
      (path === "/user/" ? "client@example.com" : "provider@example.com");
    const firstName = readSignupField(raw, "firstName") || "New";
    const lastName = readSignupField(raw, "lastName") || "User";
    const hasGoogleTicket = Boolean(readSignupField(raw, "googleSignupTicket"));
    if (path === "/user/") {
      const nextProfile = clone(clientProfile);
      Object.assign(nextProfile, {
        firstName,
        lastName,
        email,
        role: "client",
        relatedType: "client",
        isVerified: hasGoogleTicket,
      });
      return {
        profile: nextProfile,
        // ADR 0016: password signups receive no session before email
        // verification; only Google signups (verified at creation) do.
        accessToken: hasGoogleTicket ? buildMockToken(2) : null,
      };
    }
    const isCompany = path.includes("/company/");
    const companyName = readSignupField(raw, "companyName") || "Example GmbH";
    const displayName = isCompany ? companyName : `${firstName} ${lastName}`;
    const nextProfile = clone(providerProfile);
    nextProfile.providerAccess = {
      ...nextProfile.providerAccess,
      provider: {
        ...nextProfile.providerAccess.provider,
        name: displayName,
        type: isCompany ? "company" : "freelancer",
        isVerified: false,
      },
    };
    Object.assign(nextProfile, {
      firstName,
      lastName,
      email,
      name: displayName,
      isVerified: hasGoogleTicket,
    });
    return {
      profile: nextProfile,
      accessToken: hasGoogleTicket ? buildMockToken(7) : null,
    };
  };

  // In-memory provider team state so invite/access/remove flows behave
  // deterministically across reloads inside one test.
  const futureIso = (days = 5) =>
    new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  const accessProvider = profile.providerAccess?.provider || {};
  const teamProvider = {
    id: accessProvider.id || profile.relatedId || 7,
    name: accessProvider.name || profile.name || "Pia Provider",
    type: accessProvider.type || options.providerType || "company",
    isVerified: accessProvider.isVerified !== false,
  };
  const isCurrentOwner =
    profile.role === "service_provider_root" ||
    profile.providerAccess?.flags?.isOwner;
  const ownerFirstName = isCurrentOwner ? profile.firstName : "Pia";
  const ownerLastName = isCurrentOwner ? profile.lastName : "Provider";
  const ownerName =
    (isCurrentOwner && profile.name) ||
    [ownerFirstName, ownerLastName].filter(Boolean).join(" ") ||
    "Pia Provider";
  const ownerEmail = isCurrentOwner
    ? profile.email
    : "provider@example.com";
  const ownerMember = {
    id: "mem_owner",
    firstName: ownerFirstName,
    lastName: ownerLastName,
    name: ownerName,
    email: ownerEmail,
    role: "service_provider_root",
    isOwner: true,
    isActive: true,
    accessLevel: "owner",
    financeAccess: true,
    joinedAt: "2026-01-15T09:00:00.000Z",
    deactivatedAt: null,
  };
  const teamMembers = [
    ownerMember,
    {
      id: "mem_jonas",
      firstName: "Jonas",
      lastName: "Rep",
      name: "Jonas Rep",
      email: "jonas.rep@example.com",
      role: "service_provider_rep",
      isOwner: false,
      isActive: true,
      accessLevel: "operations",
      financeAccess: false,
      joinedAt: "2026-09-01T09:00:00.000Z",
      deactivatedAt: null,
    },
  ];
  let teamCounter = 1;
  const teamJoinBase = "https://germany-assist.com/join/team/";
  const teamJoinLink = (token) => `${teamJoinBase}${token}`;
  const publicTeamInvite = (invite, { withLink = false } = {}) => {
    const { _token, ...rest } = invite;
    return withLink ? { ...rest, link: teamJoinLink(_token) } : { ...rest };
  };
  const teamInvites = [
    {
      id: "inv_pending_1",
      email: "pending.staff@example.com",
      accessLevel: "operations",
      status: "pending",
      expiresAt: futureIso(5),
      lastSentAt: now,
      createdAt: now,
      acceptedAt: null,
      invitedBy: { name: ownerName, email: ownerEmail },
      acceptedBy: null,
      _token: "pendingtoken",
    },
  ];
  const expireTeamInvites = () => {
    const timestamp = Date.now();
    teamInvites.forEach((invite) => {
      if (
        invite.status === "pending" &&
        new Date(invite.expiresAt).getTime() <= timestamp
      ) {
        invite.status = "expired";
      }
    });
  };
  const nextTeamInvite = ({ email, accessLevel, existing = null }) => {
    const counter = teamCounter++;
    const invite = existing || {
      id: `inv_${counter}`,
      createdAt: now,
      acceptedAt: null,
      invitedBy: { name: ownerName, email: ownerEmail },
      acceptedBy: null,
    };
    return Object.assign(invite, {
      email,
      accessLevel,
      status: "pending",
      expiresAt: futureIso(7),
      lastSentAt: now,
      _token: `teamtoken_${counter}`,
    });
  };
  const publicJoinProvider = {
    id: teamProvider.id,
    name: teamProvider.name,
    image: null,
    type: teamProvider.type,
    isVerified: Boolean(teamProvider.isVerified),
  };
  const baseJoinInvites = {
    validtoken: {
      email: "new.staff@example.com",
      accessLevel: "operations",
      expiresAt: futureIso(5),
      provider: { ...publicJoinProvider },
      inviter: { name: ownerName },
      accountExists: false,
      accountState: "new",
    },
    inactivetoken: {
      email: "returning.staff@example.com",
      accessLevel: "operations_finance",
      expiresAt: futureIso(5),
      provider: { ...publicJoinProvider },
      inviter: { name: ownerName },
      accountExists: true,
      accountState: "inactive_member",
    },
    conflicttoken: {
      email: "existing.client@example.com",
      accessLevel: "operations",
      expiresAt: futureIso(5),
      provider: { ...publicJoinProvider },
      inviter: { name: ownerName },
      accountExists: true,
      accountState: "conflict",
    },
    membertoken: {
      email: "provider.rep@example.com",
      accessLevel: "operations",
      expiresAt: futureIso(5),
      provider: { ...publicJoinProvider },
      inviter: { name: ownerName },
      accountExists: true,
      accountState: "already_member",
    },
  };
  const resolveJoinInvite = (token) => {
    if (token === "expiredtoken") {
      return {
        status: 410,
        body: { success: false, message: "This invitation has expired" },
      };
    }
    const base = baseJoinInvites[token];
    if (!base) {
      return {
        status: 404,
        body: { success: false, message: "This invitation is not valid" },
      };
    }
    let invite = clone(base);
    const override = options.joinInvite;
    if (override && typeof override === "object") {
      const hasInviteFields = [
        "email",
        "accessLevel",
        "expiresAt",
        "provider",
        "inviter",
        "accountState",
        "accountExists",
      ].some((key) => override[key] !== undefined);
      const selected = override[token] || (hasInviteFields ? override : null);
      if (selected && typeof selected === "object") {
        const { provider, inviter, ...rest } = selected;
        invite = {
          ...invite,
          ...clone(rest),
          provider: { ...invite.provider, ...(provider ? clone(provider) : {}) },
          inviter: inviter ? { ...invite.inviter, ...clone(inviter) } : invite.inviter,
        };
      }
    }
    return { status: 200, body: invite };
  };

  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    // The glob also matches dev-server module URLs such as /src/api/client.js.
    // Only API calls under /api/ belong to these mocks.
    if (url.pathname !== "/api" && !url.pathname.startsWith("/api/")) {
      return route.continue();
    }
    const path = url.pathname.replace(/^\/api/, "");
    const method = request.method();

    // Auth bootstrap and session
    if (path === "/auth/refresh-token") {
      if (signupSession) {
        return json(route, { accessToken: signupSession.accessToken });
      }
      const guest = role === "guest" || options.authenticated === false;
      return guest
        ? json(route, { message: "no session" }, 401)
        : json(route, { accessToken: sessionToken });
    }
    if (path === "/auth/profile") {
      if (signupSession) return json(route, signupSession.profile);
      return role === "guest" ? json(route, { message: "no session" }, 401) : json(route, profile);
    }
    if (path === "/auth/google/signin" && method === "POST") {
      const body = request.postDataJSON() || {};
      if (Array.isArray(options.googleLoginLog)) {
        options.googleLoginLog.push(body);
      }
      if (options.googleLoginError) {
        return json(
          route,
          { success: false, message: options.googleLoginError },
          options.googleLoginErrorStatus || 500,
        );
      }
      if (options.googleExisting) {
        return json(route, { user: profile, accessToken: sessionToken });
      }
      const googleProfile = {
        email: options.googleEmail || "greta.google@example.com",
        firstName: options.googleFirstName || "Greta",
        lastName: options.googleLastName || "Google",
        profilePicture: { url: null },
        ...(options.googleProfile || {}),
      };
      return json(route, {
        needsSignup: true,
        signupTicket: options.googleSignupTicket || "mock-google-signup-ticket",
        profile: googleProfile,
      });
    }
    if (path === "/auth/check-email" && method === "POST") {
      if (options.checkEmailError) {
        return json(route, { message: "Email check failed" }, 500);
      }
      return json(route, { exists: Boolean(options.emailExists) });
    }
    if (path === "/auth/password-reset" && method === "POST") {
      if (Array.isArray(options.passwordResetLog)) {
        options.passwordResetLog.push(request.postDataJSON() || {});
      }
      if (options.passwordResetError) {
        return json(
          route,
          { success: false, message: options.passwordResetError },
          options.passwordResetErrorStatus || 500,
        );
      }
      return json(route, {
        success: true,
        message: "If an account exists for this email, a reset code has been sent.",
      });
    }
    if (path === "/auth/verify-reset-code" && method === "POST") {
      if (Array.isArray(options.verifyResetCodeLog)) {
        options.verifyResetCodeLog.push(request.postDataJSON() || {});
      }
      if (options.verifyResetCodeError) {
        return json(
          route,
          { success: false, message: options.verifyResetCodeError },
          options.verifyResetCodeErrorStatus || 403,
        );
      }
      return json(route, {
        newToken:
          options.resetNewToken || "fedcba9876543210fedcba9876543210",
      });
    }
    if (path === "/auth/password-reset/confirm" && method === "POST") {
      if (Array.isArray(options.resetPasswordConfirmLog)) {
        options.resetPasswordConfirmLog.push(request.postDataJSON() || {});
      }
      if (options.resetPasswordConfirmError) {
        return json(
          route,
          { success: false, message: options.resetPasswordConfirmError },
          options.resetPasswordConfirmErrorStatus || 403,
        );
      }
      return json(route, { success: true });
    }
    if (
      (path === "/user/" ||
        path === "/serviceProvider/freelancer/signup" ||
        path === "/serviceProvider/company/signup") &&
      method === "POST"
    ) {
      const raw = request.postDataBuffer()?.toString("utf8") || request.postData() || "";
      if (Array.isArray(options.signupLog)) {
        options.signupLog.push({
          path,
          raw,
          contentType: request.headers()["content-type"] || "",
        });
      }
      if (options.signupError) {
        return json(
          route,
          { success: false, message: options.signupError },
          options.signupErrorStatus || 500,
        );
      }
      const session = buildSignupSession(path, raw);
      // ADR 0016: password signups return no session before email
      // verification; only Google signups (verified at creation) do.
      signupSession = session.accessToken ? session : null;
      return json(
        route,
        {
          ...(session.accessToken
            ? { accessToken: session.accessToken }
            : {}),
          user: session.profile,
          success: true,
          message: "Account created successfully",
        },
        201,
      );
    }
    if (path === "/auth/verifyAccount" && method === "POST") {
      if (options.verifyError) {
        return json(
          route,
          { success: false, message: options.verifyError },
          options.verifyErrorStatus || 400,
        );
      }
      if (Array.isArray(options.verifyLog)) {
        options.verifyLog.push(request.postDataJSON() || {});
      }
      return json(route, { success: true, message: "Account verified" });
    }
    if (path === "/auth/resendVerificationEmail" && method === "POST") {
      if (Array.isArray(options.resendLog)) {
        options.resendLog.push(request.postDataJSON() || {});
      }
      if (options.resendError) {
        return json(
          route,
          { success: false, message: options.resendError },
          options.resendErrorStatus || 500,
        );
      }
      return json(route, {
        success: true,
        message: "If the email exists, a verification email has been sent",
      });
    }
    if (path === "/auth/changePassword" && method === "PUT") {
      if (Array.isArray(options.changePasswordLog)) {
        options.changePasswordLog.push(request.postDataJSON() || {});
      }
      if (Array.isArray(options.changePasswordValidationErrors)) {
        // Mirrors validateExpress: 422 with message.errors = [{ path, msg }].
        return json(
          route,
          {
            success: false,
            message: { errors: options.changePasswordValidationErrors },
          },
          422,
        );
      }
      if (options.changePasswordError) {
        return json(
          route,
          {
            success: false,
            message: options.changePasswordError,
            ...(options.changePasswordErrorCode
              ? { code: options.changePasswordErrorCode }
              : {}),
          },
          options.changePasswordErrorStatus || 400,
        );
      }
      return json(route, { success: true });
    }
    // First-time password setup for accounts that have no password yet.
    if (path === "/auth/password-setup/code" && method === "POST") {
      if (Array.isArray(options.passwordSetupCodeLog)) {
        options.passwordSetupCodeLog.push(request.postDataJSON() || {});
      }
      if (options.passwordSetupCodeError) {
        return json(
          route,
          {
            success: false,
            message: options.passwordSetupCodeError,
            ...(options.passwordSetupCodeErrorCode
              ? { code: options.passwordSetupCodeErrorCode }
              : {}),
          },
          options.passwordSetupCodeErrorStatus || 500,
        );
      }
      return json(route, {
        success: true,
        requiresTotp: Boolean(options.passwordSetupRequiresTotp),
      });
    }
    if (path === "/auth/password-setup" && method === "PUT") {
      if (Array.isArray(options.passwordSetupLog)) {
        options.passwordSetupLog.push(request.postDataJSON() || {});
      }
      if (Array.isArray(options.passwordSetupValidationErrors)) {
        // Mirrors validateExpress: 422 with message.errors = [{ path, msg }].
        return json(
          route,
          {
            success: false,
            message: { errors: options.passwordSetupValidationErrors },
          },
          422,
        );
      }
      if (options.passwordSetupError) {
        return json(
          route,
          {
            success: false,
            message: options.passwordSetupError,
            ...(options.passwordSetupErrorCode
              ? { code: options.passwordSetupErrorCode }
              : {}),
          },
          options.passwordSetupErrorStatus || 403,
        );
      }
      return json(route, { success: true });
    }
    if (path === "/auth/login" && method === "POST") {
      if (options.loginUnverified) {
        // ADR 0016: correct password, unverified email.
        return json(
          route,
          {
            success: false,
            message: "Please verify your email address to continue.",
            code: "EMAIL_NOT_VERIFIED",
          },
          403,
        );
      }
      if (twoFactor) {
        return json(route, {
          requires2fa: true,
          challengeToken: "test-challenge",
          email: profile.email,
        });
      }
      return json(route, { user: profile, accessToken: sessionToken });
    }
    if (path === "/auth/login/2fa" && method === "POST") {
      return json(route, { user: profile, accessToken: sessionToken });
    }
    if (path === "/auth/logout") return json(route, { success: true });
    if (path === "/auth/admin/2fa/status" && method === "GET") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      return json(route, adminTwoFactorState);
    }
    if (path === "/auth/admin/2fa/setup" && method === "POST") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      return json(route, {
        secret: "JBSWY3DPEHPK3PXP",
        otpauthUrl:
          "otpauth://totp/Germany%20Assist:admin%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=Germany%20Assist",
      });
    }
    if (path === "/auth/admin/2fa/enable" && method === "POST") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      adminTwoFactorState.enabled = true;
      adminTwoFactorState.method = "authenticator";
      return json(route, {
        success: true,
        recoveryCodes: [
          "ABCDE-12345",
          "FGHIJ-67890",
          "KLMNO-13579",
          "PQRST-24680",
          "UVWXY-11223",
          "ZABCD-44556",
          "EFGHI-77889",
          "JKLMN-99001",
        ],
      });
    }
    if (path === "/auth/admin/2fa/disable" && method === "POST") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      adminTwoFactorState.enabled = false;
      adminTwoFactorState.method = "none";
      return json(route, { success: true });
    }

    // Admin user registry, verification and profile image
    if (path === "/user/profile/image" && method === "POST") {
      const url = mockImage("a1b2c3");
      profile.image = url;
      return json(route, { success: true, publicUrls: [{ url }] });
    }
    if (path === "/user/admin/all" && method === "GET") {
      const hasParams = ["page", "limit", "search", "isVerified", "role"].some(
        (key) => url.searchParams.get(key),
      );
      const search = (url.searchParams.get("search") || "").toLowerCase();
      const verified = url.searchParams.get("isVerified");
      const roleFilter = url.searchParams.get("role");
      let rows = adminUsersData.filter((user) => {
        if (verified === "true" && !user.isVerified) return false;
        if (verified === "false" && user.isVerified) return false;
        if (roleFilter && user.role !== roleFilter) return false;
        if (!search) return true;
        return [user.firstName, user.lastName, user.email]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(search));
      });
      if (!hasParams) return json(route, rows);
      const page = Number(url.searchParams.get("page")) || 1;
      const limit = Number(url.searchParams.get("limit")) || 10;
      const start = (page - 1) * limit;
      const data = rows.slice(start, start + limit);
      return json(route, {
        data,
        page,
        limit,
        total: rows.length,
        totalPages: Math.max(Math.ceil(rows.length / limit), 1),
      });
    }
    if (/^\/auth\/admin\/verify\/[^/]+$/.test(path) && method === "GET") {
      const id = decodeURIComponent(path.split("/").pop());
      const target = adminUsersData.find((user) => user.id === id);
      if (target) target.isVerified = true;
      return json(route, "OK");
    }
    if (path === "/user/admin" && method === "POST") {
      if (!["super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const payload = request.postDataJSON() || {};
      if (adminUsersData.some((user) => user.email === payload.email)) {
        return json(route, { message: "Email already in use" }, 409);
      }
      const created = {
        id: `usr_created_${adminCreatedCounter++}`,
        firstName: payload.firstName,
        lastName: payload.lastName,
        email: payload.email,
        phoneNumber: payload.phone || null,
        role: "admin",
        providerType: null,
        isVerified: false,
        identityVerified: false,
        createdAt: now,
      };
      adminUsersData.unshift(created);
      return json(route, { user: created }, 201);
    }

    // Service provider registry (admin)
    if (path === "/serviceProvider" && method === "GET") {
      return json(route, adminProvidersData);
    }
    if (path === "/serviceProvider" && method === "POST") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const payload = request.postDataJSON() || {};
      if (!payload.name || !payload.email) {
        return json(route, { message: "name and email are required" }, 422);
      }
      if (adminProvidersData.some((provider) => provider.name === payload.name)) {
        return json(route, { message: "Provider already exists" }, 409);
      }
      const created = {
        id: 20 + adminCreatedCounter++,
        name: payload.name,
        about: payload.about || "",
        description: payload.description || "",
        email: payload.email,
        isVerified: false,
        totalReviews: 0,
        rating: 0,
        type: payload.type || "company",
        city: null,
        country: null,
      };
      adminProvidersData.unshift(created);
      return json(route, { serviceProvider: created }, 201);
    }
    if (/^\/serviceProvider\/\d+$/.test(path) && method === "DELETE") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const id = Number(path.split("/").pop());
      const index = adminProvidersData.findIndex((item) => item.id === id);
      if (index >= 0) adminProvidersData.splice(index, 1);
      return json(route, { message: "success" });
    }

    // Admin service console
    if (path === "/service/admin/services" && method === "GET") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const status = url.searchParams.get("status");
      const paused = url.searchParams.get("isPaused");
      const title = (url.searchParams.get("title") || "").toLowerCase();
      let rows = adminServicesData.filter((service) => {
        if (status && service.status !== status) return false;
        if (paused === "true" && !service.isPaused) return false;
        if (paused === "false" && service.isPaused) return false;
        if (title && !String(service.title || "").toLowerCase().includes(title))
          return false;
        return true;
      });
      const page = Number(url.searchParams.get("page")) || 1;
      const limit = Number(url.searchParams.get("limit")) || 10;
      const start = (page - 1) * limit;
      return json(route, {
        data: rows.slice(start, start + limit),
        page,
        limit,
        total: rows.length,
        totalPages: Math.max(Math.ceil(rows.length / limit), 1),
      });
    }
    if (
      /^\/service\/admin\/services\/status\/[^/]+$/.test(path) &&
      method === "PUT"
    ) {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const id = decodeURIComponent(path.split("/").pop());
      const payload = request.postDataJSON() || {};
      const target = adminServicesData.find((service) => service.id === id);
      if (!target) return json(route, { message: "failed to find service" }, 400);
      if (payload.status === "rejected" && !String(payload.rejectionReason || "").trim()) {
        return json(route, { message: "rejection reason is required" }, 400);
      }
      if (payload.status === "approved" && target.status !== "approved") {
        const problems = mockApprovalProblems(target);
        if (problems.length > 0) {
          return json(
            route,
            { success: false, message: `This service can't be approved yet. ${problems.join(" ")}` },
            422,
          );
        }
      }
      if (payload.status) {
        target.status = payload.status;
        target.rejectionReason =
          payload.status === "approved"
            ? null
            : payload.rejectionReason || target.rejectionReason;
        if (payload.status === "rejected") target.isPaused = false;
      }
      if (typeof payload.isPaused === "boolean") {
        if (target.status !== "approved") {
          return json(
            route,
            { message: "Only approved services can be paused or resumed" },
            400,
          );
        }
        target.isPaused = payload.isPaused;
      }
      return json(route, "OK");
    }
    if (
      /^\/service\/admin\/services\/[^/]+\/restore$/.test(path) &&
      method === "POST"
    ) {
      const id = decodeURIComponent(path.split("/")[4]);
      const target = adminServicesData.find((service) => service.id === id);
      if (target && (target.status === "archived" || target.status === "rejected")) {
        const problems = mockApprovalProblems(target);
        if (problems.length > 0) {
          return json(
            route,
            { success: false, message: `This service can't be approved yet. ${problems.join(" ")}` },
            422,
          );
        }
      }
      if (target) target.status = "approved";
      return json(route, { success: true, message: "Service Restored Successfully" });
    }
    if (/^\/service\/admin\/services\/[^/]+$/.test(path) && method === "GET") {
      const id = decodeURIComponent(path.split("/").pop());
      const target = adminServicesData.find((service) => service.id === id);
      const baseDetail =
        id === "srv_admin_pending_empty"
          ? adminServiceDetailNoReviews
          : adminServiceDetail;
      return json(route, {
        ...clone(baseDetail),
        id,
        title: target?.title || baseDetail.title,
        description: target?.description || baseDetail.description,
        status: target?.status || baseDetail.status,
        isPaused: target?.isPaused ?? baseDetail.isPaused,
        rejectionReason:
          target?.rejectionReason ?? baseDetail.rejectionReason,
        type: target?.type || baseDetail.type,
        serviceProvider: {
          ...baseDetail.serviceProvider,
          name: target?.serviceProvider || baseDetail.serviceProvider.name,
        },
        assets: target?.assets ?? baseDetail.assets,
        variants:
          target?.variants?.variants?.map((variant) => ({ ...variant })) ||
          baseDetail.variants,
        timelines: target?.timelines?.timelines || [],
        reviewInsights: {
          ...clone(baseDetail.reviewInsights),
          service: {
            ...clone(baseDetail.reviewInsights.service),
            id,
          },
        },
      });
    }
    if (path === "/dashboard/admin/services") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      return json(route, {
        success: true,
        data: {
          totalServices: adminServicesData.length,
          totalLiveServices: adminServicesData.filter(
            (service) => service.status === "approved" && !service.isPaused,
          ).length,
          totalPendingServices: adminServicesData.filter(
            (service) => service.status === "pending",
          ).length,
          totalRejectedServices: adminServicesData.filter(
            (service) => service.status === "rejected",
          ).length,
        },
      });
    }
    if (path === "/dashboard/admin/finance") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      return json(route, {
        success: true,
        data: { grossTotal: 1200, escrow: 340, disputes: 1 },
      });
    }

    // Admin analytics (super admin only)
    if (path.startsWith("/analytics/")) {
      const key = path.slice("/analytics/".length);
      if (key === "path-progress" || key.startsWith("paths/")) {
        return json(route, { success: true, data: [] });
      }
      if (key === "config") {
        return json(route, {
          success: true,
          data: { enabled: true, consentRequired: true, sampleRate: 1 },
        });
      }
      if (!["super_admin"].includes(role)) {
        return json(route, { success: false, message: "Improper Role" }, 403);
      }
      if (key === "export") {
        return route.fulfill({
          status: 200,
          contentType: "text/csv; charset=utf-8",
          headers: {
            "content-disposition": 'attachment; filename="analytics-overview.csv"',
          },
          body: "date,visitors,registrations,paidOrders,gmv\r\n2026-11-01,100,5,2,120\r\n",
        });
      }
      const data = analyticsMockData[key];
      if (!data) return json(route, { success: true, data: {} });
      return json(route, {
        success: true,
        data,
        meta: {
          from: "2026-11-01T00:00:00.000Z",
          to: "2026-11-30T23:59:59.999Z",
          generatedAt: now,
        },
      });
    }

    // Metadata / categories
    if (path === "/meta" || path === "/meta/") {
      return json(route, {
        categories: [
          { id: 1, title: "relocation", label: "Relocation", subcategories: [] },
          { id: 2, title: "visa", label: "Visa", subcategories: [] },
        ],
        serviceProviderTypes: ["freelancer", "company"],
        platformFeeRate: 0.2,
        platformFeePercent: 20,
        supportEmail,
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
    if (path === "/service" && method === "GET") {
      const source = clone(
        Array.isArray(options.services) ? options.services : serviceList,
      );
      const title = (url.searchParams.get("title") || "").trim().toLowerCase();
      const category = url.searchParams.get("category") || "";
      const minRating = url.searchParams.get("minRating");
      const maxRating = url.searchParams.get("maxRating");
      const orderBy = url.searchParams.get("orderBy") || "createdAt";
      const order = url.searchParams.get("order") || "desc";
      const pageNumber = Math.max(
        Number(url.searchParams.get("page")) || 1,
        1,
      );
      const limit = Math.min(
        Math.max(Number(url.searchParams.get("limit")) || 12, 1),
        100,
      );
      const rows = source.filter((service) => {
        if (
          title &&
          !`${service.title || ""} ${service.description || ""}`
            .toLowerCase()
            .includes(title)
        ) {
          return false;
        }
        if (
          category &&
          !String(service.categoryTitle || "").includes(category)
        ) {
          return false;
        }
        const numericRating = Number(service.rating) || 0;
        if (minRating !== null && numericRating < Number(minRating)) {
          return false;
        }
        if (maxRating !== null && numericRating > Number(maxRating)) {
          return false;
        }
        return true;
      });
      const nullsLast = (a, b) => {
        const aMissing = a === null || a === undefined;
        const bMissing = b === null || b === undefined;
        if (aMissing && bMissing) return 0;
        if (aMissing) return 1;
        if (bMissing) return -1;
        return 0;
      };
      rows.sort((a, b) => {
        const direction = order === "asc" ? 1 : -1;
        if (orderBy === "recommended") {
          const reviews = (Number(b.totalReviews) || 0) - (Number(a.totalReviews) || 0);
          if (reviews !== 0) return reviews;
          const ratingOrder = nullsLast(a.rating, b.rating);
          if (ratingOrder !== 0) return ratingOrder;
          const ratingDiff = (Number(b.rating) || 0) - (Number(a.rating) || 0);
          if (ratingDiff !== 0) return ratingDiff;
          return (
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
          );
        }
        if (orderBy === "rating") {
          const missingOrder = nullsLast(a.rating, b.rating);
          if (missingOrder !== 0) return missingOrder;
          return ((Number(a.rating) || 0) - (Number(b.rating) || 0)) * direction;
        }
        if (orderBy === "views") {
          return ((Number(a.views) || 0) - (Number(b.views) || 0)) * direction;
        }
        if (orderBy === "title") {
          return (
            String(a.title || "").localeCompare(String(b.title || "")) *
            direction
          );
        }
        return (
          (new Date(a.createdAt || 0).getTime() -
            new Date(b.createdAt || 0).getTime()) *
          direction
        );
      });
      const total = rows.length;
      const totalPages = Math.max(Math.ceil(total / limit), 1);
      const start = (pageNumber - 1) * limit;
      return json(route, {
        data: rows.slice(start, start + limit),
        total,
        totalPages,
        limit,
        page: pageNumber,
      });
    }
    if (/^\/service\/client\/favorite\/[^/]+$/.test(path)) {
      if (role === "guest") {
        return json(route, { message: "unauthorized" }, 401);
      }
      if (options.favoriteError) {
        return json(route, { message: "favorite failed" }, 500);
      }
      return json(
        route,
        { success: true },
        method === "PUT" ? 201 : 200,
      );
    }
    if (path === "/serviceProvider/me/profile") {
      if (options.failProviderProfile) {
        return json(route, { message: "Profile unavailable" }, 500);
      }
      const meProfile = {
        ...providerPublic,
        image: mockImage("d8e8dc"),
        type: teamProvider.type,
        name: teamProvider.name,
        email: profile.email,
        phoneNumber: "+49 30 1234567",
        legalName: "Pia Provider GmbH",
        registrationNumber: "HRB 12345",
        vatId: "DE123456789",
        legalAddress: "Musterstraße 1",
        city: "Berlin",
        country: "Germany",
        timezone: "Europe/Berlin",
        ...(options.providerProfile && typeof options.providerProfile === "object"
          ? clone(options.providerProfile)
          : {}),
      };
      return json(route, meProfile);
    }
    if (path === "/serviceProvider/me/badges") {
      return json(route, { data: [] });
    }
    const isAdminViewer = ["admin", "super_admin"].includes(role);
    const providerProfileResponse = isAdminViewer
      ? {
          ...providerPublic,
          email: "provider@example.com",
          phoneNumber: "+49 30 1234567",
        }
      : providerPublic;
    if (path === "/serviceProvider/7") {
      return json(route, providerProfileResponse);
    }
    if (path.startsWith("/serviceProvider/")) {
      return json(route, providerProfileResponse);
    }
    if (path === "/service/srv_1" || path === "/service/1") {
      return json(route, serviceDetail);
    }
    if (/^\/service\/[^/]+$/.test(path) && method === "GET") {
      return json(route, serviceDetail);
    }

    // Events
    if (path === "/events/thumbnail" && method === "POST") {
      if (
        ![
          "admin",
          "super_admin",
          "service_provider_root",
          "service_provider_rep",
        ].includes(role)
      ) {
        return json(route, { message: "Improper Role" }, 403);
      }
      return json(
        route,
        { url: "https://example.com/events/uploaded-cover.webp" },
        201,
      );
    }
    if (path === "/events" && method === "GET") {
      const past = url.searchParams.get("past") === "true";
      const search = (url.searchParams.get("search") || "").toLowerCase();
      let rows = past ? clone(pastRecordingsData) : [clone(event)];
      if (search) {
        rows = rows.filter(
          (item) =>
            String(item.title || "").toLowerCase().includes(search) ||
            String(item.description || "").toLowerCase().includes(search),
        );
      }
      // Honour page/limit so load-more flows are exercisable; without params
      // the full list is returned exactly like before.
      const page = Math.max(Number(url.searchParams.get("page") || 1), 1);
      const limitParam = Number(url.searchParams.get("limit") || 0);
      const limit = limitParam > 0 ? Math.min(limitParam, 100) : rows.length || 1;
      const total = rows.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return json(route, {
        data: rows.slice((page - 1) * limit, page * limit),
        total,
        totalPages,
        limit,
        page,
        meta: { page, limit, total, totalPages },
      });
    }
    // Sidebar badge count: recordings pending admin escalation
    // (ADR-ENG-EVENTS-RECORDING-01 D2). Defaults to zero; specs override.
    if (path === "/events/admin/recordings-pending-count" && method === "GET") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      return json(route, { count: 0 });
    }
    if (path === "/events/admin" && method === "GET") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const status = url.searchParams.get("status");
      const search = (url.searchParams.get("search") || "").toLowerCase();
      const host = url.searchParams.get("host");
      const when = url.searchParams.get("when");
      const needsAttention = url.searchParams.get("needsAttention") === "true";
      const today = new Date().toISOString().slice(0, 10);
      const page = Math.max(Number(url.searchParams.get("page") || 1), 1);
      const limit = Math.max(Number(url.searchParams.get("limit") || 20), 1);
      const isProviderHosted = (item) => Boolean(item.host && item.host.id);
      const isPastActive = (item) =>
        item.status === "active" &&
        ((item.eventDate && String(item.eventDate).slice(0, 10) < today) ||
          (item.registrationDeadline &&
            String(item.registrationDeadline).slice(0, 10) < today));
      const isMissingRecording = (item) =>
        item.status === "completed" && !item.recordingUrl;
      const isOpenForRegistration = (item) =>
        item.status === "active" &&
        item.eventDate &&
        String(item.eventDate).slice(0, 10) >= today &&
        (!item.registrationDeadline ||
          String(item.registrationDeadline).slice(0, 10) >= today) &&
        Number(item.registeredCount || 0) < Number(item.capacity || 0);
      const searched = adminEventsData.filter((item) => {
        if (host === "platform" && isProviderHosted(item)) return false;
        if (host === "provider" && !isProviderHosted(item)) return false;
        if (!search) return true;
        return (
          String(item.title || "").toLowerCase().includes(search) ||
          String(item.description || "").toLowerCase().includes(search) ||
          String(item.hostName || item.host?.name || "")
            .toLowerCase()
            .includes(search)
        );
      });
      const rows = searched.filter((item) => {
        if (status && status !== "all" && item.status !== status) return false;
        if (when === "upcoming") {
          if (!item.eventDate || String(item.eventDate).slice(0, 10) < today)
            return false;
        }
        if (when === "past") {
          if (!item.eventDate || String(item.eventDate).slice(0, 10) >= today)
            return false;
        }
        if (needsAttention && !isPastActive(item) && !isMissingRecording(item))
          return false;
        return true;
      });
      const allCounts = searched.reduce(
        (acc, item) => {
          acc[item.status] = (acc[item.status] || 0) + 1;
          return acc;
        },
        { active: 0, completed: 0, cancelled: 0, archived: 0 },
      );
      const pageRows = rows.slice((page - 1) * limit, page * limit);
      return json(route, {
        data: pageRows,
        stats: {
          active: adminEventsData.filter((item) => item.status === "active").length,
          open: adminEventsData.filter(isOpenForRegistration).length,
          completed: adminEventsData.filter((item) => item.status === "completed").length,
          needsAttention: adminEventsData.filter(
            (item) => isPastActive(item) || isMissingRecording(item),
          ).length,
          totalRegistrations: adminEventsData.reduce(
            (sum, item) => sum + Number(item.registeredCount || 0),
            0,
          ),
          upcoming: adminEventsData.filter(
            (item) =>
              item.status === "active" &&
              item.eventDate &&
              String(item.eventDate).slice(0, 10) >= today,
          ).length,
          recordingsPending: adminEventsData.filter(
            (item) => item.status === "completed" && !item.recordingUrl,
          ).length,
          fillRate: (() => {
            const scoped = adminEventsData.filter((item) =>
              ["active", "completed"].includes(item.status),
            );
            const capacity = scoped.reduce(
              (sum, item) => sum + Number(item.capacity || 0),
              0,
            );
            const registered = scoped.reduce(
              (sum, item) => sum + Number(item.registeredCount || 0),
              0,
            );
            return capacity > 0
              ? Math.min(100, Math.round((registered / capacity) * 100))
              : 0;
          })(),
        },
        meta: {
          page,
          limit,
          total: rows.length,
          totalPages: Math.ceil(rows.length / limit) || 1,
          counts: {
            all: searched.length,
            ...allCounts,
          },
        },
      });
    }
    if (path === "/events/admin" && method === "POST") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const payload = request.postDataJSON() || {};
      const created = {
        id: `evt_admin_new_${adminCreatedCounter++}`,
        ...payload,
        status: "active",
        price: 0,
        isRecorded: true,
        registeredCount: 0,
        spotsLeft: Number(payload.capacity) || 0,
        registrationOpen: true,
        hostName: "Germany Assist",
        host: {
          id: null,
          name: "Germany Assist",
          image: null,
          isVerified: true,
          type: "platform",
        },
        createdAt: now,
        updatedAt: now,
      };
      adminEventsData.unshift(created);
      return json(route, created, 201);
    }
    if (/^\/events\/admin\/[^/]+$/.test(path) && method === "PUT") {
      const id = decodeURIComponent(path.split("/").pop());
      const payload = request.postDataJSON() || {};
      const target = adminEventsData.find((item) => item.id === id);
      if (!target) return json(route, { message: "Event not found" }, 404);
      Object.assign(target, payload, { updatedAt: now });
      return json(route, target);
    }
    if (/^\/events\/admin\/[^/]+\/status$/.test(path) && method === "PATCH") {
      const id = decodeURIComponent(path.split("/")[3]);
      const payload = request.postDataJSON() || {};
      const statuses = {
        cancel: "cancelled",
        archive: "archived",
        complete: "completed",
        activate: "active",
      };
      const target = adminEventsData.find((item) => item.id === id);
      if (!target) return json(route, { message: "Event not found" }, 404);
      target.status = statuses[payload.action] || target.status;
      target.registrationOpen = target.status === "active";
      target.updatedAt = now;
      return json(route, target);
    }
    if (/^\/events\/admin\/[^/]+$/.test(path) && method === "GET") {
      const id = decodeURIComponent(path.split("/").pop());
      const target = adminEventsData.find((item) => item.id === id);
      if (!target) return json(route, { message: "Event not found" }, 404);
      return json(route, target);
    }
    if (path === "/events/provider/mine" && method === "GET") {
      const statusFilter = url.searchParams.get("status");
      const past = url.searchParams.get("past");
      const search = (url.searchParams.get("search") || "").toLowerCase();
      const scope = url.searchParams.get("scope");
      const recorded = url.searchParams.get("recorded");
      const when = url.searchParams.get("when");
      const needsAttention = url.searchParams.get("needsAttention") === "true";
      const today = new Date().toISOString().slice(0, 10);
      let rows = [clone(event), clone(providerOwnedEvent), clone(pastRecordingEvent)];
      if (past === "true") {
        rows = rows.filter(
          (item) =>
            !["cancelled", "archived"].includes(item.status) &&
            (item.status === "completed" ||
              (item.eventDate && String(item.eventDate).slice(0, 10) < today)),
        );
      }
      if (when === "upcoming") {
        rows = rows.filter(
          (item) => item.eventDate && String(item.eventDate).slice(0, 10) >= today,
        );
      }
      if (when === "past") {
        rows = rows.filter(
          (item) => item.eventDate && String(item.eventDate).slice(0, 10) < today,
        );
      }
      if (needsAttention) {
        rows = rows.filter(
          (item) =>
            (item.status === "active" &&
              ((item.eventDate &&
                String(item.eventDate).slice(0, 10) < today) ||
                (item.registrationDeadline &&
                  String(item.registrationDeadline).slice(0, 10) < today))) ||
            (item.status === "completed" && !item.recordingUrl),
        );
      }
      if (scope === "own") rows = rows.filter((item) => item.isOwner);
      if (scope === "platform") rows = rows.filter((item) => !item.isOwner);
      if (recorded === "true") rows = rows.filter((item) => item.recordingUrl);
      if (recorded === "false") rows = rows.filter((item) => !item.recordingUrl);
      if (search) {
        rows = rows.filter(
          (item) =>
            String(item.title || "").toLowerCase().includes(search) ||
            String(item.description || "").toLowerCase().includes(search) ||
            String(item.hostName || item.host?.name || "")
              .toLowerCase()
              .includes(search),
        );
      }
      if (statusFilter && statusFilter !== "all") {
        rows = rows.filter((item) => item.status === statusFilter);
      }
      if (!past && (statusFilter === "active" || when === "upcoming")) {
        rows = rows.slice().sort((left, right) =>
          `${left.eventDate || ""} ${left.startTime || ""}`.localeCompare(
            `${right.eventDate || ""} ${right.startTime || ""}`,
          ),
        );
      } else {
        rows = rows.slice().sort((left, right) =>
          `${right.eventDate || ""} ${right.startTime || ""}`.localeCompare(
            `${left.eventDate || ""} ${left.startTime || ""}`,
          ),
        );
      }
      const page = Math.max(Number(url.searchParams.get("page") || 1), 1);
      const limit = Math.max(Number(url.searchParams.get("limit") || 12), 1);
      const pageRows = rows.slice((page - 1) * limit, page * limit);
      return json(route, {
        data: pageRows,
        stats: {
          active: 2,
          completed: 1,
          totalRegistrations: 24,
          own: { active: 1, completed: 0, totalRegistrations: 12, total: 1 },
          platform: { active: 1, completed: 1, totalRegistrations: 12, total: 2 },
        },
        meta: {
          page,
          limit,
          total: rows.length,
          totalPages: Math.ceil(rows.length / limit) || 1,
          counts: {
            all: rows.length,
            active: rows.filter((item) => item.status === "active").length,
            completed: rows.filter((item) => item.status === "completed").length,
            cancelled: rows.filter((item) => item.status === "cancelled").length,
            archived: rows.filter((item) => item.status === "archived").length,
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

    // Bulk registration export across all events (admin only)
    if (path === "/events/admin/registrations/export" && method === "GET") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const known = [event, providerOwnedEvent, pastRecordingEvent, ...adminEventsData];
      const header =
        '"Event","Name","Email","Profession","Status","Registered at","Confirmation sent at"';
      const lines = [];
      known.forEach((item) => {
        const rows = registrationsState[item.id] || defaultRegistrations(item.id);
        rows.forEach((row) => {
          lines.push(
            [item.title, row.name, row.email, row.profession, row.status, row.createdAt, row.confirmationSentAt || ""]
              .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
              .join(","),
          );
        });
      });
      return route.fulfill({
        status: 200,
        contentType: "text/csv; charset=utf-8",
        body: [header, ...lines].join("\r\n"),
      });
    }

    // Event registrations (provider and admin)
    const registrationMatch = path.match(
      /^\/events\/(provider|admin)\/([^/]+)\/registrations(?:\/(export|[^/]+))?$/,
    );
    if (registrationMatch) {
      const [, , eventId, suffix] = registrationMatch;
      if (!registrationsState[eventId]) {
        registrationsState[eventId] = defaultRegistrations(eventId);
      }
      const allRows = registrationsState[eventId];
      if (suffix === "export" && method === "GET") {
        const header = "Name,Email,Profession,Status,Registered at,Confirmation sent at";
        const lines = allRows.map((row) =>
          [row.name, row.email, row.profession, row.status, row.createdAt, row.confirmationSentAt || ""]
            .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
            .join(","),
        );
        return route.fulfill({
          status: 200,
          contentType: "text/csv; charset=utf-8",
          body: [header, ...lines].join("\r\n"),
        });
      }
      if (!suffix && method === "GET") {
        const search = (url.searchParams.get("search") || "").toLowerCase();
        const status = url.searchParams.get("status");
        const page = Math.max(Number(url.searchParams.get("page") || 1), 1);
        const limit = Math.max(Number(url.searchParams.get("limit") || 10), 1);
        let rows = allRows.filter((row) => {
          if (status && status !== "all" && row.status !== status) return false;
          if (!search) return true;
          return [row.name, row.email, row.profession].some((value) =>
            String(value || "").toLowerCase().includes(search),
          );
        });
        return json(route, {
          data: rows.slice((page - 1) * limit, page * limit),
          meta: {
            page,
            limit,
            total: rows.length,
            totalPages: Math.ceil(rows.length / limit) || 1,
          },
        });
      }
      if (suffix && method === "PATCH") {
        const row = allRows.find((item) => item.id === suffix);
        if (!row) return json(route, { message: "Registration not found" }, 404);
        row.status = request.postDataJSON()?.action === "restore" ? "confirmed" : "cancelled";
        return json(route, row);
      }
    }

    // Client registrations
    if (path === "/events/client/registrations" && method === "GET") {
      return json(route, { data: clone(clientRegistrationsState) });
    }
    if (/^\/events\/client\/registrations\/[^/]+$/.test(path) && method === "PATCH") {
      const id = decodeURIComponent(path.split("/").pop());
      const row = clientRegistrationsState.find((item) => item.id === id);
      if (row) row.status = "cancelled";
      return json(route, { id, status: "cancelled" });
    }

    // Event comments
    const commentListMatch = path.match(/^\/events\/([^/]+)\/comments$/);
    if (commentListMatch && method === "GET") {
      const eventId = commentListMatch[1];
      const rows = eventCommentsState[eventId] || [];
      return json(route, {
        data: rows,
        meta: { page: 1, limit: 20, total: rows.length, totalPages: 1 },
      });
    }
    if (commentListMatch && method === "POST") {
      const eventId = commentListMatch[1];
      const payload = request.postDataJSON() || {};
      const comment = {
        id: `cmt_${Date.now()}`,
        body: payload.commentBody || payload.body || "",
        createdAt: now,
        author: {
          id: profile.id || 2,
          name: [profile.firstName, profile.lastName].filter(Boolean).join(" ") || profile.name || "Attendee",
        },
      };
      eventCommentsState[eventId] = [...(eventCommentsState[eventId] || []), comment];
      return json(route, { message: "Comment added", data: comment }, 201);
    }
    const commentDeleteMatch = path.match(/^\/events\/([^/]+)\/comments\/([^/]+)$/);
    if (commentDeleteMatch && method === "DELETE") {
      const [, eventId, commentId] = commentDeleteMatch;
      eventCommentsState[eventId] = (eventCommentsState[eventId] || []).filter(
        (item) => item.id !== commentId,
      );
      return json(route, { success: true });
    }

    // Event calendar invite
    if (/^\/events\/[^/]+\/calendar\.ics$/.test(path) && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "text/calendar; charset=utf-8",
        body: "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n",
      });
    }

    // Authenticated join link. Default mock mirrors the server for a caller
    // without a confirmed registration; specs override this route to exercise
    // the positive join flow.
    if (/^\/events\/[^/]+\/join$/.test(path) && method === "GET") {
      if (role === "guest") {
        return json(route, { message: "Unauthenticated" }, 401);
      }
      return json(route, { message: "Forbidden" }, 403);
    }

    // Public event detail
    if (/^\/events\/[^/]+$/.test(path) && method === "GET") {
      const id = decodeURIComponent(path.split("/").pop());
      const target = [event, providerOwnedEvent, pastRecordingEvent, ...adminEventsData].find(
        (item) => item.id === id,
      );
      if (!target) return json(route, { message: "Event not found" }, 404);
      const { eventLink, ...publicEvent } = target;
      return json(route, publicEvent);
    }
    if (path.startsWith("/events/") && path.endsWith("/register")) {
      return json(route, {
        success: true,
        email: profile.email,
      });
    }

    // Client orders and disputes
    if (path === "/order/client/wallet") {
      return json(route, { balance: 15, totalSpent: 333, currency: "eur" });
    }
    if (path === "/order/client/getAll") {
      const search = (url.searchParams.get("search") || "").toLowerCase();
      const statusFilter = url.searchParams.get("status");
      const typeFilter = url.searchParams.get("type");
      const disputeStatus = url.searchParams.get("disputeStatus");
      const onlyDisputed = url.searchParams.get("disputed") === "true" ||
        url.searchParams.get("onlyDisputed") === "true";
      let orders = [
        clientOrder,
        pendingCompletionOrder,
        activeDisputeOrder,
        completedOrder,
        resolvedDisputeOrder,
      ];
      const isActiveDispute = (order) =>
        Boolean(order.dispute) &&
        ["open", "in_review"].includes(String(order.dispute.status || ""));
      const needsAttention = (order) => {
        if (isActiveDispute(order)) return true;
        if (order.status === "pending_completion") return true;
        if (["pending_acceptance", "active"].includes(order.status)) {
          const deadline =
            order.status === "pending_acceptance"
              ? order.acceptanceDeadline
              : order.dueAt;
          if (deadline) {
            const time = new Date(deadline).getTime();
            if (
              Number.isFinite(time) &&
              time <= Date.now() + 24 * 60 * 60 * 1000
            ) {
              return true;
            }
          }
        }
        return false;
      };
      if (statusFilter) {
        orders = orders.filter((order) => order.status === statusFilter);
      }
      if (typeFilter) {
        orders = orders.filter((order) => order.serviceType === typeFilter);
      }
      if (disputeStatus) {
        orders = orders.filter(
          (order) => String(order.dispute?.status || "") === disputeStatus,
        );
      } else if (onlyDisputed) {
        orders = orders.filter(isActiveDispute);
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
      // Group totals span the whole filtered result set, before pagination.
      const groupCounts = { attention: 0, inProgress: 0, closed: 0 };
      for (const order of orders) {
        if (needsAttention(order)) {
          groupCounts.attention += 1;
        } else if (
          ["pending_acceptance", "active", "pending_completion"].includes(
            order.status,
          )
        ) {
          groupCounts.inProgress += 1;
        } else {
          groupCounts.closed += 1;
        }
      }
      const page = Math.max(Number(url.searchParams.get("page")) || 1, 1);
      const limit = Math.max(Number(url.searchParams.get("limit")) || 20, 1);
      const totalPages = Math.max(Math.ceil(orders.length / limit), 1);
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      return json(route, {
        data: orders.slice(start, start + limit),
        meta: {
          page: safePage,
          limit,
          total: orders.length,
          totalPages,
          groupCounts,
        },
      });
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
      const isAdmin = ["admin", "super_admin"].includes(role);
      const source = isAdmin ? adminDisputesData : [dispute];
      const rows =
        statusFilter && statusFilter !== "all"
          ? source.filter((item) => item.status === statusFilter)
          : source;
      const counts = source.reduce(
        (acc, item) => {
          acc.all += 1;
          if (item.status === "resolved" && item.resolution === "cancelled") {
            acc.cancelled += 1;
          } else if (Object.prototype.hasOwnProperty.call(acc, item.status)) {
            acc[item.status] += 1;
          }
          return acc;
        },
        { all: 0, open: 0, in_review: 0, resolved: 0, cancelled: 0 },
      );
      return json(route, {
        data: rows,
        meta: {
          page: 1,
          limit: 20,
          total: rows.length,
          totalPages: 1,
          counts,
        },
      });
    }
    if (path === "/dispute" && method === "POST") return json(route, { success: true });
    if (path.startsWith("/dispute/") && path.endsWith("/cancel")) {
      return json(route, { success: true });
    }
    if (path.startsWith("/dispute/") && path.endsWith("/in-review")) {
      const id = path.split("/")[2];
      const target = adminDisputesData.find((item) => item.id === id);
      if (target) target.status = "in_review";
      return json(route, { success: true });
    }
    if (path.startsWith("/dispute/") && path.endsWith("/resolve")) {
      const id = path.split("/")[2];
      const payload = request.postDataJSON() || {};
      const target = adminDisputesData.find((item) => item.id === id);
      if (target) {
        target.status = "resolved";
        target.resolution = payload.resolution || "buyer_won";
        target.resolutionNote = payload.note || null;
        if (payload.resolution === "provider_won") {
          target.orderStatus = "completed";
        }
      }
      return json(route, {
        success: true,
        refundId:
          (payload.resolution || "buyer_won") === "buyer_won"
            ? "re_test_123"
            : null,
        payoutId:
          payload.resolution === "provider_won" ? "po_test_456" : null,
      });
    }

    // Provider orders, services, finance, settings, verification
    if (path === "/order/serviceProvider/getAll") {
      const statusFilter = url.searchParams.get("status");
      const serviceFilter = url.searchParams.get("serviceId");
      const relatedFilter = url.searchParams.get("relatedId");
      const typeFilter = url.searchParams.get("type");
      const search = (url.searchParams.get("search") || "")
        .trim()
        .toLowerCase();
      const requestedView = url.searchParams.get("view") || "all";
      const view = [
        "all",
        "needs_action",
        "in_progress",
        "completed",
        "closed",
      ].includes(requestedView)
        ? requestedView
        : "all";
      const sortParam = url.searchParams.get("sort");
      const sort = ["newest", "oldest", "amount_desc", "amount_asc"].includes(
        sortParam,
      )
        ? sortParam
        : "newest";
      const onlyDisputed = url.searchParams.get("onlyDisputed") === "true" ||
        url.searchParams.get("disputed") === "true";
      const disputeStatus = url.searchParams.get("disputeStatus");
      const isActiveDispute = (order) =>
        Boolean(order.dispute) &&
        ["open", "in_review"].includes(String(order.dispute.status || ""));
      let scoped =
        serviceFilter === "srv_timeline" ||
        relatedFilter === "tl_1" ||
        typeFilter === "timeline"
          ? clone(providerTimelineOrders)
          : clone(providerOrders);
      if (serviceFilter) {
        scoped = scoped.filter((order) => order.serviceId === serviceFilter);
      }
      if (relatedFilter) {
        scoped = scoped.filter((order) => order.relatedId === relatedFilter);
      }
      if (typeFilter) {
        scoped = scoped.filter((order) => order.serviceType === typeFilter);
      }
      if (search) {
        scoped = scoped.filter((order) =>
          [
            order.orderId,
            order.serviceTitle,
            order.client?.name,
            order.client?.email,
          ]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(search)),
        );
      }
      const matchesView = (order, requested) => {
        if (requested === "needs_action") {
          return (
            order.status === "pending_acceptance" ||
            (["pending_acceptance", "active"].includes(order.status) &&
              order.cancellationRequestedBy === "client") ||
            isActiveDispute(order)
          );
        }
        if (requested === "in_progress") {
          return ["active", "pending_completion"].includes(order.status);
        }
        if (requested === "completed") return order.status === "completed";
        if (requested === "closed") {
          return ["cancelled", "refunded"].includes(order.status);
        }
        return true;
      };
      const counts = {
        all: scoped.length,
        active: scoped.filter((order) => order.status === "active").length,
        pending: scoped.filter((order) => order.status === "pending_acceptance")
          .length,
        delivered: scoped.filter(
          (order) => order.status === "pending_completion",
        ).length,
        completed: scoped.filter((order) => order.status === "completed").length,
        disputed: scoped.filter(isActiveDispute).length,
        cancelled: scoped.filter((order) => order.status === "cancelled").length,
        refunded: scoped.filter((order) => order.status === "refunded").length,
      };
      const views = {
        all: counts.all,
        needsAction: scoped.filter((order) =>
          matchesView(order, "needs_action"),
        ).length,
        inProgress: scoped.filter((order) =>
          matchesView(order, "in_progress"),
        ).length,
        completed: counts.completed,
        closed: scoped.filter((order) => matchesView(order, "closed")).length,
      };
      let rows = scoped.filter((order) => {
        if (statusFilter && order.status !== statusFilter) return false;
        if (!matchesView(order, view)) return false;
        if (onlyDisputed && !isActiveDispute(order)) return false;
        if (
          disputeStatus &&
          String(order.dispute?.status || "") !== disputeStatus
        ) {
          return false;
        }
        return true;
      });
      const time = (value) => new Date(value || 0).getTime() || 0;
      rows.sort((a, b) => {
        if (sort === "oldest") {
          return (
            time(a.createdAt) - time(b.createdAt) ||
            String(a.orderId).localeCompare(String(b.orderId))
          );
        }
        if (sort === "amount_desc") {
          return (
            Number(b.amount) - Number(a.amount) ||
            String(b.orderId).localeCompare(String(a.orderId))
          );
        }
        if (sort === "amount_asc") {
          return (
            Number(a.amount) - Number(b.amount) ||
            String(a.orderId).localeCompare(String(b.orderId))
          );
        }
        return (
          time(b.createdAt) - time(a.createdAt) ||
          String(b.orderId).localeCompare(String(a.orderId))
        );
      });
      const page = Math.max(Number(url.searchParams.get("page")) || 1, 1);
      const limit = Math.min(
        Math.max(Number(url.searchParams.get("limit")) || 20, 1),
        100,
      );
      const total = rows.length;
      const totalPages = Math.max(Math.ceil(total / limit), 1);
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      return json(route, {
        data: rows.slice(start, start + limit),
        total,
        totalPages,
        limit,
        page: safePage,
        meta: {
          page: safePage,
          limit,
          total,
          totalPages,
          counts,
          views,
        },
      });
    }
    if (path === "/order/provider/ord_1") return json(route, providerOrderDetail);
    if (path.startsWith("/order/serviceProvider/close/")) {
      return json(route, { success: true });
    }
    if (path === "/service/provider" && method === "POST") {
      createdServiceCounter += 1;
      return json(
        route,
        {
          message: "successfully created service",
          data: { id: `srv_created_${createdServiceCounter}` },
        },
        201,
      );
    }
    if (path === "/service/provider/services") {
      if (options.failProviderServices) {
        return json(route, { message: "Services unavailable" }, 500);
      }
      const statusFilter = url.searchParams.get("status");
      const pausedFilter = url.searchParams.get("isPaused");
      const titleFilter = (url.searchParams.get("title") || "").toLowerCase();
      const sourceRows = Array.isArray(options.providerServices)
        ? clone(options.providerServices)
        : [clone(providerService)];
      let rows = [...sourceRows];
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
      const computedCounts = {
        all: sourceRows.length,
        approved: sourceRows.filter(
          (item) => item.status === "approved" && !item.isPaused,
        ).length,
        paused: sourceRows.filter((item) => item.isPaused).length,
        draft: sourceRows.filter((item) => item.status === "draft").length,
        pending: sourceRows.filter((item) => item.status === "pending").length,
        rejected: sourceRows.filter((item) => item.status === "rejected").length,
        archived: sourceRows.filter((item) => item.status === "archived").length,
        ...(options.providerServiceCounts
          ? clone(options.providerServiceCounts)
          : {}),
      };
      return json(route, {
        data: rows,
        page,
        limit,
        total: rows.length,
        totalPages,
        counts: computedCounts,
        meta: { page, limit, total: rows.length, totalPages },
      });
    }
    if (path === "/service/provider/services/srv_1" && method === "PUT") {
      return json(route, { success: true, data: { id: "srv_1" } });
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
    // Provider team access and staff invitations
    if (path === "/team" && method === "GET") {
      if (!profile.providerAccess?.flags?.canInviteTeam) {
        return json(
          route,
          { message: "Only the owner can manage the team" },
          403,
        );
      }
      expireTeamInvites();
      const statusFilter = url.searchParams.get("status") || "all";
      const inviteRows =
        statusFilter && statusFilter !== "all"
          ? teamInvites.filter((invite) => invite.status === statusFilter)
          : teamInvites;
      const pageNumber = Math.max(
        Number(url.searchParams.get("page")) || 1,
        1,
      );
      const limit = Math.min(
        Math.max(Number(url.searchParams.get("limit")) || 20, 1),
        100,
      );
      const start = (pageNumber - 1) * limit;
      const activeReps = teamMembers.filter((member) => !member.isOwner);
      return json(route, {
        provider: { ...teamProvider },
        canInviteTeam: Boolean(profile.providerAccess?.flags?.canInviteTeam),
        members: clone(teamMembers),
        invites: inviteRows
          .slice(start, start + limit)
          .map((invite) => publicTeamInvite(invite)),
        meta: {
          page: pageNumber,
          limit,
          total: inviteRows.length,
          totalPages: Math.max(Math.ceil(inviteRows.length / limit), 1),
        },
        stats: {
          members: activeReps.length,
          pendingInvites: teamInvites.filter(
            (invite) => invite.status === "pending",
          ).length,
          financeMembers: activeReps.filter((member) => member.financeAccess)
            .length,
        },
      });
    }
    if (path === "/team/invites" && method === "POST") {
      if (!profile.providerAccess?.flags?.canInviteTeam) {
        return json(
          route,
          { message: "Only the owner can manage the team" },
          403,
        );
      }
      const payload = request.postDataJSON() || {};
      const email = String(payload.email || "").trim().toLowerCase();
      const accessLevel = payload.accessLevel || "operations";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json(route, { message: "Enter a valid email address" }, 422);
      }
      if (!["operations", "operations_finance"].includes(accessLevel)) {
        return json(route, { message: "Choose a valid access level" }, 422);
      }
      if (
        teamMembers.some((member) => member.email.toLowerCase() === email)
      ) {
        return json(
          route,
          { message: "This person is already a member of your team" },
          409,
        );
      }
      if (email === "conflict@example.com") {
        return json(
          route,
          {
            message:
              "This email already belongs to another Germany Assist account. Use a different email address or contact support.",
          },
          409,
        );
      }
      let invite = teamInvites.find(
        (item) =>
          item.email.toLowerCase() === email && item.status === "pending",
      );
      invite = nextTeamInvite({
        email,
        accessLevel,
        existing: invite || null,
      });
      if (!teamInvites.includes(invite)) teamInvites.unshift(invite);
      const data = publicTeamInvite(invite, { withLink: true });
      return json(route, { data, link: data.link }, 201);
    }
    if (
      /^\/team\/invites\/[^/]+\/(resend|regenerate)$/.test(path) &&
      method === "POST"
    ) {
      if (!profile.providerAccess?.flags?.canInviteTeam) {
        return json(
          route,
          { message: "Only the owner can manage the team" },
          403,
        );
      }
      const id = decodeURIComponent(path.split("/")[3]);
      const invite = teamInvites.find((item) => item.id === id);
      if (!invite) return json(route, { message: "Invitation not found" }, 404);
      if (invite.status === "revoked") {
        return json(route, { message: "This invitation was revoked" }, 410);
      }
      nextTeamInvite({
        email: invite.email,
        accessLevel: invite.accessLevel,
        existing: invite,
      });
      const data = publicTeamInvite(invite, { withLink: true });
      return json(route, { data, link: data.link });
    }
    if (/^\/team\/invites\/[^/]+$/.test(path) && method === "DELETE") {
      if (!profile.providerAccess?.flags?.canInviteTeam) {
        return json(
          route,
          { message: "Only the owner can manage the team" },
          403,
        );
      }
      const id = decodeURIComponent(path.split("/").pop());
      const invite = teamInvites.find((item) => item.id === id);
      if (!invite) return json(route, { message: "Invitation not found" }, 404);
      invite.status = "revoked";
      return json(route, { data: publicTeamInvite(invite) });
    }
    if (/^\/team\/members\/[^/]+\/access$/.test(path) && method === "PATCH") {
      if (!profile.providerAccess?.flags?.canInviteTeam) {
        return json(
          route,
          { message: "Only the owner can manage the team" },
          403,
        );
      }
      const id = decodeURIComponent(path.split("/")[3]);
      const member = teamMembers.find((item) => item.id === id);
      if (!member) return json(route, { message: "Team member not found" }, 404);
      if (member.isOwner) {
        return json(
          route,
          { message: "The owner's access cannot be changed" },
          400,
        );
      }
      const payload = request.postDataJSON() || {};
      if (!["operations", "operations_finance"].includes(payload.accessLevel)) {
        return json(route, { message: "Choose a valid access level" }, 422);
      }
      member.accessLevel = payload.accessLevel;
      member.financeAccess = payload.accessLevel === "operations_finance";
      return json(route, { data: clone(member) });
    }
    if (/^\/team\/members\/[^/]+$/.test(path) && method === "DELETE") {
      if (!profile.providerAccess?.flags?.canInviteTeam) {
        return json(
          route,
          { message: "Only the owner can manage the team" },
          403,
        );
      }
      const id = decodeURIComponent(path.split("/").pop());
      const index = teamMembers.findIndex((item) => item.id === id);
      if (index < 0) {
        return json(route, { message: "Team member not found" }, 404);
      }
      if (teamMembers[index].isOwner) {
        return json(route, { message: "The owner cannot be removed" }, 400);
      }
      teamMembers.splice(index, 1);
      return json(route, { success: true, id, status: "removed" });
    }
    if (/^\/team\/join\/[^/]+$/.test(path) && method === "GET") {
      const token = decodeURIComponent(path.split("/")[3]);
      const result = resolveJoinInvite(token);
      return json(route, result.body, result.status);
    }
    if (/^\/team\/join\/[^/]+\/register$/.test(path) && method === "POST") {
      const token = decodeURIComponent(path.split("/")[3]);
      const result = resolveJoinInvite(token);
      if (result.status !== 200) return json(route, result.body, result.status);
      const invite = result.body;
      if (invite.accountState === "conflict") {
        return json(
          route,
          {
            success: false,
            message:
              "This email already belongs to another Germany Assist account.",
          },
          409,
        );
      }
      if (invite.accountState === "already_member") {
        return json(
          route,
          {
            success: false,
            message: "This person is already a member of your team",
          },
          409,
        );
      }
      const payload = request.postDataJSON() || {};
      const reactivated = invite.accountState === "inactive_member";
      return json(
        route,
        {
          user: {
            id: reactivated ? 8 : 20,
            firstName: payload.firstName || "",
            lastName: payload.lastName || "",
            name: [payload.firstName, payload.lastName]
              .filter(Boolean)
              .join(" "),
            email: invite.email,
            role: "service_provider_rep",
            relatedId: teamProvider.id,
            relatedType: "ServiceProvider",
            isVerified: reactivated,
          },
          requiresVerification: !reactivated,
          accountReactivated: reactivated,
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
    if (path === "/payouts/provider/withdrawals") {
      if (method === "POST") {
        const payload = request.postDataJSON() || {};
        if (payload.isFinalBalance === true) {
          logAccountDeletion({ type: "final-withdrawal", payload });
          const amount = Number(payload.amount);
          const timestamp = new Date().toISOString();
          const withdrawal = {
            id: `wd_final_${Date.now()}`,
            serviceProviderId: teamProvider.id,
            amount: Number.isFinite(amount) ? amount : 0,
            currency: configuredAccountDeletionPrecheck().currency || "eur",
            status: "requested",
            destination: null,
            reference: null,
            payoutReference: null,
            adminNote: null,
            isFinalBalance: true,
            createdAt: timestamp,
            updatedAt: timestamp,
          };
          return json(route, withdrawal, 201);
        }
      }
      return routeList(route, []);
    }
    if (path === "/settings/provider" || path === "/settings/provider/security") {
      if (options.failProviderSettings) {
        return json(route, { message: "Settings unavailable" }, 500);
      }
      if (method === "PUT" && path === "/settings/provider") {
        const payload = request.postDataJSON() || {};
        if (
          payload.notificationPreferences &&
          typeof payload.notificationPreferences === "object"
        ) {
          providerSettingsState.notificationPreferences = {
            ...providerSettingsState.notificationPreferences,
            ...clone(payload.notificationPreferences),
          };
        }
        if (payload.payoutMethod && typeof payload.payoutMethod === "object") {
          providerSettingsState.payoutMethod = {
            ...providerSettingsState.payoutMethod,
            ...clone(payload.payoutMethod),
          };
        }
        if (typeof payload.language === "string") {
          providerSettingsState.language = payload.language;
        }
        if (typeof payload.timezone === "string") {
          providerSettingsState.timezone = payload.timezone;
        }
        return json(route, clone(providerSettingsState));
      }
      return json(route, clone(providerSettingsState));
    }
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
    if (
      path === "/verification-requests/provider/profile" ||
      path === "/requests/provider/profile"
    ) {
      if (options.failVerificationProfile) {
        return json(route, { message: "Verification unavailable" }, 500);
      }
      const data =
        options.verificationRequests !== undefined
          ? clone(options.verificationRequests)
          : clone(approvedVerificationRequests);
      return json(route, { success: true, data });
    }
    if (path === "/user/onboarding" && method === "GET") {
      return json(route, {
        completed: true,
        completedAt: "2026-11-20T10:00:00.000Z",
        answers: {
          background: "skilled_worker",
          objective: "work",
          readiness: "ready_to_apply",
          germanLevel: "b1",
          englishLevel: "c1",
          city: "Berlin",
          nationality: null,
          countryOfResidence: null,
        },
      });
    }
    if (
      path === "/verification-requests/client/profile" &&
      method === "GET"
    ) {
      return json(route, {
        success: true,
        data: [
          {
            id: "req_client_identity",
            type: "identity",
            status: "pending",
            adminNote: null,
            assets: [],
            createdAt: "2026-11-25T10:00:00.000Z",
            updatedAt: "2026-11-25T10:00:00.000Z",
          },
        ],
      });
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
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const statusFilter = url.searchParams.get("status");
      const hasRecording = url.searchParams.get("hasRecording");
      const search = (url.searchParams.get("search") || "").toLowerCase();
      const calls = [adminCall].filter((call) => {
        if (statusFilter && call.status !== statusFilter) return false;
        if (hasRecording === "true" && !(call.recordings || []).length) return false;
        if (!search) return true;
        return (call.participants || []).some((participant) =>
          [participant.name, participant.email]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(search)),
        );
      });
      return json(route, {
        data: calls,
        total: calls.length,
        stats: {
          total: calls.length,
          recorded: calls.filter((call) => (call.recordings || []).length).length,
          totalDurationSeconds: calls.reduce(
            (sum, call) => sum + Number(call.durationSeconds || 0),
            0,
          ),
          missed: calls.filter((call) => call.status === "missed").length,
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
    if (path === "/notification" && method === "GET") {
      const isRead = String(url.searchParams.get("isRead") || "")
        .trim()
        .toLowerCase();
      const { categories, isUrgent } = parseNotificationCategoryQuery(
        url.searchParams.get("category"),
        url.searchParams.get("urgent"),
      );
      const from = parseNotificationDate(url.searchParams.get("from"));
      const to = parseNotificationDate(url.searchParams.get("to"));
      const filtered = visibleNotificationItems().filter((item) => {
        if (isRead === "false" && item.isRead) return false;
        if ((isRead === "true" || isRead === "read") && !item.isRead) {
          return false;
        }
        if (
          categories.length &&
          !categories.includes(notificationCategoryOf(item))
        ) {
          return false;
        }
        if (isUrgent !== null && notificationIsUrgent(item) !== isUrgent) {
          return false;
        }
        if (from !== null || to !== null) {
          const createdAt = new Date(item.createdAt).getTime();
          if (Number.isNaN(createdAt)) return false;
          if (from !== null && createdAt < from) return false;
          if (to !== null && createdAt >= to) return false;
        }
        return true;
      });
      const rawPage = Number(url.searchParams.get("page"));
      const pageNumber =
        Number.isFinite(rawPage) && rawPage >= 1 ? Math.trunc(rawPage) : 1;
      const rawLimit = Number(url.searchParams.get("limit"));
      const limit =
        Number.isFinite(rawLimit) && rawLimit >= 1
          ? Math.min(Math.trunc(rawLimit), 100)
          : 20;
      const start = (pageNumber - 1) * limit;
      const list = filtered.slice(start, start + limit);
      const { unread, categories: categoryCounts } = notificationCounts();
      return json(route, {
        notifications: list,
        meta: {
          total: filtered.length,
          pages: Math.max(1, Math.ceil(filtered.length / limit)),
          page: pageNumber,
          limit,
          unread,
          categories: categoryCounts,
        },
      });
    }
    if (path === "/notification/markAllAsRead" && method === "PUT") {
      const markedReadIds = [];
      visibleNotificationItems().forEach((item) => {
        if (item.isRead) return;
        item.isRead = true;
        markedReadIds.push(String(item.id));
      });
      return json(route, {
        success: true,
        markedReadCount: markedReadIds.length,
        markedReadIds,
      });
    }
    if (path === "/notification/updateRead" && method === "PUT") {
      const payload = request.postDataJSON() || {};
      const ids = (
        Array.isArray(payload.notificationIds) ? payload.notificationIds : []
      ).map(String);
      const markAs = payload.markAs === "unread" ? false : true;
      let updated = 0;
      visibleNotificationItems().forEach((item) => {
        if (!ids.includes(String(item.id))) return;
        if (Boolean(item.isRead) === markAs) return;
        item.isRead = markAs;
        updated += 1;
      });
      return json(route, { success: true, updated });
    }
    if (path.startsWith("/notification/")) return json(route, { success: true });

    // Account deletion: self-service grace period, precheck and cancellation
    if (
      (path === "/user/account-deletion" ||
        path === "/user/account-deletion/") &&
      method === "GET"
    ) {
      if (role === "guest") {
        return json(route, { success: false, message: "Unauthorized" }, 401);
      }
      const request = currentDeletionRequest
        ? clone(currentDeletionRequest)
        : null;
      return json(route, {
        success: true,
        data: {
          request,
          gracePeriodDays: ACCOUNT_DELETION_GRACE_DAYS,
          gracePeriodHours: ACCOUNT_DELETION_GRACE_HOURS,
          deactivated: isActiveDeletionRequest(request),
        },
      });
    }
    if (
      (path === "/user/account-deletion/precheck" ||
        path === "/user/account-deletion/precheck/") &&
      method === "GET"
    ) {
      if (role === "guest") {
        return json(route, { success: false, message: "Unauthorized" }, 401);
      }
      return json(route, {
        success: true,
        data: currentAccountDeletionPrecheck(),
      });
    }
    if (
      (path === "/user/account-deletion/reauth-code" ||
        path === "/user/account-deletion/reauth-code/") &&
      method === "POST"
    ) {
      if (role === "guest") {
        return json(route, { success: false, message: "Unauthorized" }, 401);
      }
      const payload = request.postDataJSON() || {};
      logAccountDeletion({ type: "reauth-code", payload });
      return json(route, {
        success: true,
        message: "Verification code sent to your email.",
      });
    }
    if (
      (path === "/user/account-deletion/cancel" ||
        path === "/user/account-deletion/cancel/") &&
      method === "POST"
    ) {
      if (role === "guest") {
        return json(route, { success: false, message: "Unauthorized" }, 401);
      }
      const payload = request.postDataJSON() || {};
      logAccountDeletion({ type: "cancel", payload });
      if (!isActiveDeletionRequest(currentDeletionRequest)) {
        return json(
          route,
          { success: false, message: "No active account deletion request" },
          404,
        );
      }
      const timestamp = new Date().toISOString();
      const cancelled = normaliseDeletionRequest({
        ...currentDeletionRequest,
        status: "cancelled",
        cancelledAt: timestamp,
        cancelledBy: "user",
        updatedAt: timestamp,
        timeRemainingMs: 0,
      });
      currentDeletionRequest = null;
      return json(route, { success: true, data: clone(cancelled) });
    }
    if (
      (path === "/user/account-deletion" ||
        path === "/user/account-deletion/") &&
      method === "POST"
    ) {
      if (role === "guest") {
        return json(route, { success: false, message: "Unauthorized" }, 401);
      }
      if (isAdminAccountDeletion) {
        return json(
          route,
          {
            success: false,
            code: "ADMIN_NOT_ELIGIBLE",
            message:
              "Administrator accounts cannot use self-service account deletion.",
          },
          403,
        );
      }
      const payload = request.postDataJSON() || {};
      logAccountDeletion({ type: "submit", payload });
      const locale = ["en", "de", "ar"].includes(payload.locale)
        ? payload.locale
        : "en";
      const reasonCategory =
        typeof payload.reasonCategory === "string"
          ? payload.reasonCategory.trim()
          : "";
      const reasonText =
        typeof payload.reasonText === "string" ? payload.reasonText.trim() : "";
      const confirmationPhrase =
        typeof payload.confirmationPhrase === "string"
          ? payload.confirmationPhrase.trim()
          : "";
      const precheck = configuredAccountDeletionPrecheck();
      if (!ACCOUNT_DELETION_REASONS.includes(reasonCategory)) {
        return json(
          route,
          { success: false, message: "Invalid reason category" },
          422,
        );
      }
      if (reasonCategory === "other" && !reasonText) {
        return json(
          route,
          { success: false, message: "Please describe your reason" },
          422,
        );
      }
      if (reasonText.length > 500) {
        return json(
          route,
          {
            success: false,
            message: "Reason text must be 500 characters or fewer",
          },
          422,
        );
      }
      if (
        !confirmationPhrase ||
        confirmationPhrase !==
          (ACCOUNT_DELETION_PHRASES[locale] ||
            ACCOUNT_DELETION_PHRASES.en)
      ) {
        return json(
          route,
          {
            success: false,
            message: "Please type the exact confirmation phrase.",
          },
          422,
        );
      }
      const acknowledgements = payload.acknowledgements;
      if (
        !acknowledgements ||
        acknowledgements.gracePeriod !== true ||
        acknowledgements.immediateDeactivation !== true ||
        acknowledgements.financialRecordsRetained !== true
      ) {
        return json(
          route,
          { success: false, message: "All acknowledgements must be accepted" },
          422,
        );
      }
      if (
        precheck.reAuth.requiresPassword &&
        (typeof payload.password !== "string" || !payload.password)
      ) {
        return json(
          route,
          { success: false, message: "Enter your current password." },
          422,
        );
      }
      if (
        precheck.reAuth.requiresEmailCode &&
        (typeof payload.emailCode !== "string" || !payload.emailCode.trim())
      ) {
        return json(
          route,
          { success: false, message: "Enter the email verification code." },
          422,
        );
      }
      if (
        precheck.reAuth.requiresTotp &&
        (typeof payload.totpCode !== "string" ||
          !/^\d{6}$/.test(payload.totpCode.trim()))
      ) {
        return json(
          route,
          { success: false, message: "Enter a valid authenticator code." },
          422,
        );
      }
      if (isActiveDeletionRequest(currentDeletionRequest)) {
        return json(route, {
          success: true,
          duplicate: true,
          data: clone(currentDeletionRequest),
        });
      }
      if (precheck.blockers.length > 0) {
        return json(
          route,
          {
            success: false,
            message: "Resolve the blockers below before requesting deletion.",
            blockers: precheck.blockers,
          },
          409,
        );
      }
      const timestamp = new Date();
      const requestedAt = timestamp.toISOString();
      const scheduledFor = new Date(
        timestamp.getTime() + ACCOUNT_DELETION_GRACE_MS,
      ).toISOString();
      const created = normaliseDeletionRequest(
        {
          id: `adr_self_${Date.now()}`,
          status: "scheduled",
          reasonCategory,
          reasonText,
          requestedAt,
          scheduledFor,
          timeRemainingMs: ACCOUNT_DELETION_GRACE_MS,
          createdAt: requestedAt,
          updatedAt: requestedAt,
        },
        { id: "adr_self_new" },
      );
      currentDeletionRequest = created;
      return json(route, { success: true, data: clone(created) }, 201);
    }

    // Account deletion: admin queue and detail actions
    if (
      (path === "/admin/account-deletions" ||
        path === "/admin/account-deletions/") &&
      method === "GET"
    ) {
      if (!isAdminAccountDeletion) {
        return json(route, { success: false, message: "Improper Role" }, 403);
      }
      const statusFilter = (url.searchParams.get("status") || "").trim();
      const search = (url.searchParams.get("search") || "")
        .trim()
        .toLowerCase();
      const page = Math.max(Number(url.searchParams.get("page")) || 1, 1);
      const limit = Math.min(
        Math.max(Number(url.searchParams.get("limit")) || 20, 1),
        100,
      );
      const counts = {
        scheduled: 0,
        blocked: 0,
        completed: 0,
        cancelled: 0,
      };
      adminAccountDeletionRows.forEach((row) => {
        if (Object.prototype.hasOwnProperty.call(counts, row.status)) {
          counts[row.status] += 1;
        }
      });
      const filtered = adminAccountDeletionRows.filter((row) => {
        if (
          statusFilter &&
          statusFilter !== "all" &&
          row.status !== statusFilter
        ) {
          return false;
        }
        if (!search) return true;
        const haystack = [
          row.id,
          row.user?.name,
          row.user?.email,
          row.reasonText,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(search);
      });
      const start = (page - 1) * limit;
      const rows = filtered
        .slice(start, start + limit)
        .map(adminDeletionRowPayload);
      return json(route, {
        success: true,
        data: rows,
        meta: {
          page,
          limit,
          total: filtered.length,
          totalPages: Math.max(Math.ceil(filtered.length / limit), 1),
          counts,
        },
      });
    }
    if (
      /^\/admin\/account-deletions\/[^/]+\/note$/.test(path) &&
      method === "POST"
    ) {
      if (!isAdminAccountDeletion) {
        return json(route, { success: false, message: "Improper Role" }, 403);
      }
      const id = decodeURIComponent(path.split("/")[3]);
      const payload = request.postDataJSON() || {};
      logAdminAccountDeletion({ type: "note", id, payload });
      const row = findAdminDeletionRow(id);
      if (!row) {
        return json(
          route,
          { success: false, message: "Account deletion request not found" },
          404,
        );
      }
      const note = typeof payload.note === "string" ? payload.note.trim() : "";
      if (!note || note.length > 1000) {
        return json(
          route,
          {
            success: false,
            message: "Note is required and must be 1000 characters or fewer",
          },
          422,
        );
      }
      const timestamp = new Date().toISOString();
      const adminId = profile.id ?? 1;
      const existingNotes = Array.isArray(row.adminNotes)
        ? clone(row.adminNotes)
        : [];
      const noteEntry = { note, adminId, createdAt: timestamp };
      row.adminNotes = [...existingNotes, noteEntry];
      row.adminNote = note;
      row.updatedAt = timestamp;
      row.auditHistory = [
        ...(Array.isArray(row.auditHistory) ? row.auditHistory : []),
        {
          id: `audit_note_${Date.now()}`,
          action: "ACCOUNT_DELETION_NOTE_ADDED",
          reason: note,
          actorType: profile.role === "super_admin" ? "super_admin" : "admin",
          actorId: adminId,
          oldValue: { adminNotes: existingNotes },
          newValue: { adminNotes: row.adminNotes },
          entityType: "account_deletion_request",
          entityId: row.id,
          createdAt: timestamp,
        },
      ];
      return json(route, { success: true, data: clone(row) });
    }
    if (
      /^\/admin\/account-deletions\/[^/]+\/cancel$/.test(path) &&
      method === "POST"
    ) {
      if (!isAdminAccountDeletion) {
        return json(route, { success: false, message: "Improper Role" }, 403);
      }
      const id = decodeURIComponent(path.split("/")[3]);
      const payload = request.postDataJSON() || {};
      logAdminAccountDeletion({ type: "cancel", id, payload });
      const row = findAdminDeletionRow(id);
      if (!row) {
        return json(
          route,
          { success: false, message: "Account deletion request not found" },
          404,
        );
      }
      const note = typeof payload.note === "string" ? payload.note.trim() : "";
      if (!note || note.length > 1000) {
        return json(
          route,
          {
            success: false,
            message: "Note is required and must be 1000 characters or fewer",
          },
          422,
        );
      }
      if (!isActiveDeletionRequest(row)) {
        return json(
          route,
          {
            success: false,
            message: "This request can no longer be cancelled.",
          },
          409,
        );
      }
      const timestamp = new Date().toISOString();
      const adminId = profile.id ?? 1;
      const previousStatus = row.status;
      row.status = "cancelled";
      row.cancelledAt = timestamp;
      row.cancelledBy = "admin";
      row.cancelledByAdminId = adminId;
      row.adminNote = note;
      row.blockers = [];
      row.blockersCount = 0;
      row.timeRemainingMs = 0;
      row.updatedAt = timestamp;
      row.auditHistory = [
        ...(Array.isArray(row.auditHistory) ? row.auditHistory : []),
        {
          id: `audit_cancel_${Date.now()}`,
          action: "ACCOUNT_DELETION_CANCELLED_BY_ADMIN",
          reason: note,
          actorType: profile.role === "super_admin" ? "super_admin" : "admin",
          actorId: adminId,
          oldValue: { status: previousStatus },
          newValue: { status: "cancelled" },
          entityType: "account_deletion_request",
          entityId: row.id,
          createdAt: timestamp,
        },
      ];
      return json(route, {
        success: true,
        data: adminDeletionRowPayload(row),
      });
    }
    if (
      /^\/admin\/account-deletions\/[^/]+$/.test(path) &&
      method === "GET"
    ) {
      if (!isAdminAccountDeletion) {
        return json(route, { success: false, message: "Improper Role" }, 403);
      }
      const id = decodeURIComponent(path.split("/").pop());
      const row = findAdminDeletionRow(id);
      if (!row) {
        return json(
          route,
          { success: false, message: "Account deletion request not found" },
          404,
        );
      }
      return json(route, {
        success: true,
        data: adminDeletionRowPayload(row),
      });
    }

    // Support reports: reporter composer, reporter history and admin queue
    if ((path === "/reports" || path === "/reports/") && method === "POST") {
      if (role === "guest") {
        return json(route, { success: false, message: "Unauthorized" }, 401);
      }
      const payload = request.postDataJSON() || {};
      if (Array.isArray(options.supportSubmitLog)) {
        options.supportSubmitLog.push(clone(payload));
      }
      const configuredError = options.supportSubmitError;
      const errorStatus =
        typeof configuredError === "number"
          ? configuredError
          : configuredError && typeof configuredError === "object"
            ? Number(configuredError.status) || 500
            : options.failSupportSubmit
              ? 500
              : 0;
      if (errorStatus) {
        const rawMessage =
          options.supportSubmitErrorMessage ||
          (errorStatus === 429
            ? "Too many requests. Please try again later."
            : errorStatus === 422
              ? "Validation failed: subject is invalid."
              : "We could not deliver your report by email. Contact amer@germany-assist.de or amr@germany-assist.de.");
        return json(route, { success: false, message: rawMessage }, errorStatus);
      }
      supportReportSeq += 1;
      supportIdSeq += 1;
      const reference = supportReference();
      const timestamp = new Date().toISOString();
      const created = normalizeSupportReport({
        id: `rpt_new_${supportIdSeq}`,
        reference,
        category: payload.category,
        subject: String(payload.subject ?? "").trim(),
        message: String(payload.message ?? "").trim(),
        status: "received",
        sourcePath: payload.sourcePath ?? null,
        orderId: payload.orderId ?? null,
        serviceId: payload.serviceId ?? null,
        context: payload.context ?? null,
        internalNote: "",
        reporter: supportReporter,
        reporterRole: supportReporter.role,
        providerName: providerNameForProfile,
        notificationFailedAt: null,
        resolvedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      supportReportsData.unshift(created);
      return json(
        route,
        { success: true, reference, data: supportReportMine(created) },
        201,
      );
    }
    if (
      (path === "/reports/mine" || path === "/reports/mine/") &&
      method === "GET"
    ) {
      if (role === "guest") {
        return json(route, { success: false, message: "Unauthorized" }, 401);
      }
      const mine = sortSupportReports(
        supportReportsData.filter(
          (report) =>
            String(report.reporter?.id ?? "") === String(profile.id ?? "") ||
            (report.reporter?.email &&
              report.reporter.email === profile.email),
        ),
      )
        .slice(0, 20)
        .map(supportReportMine);
      return json(route, { success: true, data: mine });
    }
    if (
      (path === "/reports/admin" || path === "/reports/admin/") &&
      method === "GET"
    ) {
      if (!isAdminRole) {
        return json(route, { success: false, message: "Improper Role" }, 403);
      }
      const statusFilter = (url.searchParams.get("status") || "").trim();
      const categoryFilter = (url.searchParams.get("category") || "").trim();
      const searchQuery = (url.searchParams.get("q") || "").trim().toLowerCase();
      const page = Math.max(Number(url.searchParams.get("page")) || 1, 1);
      const limit = Math.min(
        Math.max(Number(url.searchParams.get("limit")) || 20, 1),
        100,
      );
      const matchesQuery = (report) => {
        if (!searchQuery) return true;
        const haystack = [
          report.reference,
          report.subject,
          report.message,
          report.reporter?.name,
          report.reporter?.email,
          report.providerName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(searchQuery);
      };
      const baseFiltered = sortSupportReports(
        supportReportsData.filter(
          (report) =>
            (!categoryFilter ||
              categoryFilter === "all" ||
              report.category === categoryFilter) &&
            matchesQuery(report),
        ),
      );
      const statusFiltered = baseFiltered.filter(
        (report) =>
          !statusFilter ||
          statusFilter === "all" ||
          report.status === statusFilter,
      );
      const start = (page - 1) * limit;
      const rows = statusFiltered
        .slice(start, start + limit)
        .map(supportReportAdminRow);
      const counts = baseFiltered.reduce(
        (acc, report) => {
          acc.all += 1;
          if (Object.prototype.hasOwnProperty.call(acc, report.status)) {
            acc[report.status] += 1;
          }
          return acc;
        },
        { all: 0, received: 0, in_review: 0, resolved: 0 },
      );
      return json(route, {
        success: true,
        data: rows,
        meta: {
          page,
          limit,
          total: statusFiltered.length,
          totalPages: Math.max(Math.ceil(statusFiltered.length / limit), 1),
          counts,
        },
      });
    }
    if (/^\/reports\/admin\/[^/]+$/.test(path) && method === "GET") {
      if (!isAdminRole) {
        return json(route, { success: false, message: "Improper Role" }, 403);
      }
      const id = decodeURIComponent(path.split("/").pop());
      const report = supportReportsData.find(
        (item) => String(item.id) === id || String(item.reference) === id,
      );
      if (!report) {
        return json(route, { success: false, message: "Report not found" }, 404);
      }
      return json(route, { success: true, data: supportReportFull(report) });
    }
    if (/^\/reports\/admin\/[^/]+$/.test(path) && method === "PATCH") {
      if (!isAdminRole) {
        return json(route, { success: false, message: "Improper Role" }, 403);
      }
      const id = decodeURIComponent(path.split("/").pop());
      const report = supportReportsData.find(
        (item) => String(item.id) === id || String(item.reference) === id,
      );
      if (!report) {
        return json(route, { success: false, message: "Report not found" }, 404);
      }
      const payload = request.postDataJSON() || {};
      if (Array.isArray(options.supportPatchLog)) {
        options.supportPatchLog.push({ id, payload: clone(payload) });
      }
      const nextStatus = payload.status;
      if (nextStatus !== undefined && nextStatus !== report.status) {
        const allowedTransitions = {
          received: ["in_review"],
          in_review: ["resolved"],
          resolved: ["in_review"],
        };
        const allowed = allowedTransitions[report.status] || [];
        if (!allowed.includes(nextStatus)) {
          return json(
            route,
            { success: false, message: "Invalid status transition" },
            409,
          );
        }
        report.status = nextStatus;
        if (nextStatus === "resolved") {
          report.resolvedAt = new Date().toISOString();
        } else {
          report.resolvedAt = null;
        }
      }
      if (payload.internalNote !== undefined) {
        report.internalNote =
          payload.internalNote == null ? "" : String(payload.internalNote);
      }
      report.updatedAt = new Date().toISOString();
      return json(route, { success: true, data: supportReportFull(report) });
    }

    // Admin changelog
    if (path === "/changelog" || path === "/changelog/") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { success: false, message: "Improper Role" }, 403);
      }
      return json(route, { success: true, data: changelogPayload });
    }

    // Admin overview and order registry
    if (path === "/order/admin" && method === "GET") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const statusFilter = url.searchParams.get("status");
      const typeFilter = url.searchParams.get("type");
      const orderIdFilter = url.searchParams.get("orderId");
      const serviceProviderFilter = url.searchParams.get("serviceProviderId");
      const onlyDisputed =
        url.searchParams.get("onlyDisputed") === "true" ||
        url.searchParams.get("disputed") === "true";
      const disputeStatus = url.searchParams.get("disputeStatus");
      const search = (url.searchParams.get("search") || "")
        .trim()
        .toLowerCase();
      let rows = adminOrdersData.filter((order) => {
        if (statusFilter && order.status !== statusFilter) return false;
        if (typeFilter && order.serviceType !== typeFilter) return false;
        if (orderIdFilter && order.orderId !== orderIdFilter) return false;
        if (
          serviceProviderFilter &&
          order.provider?.id !== serviceProviderFilter
        ) {
          return false;
        }
        if (onlyDisputed && !order.dispute) return false;
        if (disputeStatus) {
          const status = String(order.dispute?.status || "");
          if (disputeStatus === "active") {
            if (!["open", "in_review"].includes(status)) return false;
          } else if (disputeStatus === "cancelled") {
            if (
              status !== "resolved" ||
              order.dispute?.resolution !== "cancelled"
            ) {
              return false;
            }
          } else if (["open", "in_review", "resolved"].includes(disputeStatus)) {
            if (status !== disputeStatus) return false;
          } else {
            return false;
          }
        }
        if (search) {
          const haystack = [
            order.orderId,
            order.serviceTitle,
            order.client?.name,
            order.client?.email,
            order.provider?.name,
          ]
            .filter(Boolean)
            .map((value) => String(value).toLowerCase());
          if (!haystack.some((value) => value.includes(search))) return false;
        }
        return true;
      });
      rows = [...rows].sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime(),
      );
      const page = Math.max(Number(url.searchParams.get("page")) || 1, 1);
      const limit = Math.min(
        Math.max(Number(url.searchParams.get("limit")) || 20, 1),
        100,
      );
      const total = rows.length;
      const totalPages = Math.max(Math.ceil(total / limit), 1);
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      const data = rows.slice(start, start + limit);
      return json(route, {
        data,
        meta: {
          page: safePage,
          limit,
          total,
          totalPages,
        },
      });
    }
    if (/^\/order\/admin\/[^/]+$/.test(path) && method === "GET") {
      const id = decodeURIComponent(path.split("/").pop());
      const order = adminOrdersData.find((item) => item.orderId === id);
      if (!order) return json(route, { message: "Order not found" }, 404);
      return json(route, {
        ...order,
        provider: order.provider
          ? {
              id: order.provider.id || "prov_1",
              name: order.provider.name || null,
              image: order.provider.image ?? null,
              isVerified: Boolean(order.provider.isVerified),
            }
          : null,
        payoutId: order.payoutId ?? null,
        payoutStatus: order.payoutStatus ?? null,
        amountToPay: order.amountToPay ?? null,
        payout: order.payout ?? null,
      });
    }
    if (path === "/payouts/admin/withdrawals" && method === "GET") {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const statusFilter = url.searchParams.get("status");
      const rows = adminWithdrawalsData.filter(
        (row) => !statusFilter || row.status === statusFilter,
      );
      return json(route, {
        data: rows,
        meta: { page: 1, totalPages: 1, total: rows.length },
      });
    }
    if (
      /^\/payouts\/admin\/withdrawals\/[^/]+\/(approve|pay|reject)$/.test(path) &&
      method === "PATCH"
    ) {
      const [, , , , id, action] = path.split("/");
      const payload = request.postDataJSON() || {};
      const target =
        adminWithdrawalsData.find((row) => row.id === id) ||
        adminWithdrawalsData[0];
      if (action === "approve") target.status = "processing";
      if (action === "pay") {
        target.status = "paid";
        if (payload.reference) target.payoutReference = payload.reference;
      }
      if (action === "reject") target.status = "failed";
      if (payload.adminNote !== undefined) target.adminNote = payload.adminNote || null;
      target.updatedAt = now;
      return json(route, target);
    }
    if (
      path === "/requests/admin" ||
      path === "/verification-requests/admin"
    ) {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const status = url.searchParams.get("status");
      const type = url.searchParams.get("type");
      const counts = verificationData.reduce(
        (acc, item) => {
          acc[item.status] += 1;
          return acc;
        },
        { pending: 0, approved: 0, adminRequest: 0, rejected: 0 },
      );
      const matching = verificationData.filter(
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
      /^\/requests\/admin\/[^/]+$/.test(path) &&
      method === "PUT"
    ) {
      if (!["admin", "super_admin"].includes(role)) {
        return json(route, { message: "Improper Role" }, 403);
      }
      const id = decodeURIComponent(path.split("/").pop());
      const payload = request.postDataJSON() || {};
      const target = verificationData.find((item) => item.id === id);
      if (!target) return json(route, { message: "failed to update request" }, 404);
      if (
        payload.status === "approved" &&
        target.type === "category" &&
        target.identityApproved === false
      ) {
        return json(
          route,
          {
            message:
              "Identity verification must be approved before the category request can be approved",
          },
          409,
        );
      }
      target.status = payload.status || target.status;
      target.adminNote = payload.adminNote ?? target.adminNote;
      if (payload.status === "approved" && target.type === "identity") {
        verificationData
          .filter((item) => item.serviceProviderId === target.serviceProviderId)
          .forEach((item) => {
            if (item.type !== "identity") item.identityApproved = true;
          });
      }
      return json(route, {
        success: true,
        message: "Successfully updated the request",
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
    if (path.startsWith("/review/eligibility/")) {
      return json(route, { canReview: Boolean(options.reviewEligible) });
    }
    if (path.startsWith("/review/serviceUser/")) return json(route, null);
    if (path.startsWith("/review/service/")) return routeList(route, []);

    // Affiliate program (ADR 0014)
    if (path.startsWith("/affiliates/referral/")) {
      const code = decodeURIComponent(path.split("/").pop() || "");
      const valid = code === "refmock1234" || code === affiliateOverview.profile.referralCode;
      return json(route, { valid: Boolean(valid) });
    }
    if (path.startsWith("/affiliates/invite/")) {
      const code = decodeURIComponent(path.split("/").pop() || "");
      if (code === "invitemock1" || code === "valid-invite") {
        return json(route, { valid: true, email: "invited@example.com", commissionRate: null });
      }
      return json(route, { valid: false });
    }
    if (path === "/auth/affiliate-signup" && method === "POST") {
      const body = request.postDataJSON() || {};
      if (Array.isArray(options.affiliateSignupLog)) {
        options.affiliateSignupLog.push(body);
      }
      if (!body.inviteCode || body.inviteCode === "does-not-exist") {
        return json(route, { message: "This affiliate invite is not valid or has already been used." }, 410);
      }
      return json(
        route,
        {
          user: { ...affiliateProfile, email: body.email || affiliateProfile.email },
          accessToken: sessionToken,
        },
        201,
      );
    }
    if (path === "/affiliates/portal/overview" && method === "GET") {
      return json(route, affiliateOverview);
    }
    if (path === "/affiliates/portal/commissions" && method === "GET") {
      return json(route, {
        data: affiliateCommissionRows,
        meta: { page: 1, totalPages: 1, total: affiliateCommissionRows.length },
      });
    }
    if (path === "/affiliates/portal/referrals" && method === "GET") {
      // ADR 0018 D1: populated by default, honest empty state on request.
      const fixture = options.affiliateReferralsEmpty
        ? affiliateReferralsEmpty
        : affiliateReferrals;
      return json(route, clone(fixture));
    }
    if (path === "/affiliates/portal/payouts" && method === "GET") {
      return json(route, affiliatePayouts);
    }
    if (path === "/affiliates/portal/payout-method" && method === "PUT") {
      const body = request.postDataJSON() || {};
      if (!/^DE/i.test(String(body.iban || ""))) {
        return json(route, { message: "Enter a valid IBAN." }, 422);
      }
      return json(route, {
        payoutMethod: {
          bank: body.bank || "",
          holder: body.holder || "",
          iban: "DE••••3000",
          hasIban: true,
        },
      });
    }
    if (path === "/affiliates/admin/affiliates" && method === "GET") {
      return json(route, {
        data: adminAffiliateRows,
        meta: { page: 1, totalPages: 1, total: adminAffiliateRows.length },
      });
    }
    if (/^\/affiliates\/admin\/affiliates\/\d+$/.test(path) && method === "GET") {
      return json(route, adminAffiliateDetail);
    }
    if (/^\/affiliates\/admin\/affiliates\/\d+\/status$/.test(path) && method === "POST") {
      const body = request.postDataJSON() || {};
      return json(route, { id: adminAffiliateDetail.id, status: body.status });
    }
    if (path === "/affiliates/admin/payout-batches" && method === "GET") {
      return json(route, {
        data: adminAffiliateBatches,
        meta: { page: 1, totalPages: 1, total: adminAffiliateBatches.length },
      });
    }
    if (/^\/affiliates\/admin\/payout-batches\/\d+\/mark-paid$/.test(path) && method === "POST") {
      const body = request.postDataJSON() || {};
      if (!body.reference) {
        return json(route, { message: "Bank transfer reference is required" }, 422);
      }
      return json(route, { id: 2, status: "paid", reference: body.reference, paidAt: now });
    }
    if (/^\/affiliates\/admin\/payout-batches\/\d+\/mark-failed$/.test(path) && method === "POST") {
      const body = request.postDataJSON() || {};
      if (!body.adminNote) {
        return json(route, { message: "A note is required when marking a payout as failed" }, 422);
      }
      return json(route, { id: 2, status: "failed" });
    }
    if (path === "/affiliates/admin/invites" && method === "GET") {
      return json(route, { data: adminAffiliateInvites });
    }
    if (path === "/affiliates/admin/invites" && method === "POST") {
      const body = request.postDataJSON() || {};
      return json(
        route,
        {
          id: 2,
          code: "newinvite123",
          email: body.email || null,
          commissionRate: body.commissionRate ?? null,
          status: "pending",
          signupUrl: "http://localhost:4173/affiliate-signup/newinvite123",
        },
        201,
      );
    }
    if (/^\/affiliates\/admin\/invites\/\d+\/revoke$/.test(path) && method === "POST") {
      return json(route, { id: 1, status: "revoked" });
    }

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
