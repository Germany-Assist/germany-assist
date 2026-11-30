import { sequelize } from "../../configs/database.js";
import db from "../index.js";
import bcryptUtil from "../../utils/bcrypt.util.js";
import { v4 as uuidv4 } from "uuid";

/**
 * Deterministic development accounts and the data linked to them.
 * Runs after the random test data seed so every dashboard has content.
 *
 * Accounts (all verified, safe to log in with):
 *   druid@germanyassist.dev    / Druid@2026    -> super_admin (your account)
 *   admin@germanyassist.dev    / Admin@2026    -> admin
 *   client@germanyassist.dev   / Client@2026   -> client (has orders, favorites, reviews, disputes)
 *   provider@germanyassist.dev / Provider@2026 -> service_provider_root (owns a provider with services)
 *   provider.rep@germanyassist.dev / ProviderRep@2026 -> service_provider_rep (same provider)
 *   employer@germanyassist.dev / Employer@2026 -> employer_root (owns an employer)
 *   employer.rep@germanyassist.dev / EmployerRep@2026 -> employer_rep (same employer)
 */

const ACCOUNTS = {
  druid: {
    email: "druid@germanyassist.dev",
    password: "Druid@2026",
    firstName: "Druid",
    lastName: "Dev",
    role: "super_admin",
  },
  admin: {
    email: "admin@germanyassist.dev",
    password: "Admin@2026",
    firstName: "Anna",
    lastName: "Admin",
    role: "admin",
  },
  client: {
    email: "client@germanyassist.dev",
    password: "Client@2026",
    firstName: "Max",
    lastName: "Mustermann",
    role: "client",
  },
  provider: {
    email: "provider@germanyassist.dev",
    password: "Provider@2026",
    firstName: "Lena",
    lastName: "Schneider",
    role: "service_provider_root",
  },
  providerRep: {
    email: "provider.rep@germanyassist.dev",
    password: "ProviderRep@2026",
    firstName: "Jonas",
    lastName: "Rep",
    role: "service_provider_rep",
  },
  employer: {
    email: "employer@germanyassist.dev",
    password: "Employer@2026",
    firstName: "Stefan",
    lastName: "Wagner",
    role: "employer_root",
  },
  employerRep: {
    email: "employer.rep@germanyassist.dev",
    password: "EmployerRep@2026",
    firstName: "Nina",
    lastName: "Rep",
    role: "employer_rep",
  },
};

const dateOnlyFromNow = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

async function upsertUser({ email, password, firstName, lastName, dob }) {
  let user = await db.User.findOne({ where: { email } });
  if (!user) {
    user = await db.User.create({
      email,
      password: bcryptUtil.hashPassword(password),
      firstName,
      lastName,
      dob,
      isVerified: true,
      isRoot: false,
    });
  }
  return user;
}

export default async function seedDevAccounts() {
  console.log("👤 Seeding deterministic dev accounts...");

  const accounts = {};
  for (const [key, account] of Object.entries(ACCOUNTS)) {
    accounts[key] = await upsertUser({
      ...account,
      dob: new Date(1990, 0, 1),
    });
  }

  // Business entities owned by the demo accounts (resolved unconditionally so
  // re-running the seed after a partial failure still works)
  const [provider] = await db.ServiceProvider.findOrCreate({
    where: { email: "hello@berlin-relocation.dev" },
    defaults: {
      name: "Berlin Relocation Experts",
      type: "company",
      about:
        "Boutique relocation agency helping newcomers settle in Berlin. Visa, housing, registration and language support. End-to-end relocation services for expats moving to Germany: visa applications, apartment hunting, city registration (Anmeldung), bank accounts and integration coaching.",
      email: "hello@berlin-relocation.dev",
      phoneNumber: "+493012345678",
      image: "https://picsum.photos/seed/berlin-relocation/400/400",
      isVerified: true,
      rating: 4.8,
      totalReviews: 27,
    },
  });
  const [employer] = await db.Employer.findOrCreate({
    where: { email: "jobs@munichtech.dev" },
    defaults: {
      name: "MunichTech GmbH",
      about:
        "Software company hiring international engineers and supporting relocation to Munich.",
      description:
        "MunichTech hires engineers from all over the world and offers visa sponsorship, relocation support and German courses.",
      email: "jobs@munichtech.dev",
      phoneNumber: "+498912345678",
      image: "https://picsum.photos/seed/munichtech/400/400",
      isVerified: true,
      views: 87,
      rating: 4.6,
      totalReviews: 12,
    },
  });
  accounts.provider.serviceProvider = provider;
  accounts.employer.employer = employer;

  // Roles (skip when already assigned, e.g. re-running the seed)
  for (const [key, account] of Object.entries(ACCOUNTS)) {
    const user = accounts[key];
    const existingRole = await db.UserRole.findOne({
      where: { userId: user.id, role: account.role },
    });
    if (existingRole) continue;

    let relatedId = null;
    let relatedType = null;

    if (
      account.role === "service_provider_root" ||
      account.role === "service_provider_rep"
    ) {
      relatedId = provider.id;
      relatedType = "ServiceProvider";
    }

    await db.UserRole.create({
      userId: user.id,
      role: account.role,
      relatedId,
      relatedType,
    });
  }

  const client = accounts.client;
  const providerUser = accounts.provider;

  // User profiles
  await db.UserProfile.findOrCreate({
    where: { userId: client.id },
    defaults: {
      userId: client.id,
      nationality: "Egypt",
      countryOfResidence: "Germany",
      phoneNumber: "+4915112345678",
    },
  });
  await db.UserProfile.findOrCreate({
    where: { userId: accounts.druid.id },
    defaults: {
      userId: accounts.druid.id,
      nationality: "Germany",
      countryOfResidence: "Germany",
      phoneNumber: "+4915198765432",
    },
  });

  // Services owned by the provider account (approved + published so the client can order them)
  const subcategories = await db.Subcategory.findAll({ order: [["id", "ASC"]], limit: 6 });
  const serviceDefs = [
    {
      title: "Visa Application Assistance",
      description:
        "Full support preparing and submitting your German visa application, including document checklists and embassy appointment booking.",
      price: 249.0,
      type: "oneTime",
    },
    {
      title: "Apartment Finding Service",
      description:
        "We shortlist flats, accompany you to viewings and review your rental contract before you sign.",
      price: 399.0,
      type: "oneTime",
    },
    {
      title: "City Registration (Anmeldung)",
      description:
        "Guided Anmeldung appointment: documents, translation and a person who joins you at the Bürgeramt.",
      price: 89.0,
      type: "oneTime",
    },
    {
      title: "German Language Coaching (Monthly)",
      description:
        "Four 60-minute 1:1 sessions per month with a certified tutor, tailored to your level.",
      price: 159.0,
      type: "timeline",
    },
    {
      title: "Bank Account Setup Help",
      description:
        "Step-by-step help opening a German bank account, including document preparation.",
      price: 49.0,
      type: "oneTime",
    },
    {
      title: "Relocation All-in-One Package",
      description:
        "Visa, housing, registration, insurance and utilities handled as one coordinated package.",
      price: 899.0,
      type: "oneTime",
    },
  ];

  const createdServices = [];
  for (const [i, def] of serviceDefs.entries()) {
    const { price, ...serviceFields } = def;
    const [service] = await db.Service.findOrCreate({
      where: { title: def.title, userId: providerUser.id },
      defaults: {
        ...serviceFields,
        userId: providerUser.id,
        serviceProviderId: provider.id,
        subcategoryId:
          subcategories[i % subcategories.length]?.id ?? subcategories[0].id,
        views: 40 + i * 9,
        rating: 4.5,
        totalReviews: 3,
        status: "approved",
        deliveryMode: "online",
      },
    });

    const [timeline] = await db.Timeline.findOrCreate({
      where: { serviceId: service.id },
      defaults: {
        serviceId: service.id,
        isArchived: false,
        label: `Timeline ${service.id}`,
        price: def.price,
        startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        deadlineDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      },
    });

    // Variants (pricing tiers) for each service
    const variantCount = await db.Variant.count({ where: { serviceId: service.id } });
    if (variantCount === 0) {
      await db.Variant.bulkCreate([
        {
          serviceId: service.id,
          isArchived: false,
          price: def.price,
          deliveryTime: 3,
          label: "Basic",
        },
        {
          serviceId: service.id,
          isArchived: false,
          price: Math.round(def.price * 1.5 * 100) / 100,
          deliveryTime: 2,
          label: "Standard",
        },
        {
          serviceId: service.id,
          isArchived: false,
          price: Math.round(def.price * 2 * 100) / 100,
          deliveryTime: 1,
          label: "Premium",
        },
      ]);
    }

    createdServices.push({ service, timeline });
  }

  // Client orders on the provider's services
  const orderDefs = [
    { status: "completed", amount: 249.0 },
    { status: "active", amount: 159.0 },
    { status: "pending_completion", amount: 89.0 },
  ];
  const createdOrders = [];
  for (const [i, def] of orderDefs.entries()) {
    const { service, timeline } = createdServices[i];
    const [order] = await db.Order.findOrCreate({
      where: {
        userId: client.id,
        serviceId: service.id,
        status: def.status,
      },
      defaults: {
        userId: client.id,
        serviceId: service.id,
        serviceProviderId: service.serviceProviderId,
        relatedId: timeline.id,
        relatedType: "timeline",
        amount: def.amount,
        currency: "eur",
        status: def.status,
        stripePaymentIntentId: `pi_dev_${uuidv4().replace(/-/g, "")}`,
      },
    });
    createdOrders.push(order);
  }

  // Client favorites and a review on the completed service
  await db.Favorite.findOrCreate({
    where: { userId: client.id, serviceId: createdServices[0].service.id },
    defaults: { userId: client.id, serviceId: createdServices[0].service.id },
  });
  await db.Favorite.findOrCreate({
    where: { userId: client.id, serviceId: createdServices[5].service.id },
    defaults: { userId: client.id, serviceId: createdServices[5].service.id },
  });
  await db.Review.findOrCreate({
    where: { userId: client.id, serviceId: createdServices[0].service.id },
    defaults: {
      userId: client.id,
      serviceId: createdServices[0].service.id,
      rating: 5,
      body: "They handled my visa application end to end. Absolutely recommended.",
    },
  });

  // A dispute on the pending order (open) so the dispute flows have data
  await db.Dispute.findOrCreate({
    where: { orderId: createdOrders[2].id },
    defaults: {
      userId: client.id,
      serviceProviderId: provider.id,
      orderId: createdOrders[2].id,
      reason: "Service not delivered on time",
      description: "The appointment support was booked for last week but nobody showed up.",
      status: "open",
    },
  });

  // Payouts for the provider on the completed/active orders. Payout amounts
  // are stored in cents, so the dashboard converts them to euros (e.g. 22410
  // becomes €224.10). The pending payout gives the wallet an available balance
  // that the seeded €50 withdrawal request draws from.
  const payoutDefs = [
    { orderId: createdOrders[0].id, amount: 24900, amountToPay: 22410, status: "paid" },
    { orderId: createdOrders[1].id, amount: 15900, amountToPay: 14310, status: "processing" },
    { orderId: createdOrders[2].id, amount: 8900, amountToPay: 8010, status: "pending" },
  ];
  for (const def of payoutDefs) {
    const [payout] = await db.Payout.findOrCreate({
      where: { orderId: def.orderId },
      defaults: {
        orderId: def.orderId,
        serviceProviderId: provider.id,
        currency: "eur",
        ...def,
      },
    });
    await payout.update({
      amount: def.amount,
      amountToPay: def.amountToPay,
      currency: "eur",
      status: def.status,
    });
  }

  // -------------------- Provider portal seeds --------------------
  // Free, always-recorded events (active, completed and cancelled states).
  const eventDefs = [
    {
      title: "Student Visa Q&A — Live",
      description:
        "A live walkthrough of the German student visa process: blocked account, APS, UNI-Assist and embassy interview preparation. Bring your questions for the open Q&A at the end.",
      eventDate: dateOnlyFromNow(14),
      startTime: "18:00",
      timezone: "Europe/Berlin",
      registrationDeadline: dateOnlyFromNow(12),
      eventLink: "https://meet.google.com/dev-student-visa-qa",
      capacity: 100,
      registeredCount: 34,
      notes: "Have your passport and admission letter ready if you want live feedback.",
      status: "active",
    },
    {
      title: "Anmeldung & First Week in Berlin",
      description:
        "Everything you need during your first week in Germany: city registration, health insurance, bank account, SIM card and public transport. Includes a printable checklist.",
      eventDate: dateOnlyFromNow(21),
      startTime: "17:30",
      timezone: "Europe/Berlin",
      registrationDeadline: dateOnlyFromNow(19),
      eventLink: "https://zoom.us/j/dev-anmeldung-workshop",
      capacity: 50,
      registeredCount: 12,
      notes: "Bring your rental contract if you already have one.",
      status: "active",
    },
    {
      title: "Career Coaching Open Session",
      description:
        "How to tailor your CV and LinkedIn profile for the German job market, with real examples of applications that led to interviews at Berlin tech companies.",
      eventDate: dateOnlyFromNow(-10),
      startTime: "19:00",
      timezone: "Europe/Berlin",
      registrationDeadline: dateOnlyFromNow(-12),
      eventLink: "https://teams.microsoft.com/l/meetup-join/dev-career-coaching",
      capacity: 80,
      registeredCount: 67,
      notes: "Recording is available in the event library.",
      status: "completed",
    },
    {
      title: "Interview Preparation Workshop",
      description:
        "A practical workshop covering common German interview questions, salary negotiation and the probation period. Cancelled because the host was unavailable.",
      eventDate: dateOnlyFromNow(-3),
      startTime: "18:30",
      timezone: "Europe/Berlin",
      registrationDeadline: dateOnlyFromNow(-5),
      eventLink: "https://meet.google.com/dev-interview-workshop",
      capacity: 40,
      registeredCount: 0,
      notes: "Registered attendees were notified and offered the next session.",
      status: "cancelled",
    },
  ];
  for (const def of eventDefs) {
    const values = {
      serviceProviderId: null,
      createdByUserId: accounts.admin.id,
      price: 0,
      isRecorded: true,
      ...def,
    };
    const existing = await db.ProviderEvent.findOne({
      where: { title: def.title },
      order: [["id", "ASC"]],
    });
    if (existing) await existing.update(values);
    else await db.ProviderEvent.create(values);
  }

  // Personal signup link, a pending email invite and an accepted client invite.
  const inviteDefs = [
    {
      email: null,
      code: "devlink01",
      status: "pending",
      invitedUserId: null,
      acceptedAt: null,
    },
    {
      email: "invited.client@example.com",
      code: "devinvite1",
      status: "pending",
      invitedUserId: null,
      acceptedAt: null,
    },
    {
      email: client.email,
      code: "devaccepted1",
      status: "accepted",
      invitedUserId: client.id,
      acceptedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    },
  ];
  for (const def of inviteDefs) {
    const [invite] = await db.ClientInvite.findOrCreate({
      where: { serviceProviderId: provider.id, email: def.email },
      defaults: { serviceProviderId: provider.id, ...def },
    });
    await invite.update({
      code: def.code,
      status: def.status,
      invitedUserId: def.invitedUserId,
      acceptedAt: def.acceptedAt,
    });
  }

  // Withdrawals: one still pending (cancellable) and one already paid out.
  const withdrawalDefs = [
    {
      amount: 50.0,
      destination: "Deutsche Bank ···4821",
      reference: "WD-DEVSEED1",
      status: "requested",
      adminNote: null,
    },
    {
      amount: 100.0,
      destination: "Commerzbank ···3309",
      reference: "WD-DEVSEED2",
      status: "paid",
      adminNote: "Paid out by the staging admin.",
    },
  ];
  for (const def of withdrawalDefs) {
    await db.Withdrawal.findOrCreate({
      where: { serviceProviderId: provider.id, reference: def.reference },
      defaults: { serviceProviderId: provider.id, currency: "eur", ...def },
    });
  }

  // Provider portal settings, notification preferences and payout details.
  // Update in place so a settings row created by an earlier request (with the
  // model defaults) still receives the seeded values.
  const portalSettings = {
    language: "en",
    timezone: "Europe/Berlin",
    notificationPreferences: {
      disputeAlerts: true,
      orderUpdates: true,
      payoutNotifications: true,
      verificationReminders: true,
      clientMessages: true,
      performanceReports: true,
    },
    twoFactorEnabled: false,
    twoFactorMethod: "none",
    payoutMethod: {
      holder: "Berlin Relocation Experts",
      bank: "Deutsche Bank",
      iban: "DE89 3704 0044 0532 0130 00",
    },
  };
  const [setting] = await db.ProviderSetting.findOrCreate({
    where: { serviceProviderId: provider.id },
    defaults: { serviceProviderId: provider.id, ...portalSettings },
  });
  await setting.update(portalSettings);

  // Verification requests (identity / category / badge) for the admin dashboard
  const verificationDefs = [
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      type: "identity",
      status: "pending",
      adminNote: null,
    },
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      type: "category",
      status: "approved",
      adminNote: "Coaching credentials verified.",
    },
    {
      userId: client.id,
      serviceProviderId: null,
      type: "identity",
      status: "adminRequest",
      adminNote: "Please verify this account manually (dev seed).",
    },
  ];
  for (const def of verificationDefs) {
    const existing = await db.VerificationRequest.findOne({ where: def });
    if (!existing) await db.VerificationRequest.create(def);
  }

  // Client subscribes to the provider's timeline
  const firstTimeline = createdServices[0].timeline;
  await db.Subscriber.findOrCreate({
    where: {
      userId: client.id,
      relatedId: firstTimeline.id,
      relatedType: "timeline",
    },
    defaults: {
      userId: client.id,
      relatedId: firstTimeline.id,
      relatedType: "timeline",
    },
  });

  // A chat between the client and the provider, in the format used by the
  // portal chat API (senderId / timestamp / seen). Existing seed rows from the
  // older format are upgraded in place.
  const existingChat = await db.Chat.findOne({
    where: {
      [sequelize.Sequelize.Op.and]: [
        { [`participants.${client.id}`]: { [sequelize.Sequelize.Op.ne]: null } },
        {
          [`participants.${providerUser.id}`]: {
            [sequelize.Sequelize.Op.ne]: null,
          },
        },
      ],
    },
  });
  const chatMessages = [
    {
      id: uuidv4(),
      body: "Hi! Is the visa assistance still available for next month?",
      type: "text",
      timestamp: String(Date.now() - 24 * 60 * 60 * 1000),
      senderId: client.id,
      stored: true,
      seen: true,
      delivered: true,
    },
    {
      id: uuidv4(),
      body: "Hello Max, yes it is. I will send you the document checklist today.",
      type: "text",
      timestamp: String(Date.now() - 23 * 60 * 60 * 1000),
      senderId: providerUser.id,
      stored: true,
      seen: false,
      delivered: true,
    },
  ];
  const chatParticipants = {
    [String(client.id)]: {
      lastFetch: Date.now().toString(),
      lastUpdated: Date.now().toString(),
    },
    [String(providerUser.id)]: {
      lastFetch: Date.now().toString(),
      lastUpdated: Date.now().toString(),
    },
  };
  if (!existingChat) {
    await db.Chat.create({
      participants: chatParticipants,
      conversation: chatMessages,
    });
  } else if (
    !Array.isArray(existingChat.conversation) ||
    existingChat.conversation.some((message) => !message.senderId)
  ) {
    await existingChat.update({
      participants: chatParticipants,
      conversation: chatMessages,
    });
  }

  // A demo coupon (coupon codes must be UUIDv4 in the database)
  const demoCouponCode = "00000000-0000-4000-8000-000000000010";
  await db.Coupon.findOrCreate({
    where: { couponCode: demoCouponCode },
    defaults: {
      couponCode: demoCouponCode,
      discount_rate: 10.0,
      expDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
    },
  });

  // Notifications for the demo accounts
  const notificationDefs = [
    {
      userId: client.id,
      message: "Your order for Visa Application Assistance is completed.",
      type: "info",
      isRead: false,
      url: `/orders`,
      metadata: { source: "dev_seed" },
    },
    {
      userId: client.id,
      message: "New message from Berlin Relocation Experts.",
      type: "alert",
      isRead: false,
      url: `/messages`,
      metadata: { source: "dev_seed" },
    },
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      message: "New order received for German Language Coaching (Monthly).",
      type: "info",
      isRead: false,
      url: `/orders`,
      metadata: { source: "dev_seed" },
    },
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      message: "Your identity verification request is pending review.",
      type: "warning",
      isRead: true,
      url: `/verification`,
      metadata: { source: "dev_seed" },
    },
    {
      userId: accounts.admin.id,
      message: "3 verification requests are waiting for review.",
      type: "alert",
      isRead: false,
      url: `/dashboard/verification-requests`,
      metadata: { source: "dev_seed" },
    },
  ];
  for (const def of notificationDefs) {
    const existing = await db.Notification.findOne({ where: def });
    if (!existing) await db.Notification.create(def);
  }

  const [eventCount, inviteCount, withdrawalCount, settingCount] =
    await Promise.all([
      db.ProviderEvent.count({
        where: { createdByUserId: accounts.admin.id },
      }),
      db.ClientInvite.count({ where: { serviceProviderId: provider.id } }),
      db.Withdrawal.count({ where: { serviceProviderId: provider.id } }),
      db.ProviderSetting.count({ where: { serviceProviderId: provider.id } }),
    ]);
  console.log(
    `   Portal seeds: ${eventCount} events, ${inviteCount} client invites, ` +
      `${withdrawalCount} withdrawals, ${settingCount} settings`,
  );

  console.log("✅ Dev accounts ready:");
  for (const [key, account] of Object.entries(ACCOUNTS)) {
    console.log(`   ${account.email} / ${account.password} (${account.role})`);
  }
}
