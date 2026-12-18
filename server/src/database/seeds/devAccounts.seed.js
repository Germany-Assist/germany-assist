import { sequelize } from "../../configs/database.js";
import db from "../index.js";
import bcryptUtil from "../../utils/bcrypt.util.js";
import { v4 as uuidv4 } from "uuid";
import crypto from "crypto";
import { Op } from "sequelize";
import { roleTemplates } from "../templates.js";
import { NODE_ENV } from "../../configs/serverConfig.js";
import { recomputeServiceReviewAggregates } from "../../modules/service/service.services.js";
import ledgerService from "../../services/ledger.service.js";

/**
 * Deterministic development accounts and the data linked to them.
 * Runs after the random test data seed so every dashboard has content.
 *
 * The seed is idempotent: re-running it updates the same rows instead of
 * creating duplicates. Demo credentials are never stored in the repository:
 * local runs generate random passwords (printed once to the local terminal)
 * or use DEV_SEED_PASSWORD / DEV_SEED_PASSWORD_<ACCOUNT> overrides. Staging
 * runs additionally require explicit DEV_SEED_LOCAL_TOOL=true and
 * env-supplied passwords. Production is always refused.
 */

export function assertDevSeedEnvironment() {
  if (NODE_ENV === "production") {
    throw new Error(
      "Refusing to run the dev accounts seed in production. Use a real admin workflow.",
    );
  }
  if (NODE_ENV === "staging" && process.env.DEV_SEED_LOCAL_TOOL !== "true") {
    throw new Error(
      "Refusing to run the dev accounts seed in staging without explicit DEV_SEED_LOCAL_TOOL=true.",
    );
  }
}

const isLocalSeedEnvironment = NODE_ENV !== "staging" && NODE_ENV !== "production";

const ACCOUNTS = {
  druid: {
    email: "druid@germanyassist.dev",
    firstName: "Druid",
    lastName: "Dev",
    role: "super_admin",
  },
  admin: {
    email: "admin@germanyassist.dev",
    firstName: "Anna",
    lastName: "Admin",
    role: "admin",
  },
  client: {
    email: "client@germanyassist.dev",
    firstName: "Max",
    lastName: "Mustermann",
    role: "client",
    nationality: "Egypt",
    phoneNumber: "+4915112345678",
  },
  student: {
    email: "student@germanyassist.dev",
    firstName: "Aisha",
    lastName: "Karim",
    role: "client",
    nationality: "Morocco",
    phoneNumber: "+4915211122334",
  },
  student2: {
    email: "student2@germanyassist.dev",
    firstName: "Omar",
    lastName: "Haddad",
    role: "client",
    nationality: "Tunisia",
    phoneNumber: "+4915312345678",
  },
  student3: {
    email: "student3@germanyassist.dev",
    firstName: "Sofia",
    lastName: "Rossi",
    role: "client",
    nationality: "Italy",
    phoneNumber: "+4915412345678",
  },
  provider: {
    email: "provider@germanyassist.dev",
    firstName: "Lena",
    lastName: "Schneider",
    role: "service_provider_root",
  },
  providerRep: {
    email: "provider.rep@germanyassist.dev",
    firstName: "Jonas",
    lastName: "Rep",
    role: "service_provider_rep",
  },
  providerTwo: {
    email: "provider2@germanyassist.dev",
    firstName: "Ravi",
    lastName: "Kumar",
    role: "service_provider_root",
  },
  // Invite-only actors (ADR 0014 affiliates, ADR 0015 employers). Owner
  // decision 2026-12-18: deterministic demo accounts for these actors are
  // seeded like every other demo role (this supersedes the ADR 0015
  // "employers are not seeded here" note; recorded in the local ADRs). The
  // invite-only production signup flows are unchanged — these rows only give
  // the owner test accounts. The usual gates apply: staging requires
  // DEV_SEED_LOCAL_TOOL=true plus env-supplied passwords, production is
  // always refused, and no credentials are stored in the repo. Fresh emails
  // are used on purpose: the legacy employer@ / employer.rep@ accounts may
  // still exist in older databases with obsolete role rows.
  affiliate: {
    email: "affiliate@germanyassist.dev",
    firstName: "Aylin",
    lastName: "Demir",
    role: "affiliate",
  },
  affiliate2: {
    email: "affiliate2@germanyassist.dev",
    firstName: "Marco",
    lastName: "Rossi",
    role: "affiliate",
  },
  affiliate3: {
    email: "affiliate3@germanyassist.dev",
    firstName: "Sara",
    lastName: "Ahmed",
    role: "affiliate",
  },
  employer1: {
    email: "employer1@germanyassist.dev",
    firstName: "Jonas",
    lastName: "Weber",
    role: "employer_root",
  },
  employer2: {
    email: "employer2@germanyassist.dev",
    firstName: "Petra",
    lastName: "Fischer",
    role: "employer_root",
  },
  employerRep: {
    email: "employer.team@germanyassist.dev",
    firstName: "Tim",
    lastName: "Wagner",
    role: "employer_rep",
  },
};

const seedCredentials = {};

const passwordEnvKey = (accountKey) =>
  `DEV_SEED_PASSWORD_${accountKey
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toUpperCase()}`;

const generateSeedPassword = () =>
  `${crypto.randomBytes(18).toString("base64url")}Aa1!`;

function resolveSeedCredentials() {
  for (const key of Object.keys(ACCOUNTS)) {
    const accountEnvKey = passwordEnvKey(key);
    const specific = String(process.env[accountEnvKey] || "").trim();
    const shared = String(process.env.DEV_SEED_PASSWORD || "").trim();
    const supplied = specific || shared;
    if (supplied) {
      if (supplied.length < 8) {
        throw new Error(
          `${specific ? accountEnvKey : "DEV_SEED_PASSWORD"} must be at least 8 characters`,
        );
      }
      seedCredentials[key] = {
        password: supplied,
        source: specific ? accountEnvKey : "DEV_SEED_PASSWORD",
        generated: false,
      };
      continue;
    }
    if (!isLocalSeedEnvironment) {
      throw new Error(
        `Refusing to generate random demo credentials in ${NODE_ENV}. Set DEV_SEED_PASSWORD or ${accountEnvKey}.`,
      );
    }
    seedCredentials[key] = {
      password: generateSeedPassword(),
      source: "generated",
      generated: true,
    };
  }
}

const DAY = 24 * 60 * 60 * 1000;

const dateOnlyFromNow = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const daysFromNow = (days) => new Date(Date.now() + days * DAY);

const minutesAgo = (minutes) => String(Date.now() - minutes * 60 * 1000);

async function upsertUser({ email, password, firstName, lastName, dob }) {
  let user = await db.User.findOne({ where: { email } });
  const passwordHash = bcryptUtil.hashPassword(password);
  if (!user) {
    user = await db.User.create({
      email,
      password: passwordHash,
      firstName,
      lastName,
      dob,
      isVerified: true,
      isRoot: false,
    });
  } else {
    // Replace any previously published/default demo password on re-seed.
    await user.update({ password: passwordHash, isVerified: true });
  }
  return user;
}

/* Grant the demo accounts the permissions their role template expects. The
 * seed can run against a fresh or an existing database, so only missing rows
 * are inserted. Without this, demo providers can log in but the API rejects
 * service creation with "Permission Denied". */
async function ensureRolePermissions(user, role) {
  const template = roleTemplates[role];
  if (!template?.length) return;
  const permissions = await db.Permission.findAll({
    where: { [Op.or]: template },
    attributes: ["id"],
  });
  if (!permissions.length) return;

  const existing = await db.UserPermission.findAll({
    where: { userId: user.id },
    attributes: ["permissionId"],
  });
  const granted = new Set(existing.map((row) => row.permissionId));
  const missing = permissions
    .map((permission) => permission.id)
    .filter((id) => !granted.has(id))
    .map((permissionId) => ({ userId: user.id, permissionId }));

  if (missing.length > 0) {
    await db.UserPermission.bulkCreate(missing, { ignoreDuplicates: true });
  }
}

function imageAttachment(name, seed, size = 182400) {
  return {
    id: uuidv4(),
    name,
    size,
    mediaType: "image",
    mimeType: "image/jpeg",
    url: `https://picsum.photos/seed/${seed}/900/640`,
  };
}

function documentAttachment(name, size = 245760) {
  return {
    id: uuidv4(),
    name,
    size,
    mediaType: "document",
    mimeType: "application/pdf",
    url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
  };
}

function message(senderId, body, minutes, options = {}) {
  const attachments = options.attachments || [];
  return {
    id: uuidv4(),
    body,
    type:
      attachments.length > 0
        ? attachments.every((item) => item.mediaType === "image")
          ? "image"
          : "file"
        : "text",
    timestamp: minutesAgo(minutes),
    senderId,
    stored: true,
    seen: options.seen ?? true,
    delivered: true,
    ...(attachments.length ? { attachments } : {}),
    ...(options.orderId ? { orderId: options.orderId } : {}),
  };
}

/* -------------------------------------------------------------------------
 * Services
 *
 * Every demo provider gets a mix of approved, paused, draft, pending,
 * rejected and archived services. Timeline services get several cohorts so
 * the dashboards show real scheduling data.
 * ---------------------------------------------------------------------- */
function pickSubcategory(subcategories, subcategoriesByTitle, def, index) {
  const named = def.subcategoryTitle
    ? subcategoriesByTitle.get(def.subcategoryTitle)
    : null;
  if (named) return named;
  if (!subcategories.length) {
    throw new Error("Subcategories must be seeded before demo services.");
  }
  return subcategories[index % subcategories.length];
}

async function ensureService({ providerUser, provider, subcategory, def, index }) {
  const [service] = await db.Service.findOrCreate({
    where: { title: def.title, userId: providerUser.id },
    defaults: {
      title: def.title,
      description: def.description,
      userId: providerUser.id,
      serviceProviderId: provider.id,
      subcategoryId: subcategory.id,
      views: 40 + index * 9,
      // Aggregates are derived from the seeded Review rows at the end of the
      // seed instead of advertising invented ratings.
      rating: 0,
      totalReviews: 0,
      status: def.status ?? "approved",
      type: def.type ?? "oneTime",
      deliveryMode: def.deliveryMode ?? "online",
    },
  });

  // Keep demo services in their intended state on every run. rating and
  // totalReviews are intentionally not written here; they are recomputed from
  // active Review rows after reviews are seeded.
  await service.update({
    description: def.description,
    serviceProviderId: provider.id,
    subcategoryId: subcategory.id,
    status: def.status ?? "approved",
    type: def.type ?? "oneTime",
    deliveryMode: def.deliveryMode ?? "online",
    isPaused: Boolean(def.isPaused),
    rejectionReason: def.rejectionReason || null,
    views: 40 + index * 9,
  });

  // Pricing tiers (variants)
  const variantCount = await db.Variant.count({
    where: { serviceId: service.id },
  });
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

  // Timeline cohorts (a service can have several)
  const timelines = [];
  for (const cohort of def.timelines || []) {
    const [timeline] = await db.Timeline.findOrCreate({
      where: { serviceId: service.id, label: cohort.label },
      defaults: {
        serviceId: service.id,
        isArchived: false,
        label: cohort.label,
        price: cohort.price,
        startDate: daysFromNow(cohort.start),
        deadlineDate: daysFromNow(cohort.deadline),
        endDate: daysFromNow(cohort.end),
        maxParticipants: cohort.maxParticipants ?? null,
      },
    });
    await timeline.update({
      price: cohort.price,
      startDate: daysFromNow(cohort.start),
      deadlineDate: daysFromNow(cohort.deadline),
      endDate: daysFromNow(cohort.end),
      maxParticipants: cohort.maxParticipants ?? null,
      isArchived: false,
    });
    timelines.push(timeline);
  }

  const variants = await db.Variant.findAll({
    where: { serviceId: service.id },
    order: [["price", "ASC"]],
  });

  return { service, timelines, variants, def };
}

async function ensureOrder({ client, serviceEntry, status, timelineIndex = 0 }) {
  const { service, timelines, variants } = serviceEntry;
  const useTimeline = service.type === "timeline" && timelines.length > 0;
  const timeline = useTimeline
    ? timelines[Math.min(timelineIndex, timelines.length - 1)]
    : null;
  const variant = !useTimeline ? variants[0] || null : null;
  const relatedType = useTimeline ? "timeline" : "oneTime";
  const relatedId = useTimeline ? timeline.id : variant?.id ?? service.id;
  const amount = useTimeline
    ? Number(timeline.price)
    : Number(variant?.price ?? serviceEntry.def.price);

  let order = await db.Order.findOne({
    where: { userId: client.id, serviceId: service.id, status },
  });

  if (!order) {
    order = await db.Order.create({
      userId: client.id,
      serviceId: service.id,
      serviceProviderId: service.serviceProviderId,
      relatedId,
      relatedType,
      amount,
      currency: "eur",
      status,
      stripePaymentIntentId: `pi_dev_${uuidv4().replace(/-/g, "")}`,
    });
  } else {
    await order.update({
      serviceProviderId: service.serviceProviderId,
      relatedId,
      relatedType,
      amount,
      currency: "eur",
    });
  }
  return order;
}

async function ensureDispute(order, def) {
  const values = {
    userId: order.userId,
    serviceProviderId: order.serviceProviderId,
    orderId: order.id,
    reason: def.reason,
    description: def.description,
    status: def.status,
    providerResponse: def.providerResponse || null,
    resolution: def.resolution || null,
    resolvedAt: def.resolvedAt || null,
  };
  const [dispute] = await db.Dispute.findOrCreate({
    where: { orderId: order.id },
    defaults: values,
  });
  await dispute.update(values);
  return dispute;
}

async function findOrderlessChat(firstUserId, secondUserId) {
  return db.Chat.findOne({
    where: {
      orderId: null,
      [sequelize.Sequelize.Op.and]: [
        { [`participants.${firstUserId}`]: { [sequelize.Sequelize.Op.ne]: null } },
        {
          [`participants.${secondUserId}`]: { [sequelize.Sequelize.Op.ne]: null },
        },
      ],
    },
    order: [["createdAt", "ASC"]],
  });
}

async function ensureChat({ order, clientUser, providerUser, messages }) {
  const participants = {
    [String(clientUser.id)]: {
      lastFetch: Date.now().toString(),
      lastUpdated: Date.now().toString(),
    },
    [String(providerUser.id)]: {
      lastFetch: Date.now().toString(),
      lastUpdated: Date.now().toString(),
    },
  };

  let chat = order
    ? await db.Chat.findOne({
        where: { orderId: order.id },
        order: [["createdAt", "ASC"]],
      })
    : await findOrderlessChat(clientUser.id, providerUser.id);

  if (!chat) {
    chat = await db.Chat.create({
      orderId: order?.id ?? null,
      participants,
      conversation: messages,
    });
    return chat;
  }

  // Never overwrite a live conversation that already has messages; only make
  // sure the participants and the order link are correct.
  const patch = { participants };
  if (!Array.isArray(chat.conversation) || chat.conversation.length === 0) {
    patch.conversation = messages;
  }
  if (order && Number(chat.orderId) !== Number(order.id)) {
    patch.orderId = order.id;
  }
  await chat.update(patch);
  return chat;
}

async function ensurePayout(order, { amount, ratio = 0.9, status }) {
  // Payout amounts are stored in cents (the portal divides by 100).
  const amountCents = Math.round(Number(amount) * 100);
  const amountToPay = Math.round(amountCents * ratio);
  const [payout] = await db.Payout.findOrCreate({
    where: { orderId: order.id },
    defaults: {
      orderId: order.id,
      serviceProviderId: order.serviceProviderId,
      amount: amountCents,
      amountToPay,
      currency: "eur",
      status,
    },
  });
  await payout.update({
    serviceProviderId: order.serviceProviderId,
    amount: amountCents,
    amountToPay,
    currency: "eur",
    status,
  });
  return payout;
}

export default async function seedDevAccounts() {
  assertDevSeedEnvironment();
  resolveSeedCredentials();
  console.log("👤 Seeding deterministic dev accounts...");

  const accounts = {};
  for (const [key, account] of Object.entries(ACCOUNTS)) {
    accounts[key] = await upsertUser({
      ...account,
      password: seedCredentials[key].password,
      dob: new Date(1990, 0, 1),
    });
    await ensureRolePermissions(accounts[key], account.role);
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
  const [providerTwo] = await db.ServiceProvider.findOrCreate({
    where: { email: "hello@munich-career.dev" },
    defaults: {
      name: "Munich Career Studio",
      type: "company",
      about:
        "Career studio for international professionals moving to Germany. CV and LinkedIn makeovers, interview coaching and salary negotiation workshops.",
      email: "hello@munich-career.dev",
      phoneNumber: "+498976543210",
      image: "https://picsum.photos/seed/munich-career/400/400",
      isVerified: true,
      rating: 4.7,
      totalReviews: 18,
    },
  });
  // Legacy Employer entity seed removed in ADR 0015 (invite-only employers
  // use the new EmployerProfile model, created via the admin invite flow).

  const providerFor = {
    provider: provider,
    providerRep: provider,
    providerTwo: providerTwo,
  };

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
      relatedId = providerFor[key].id;
      relatedType = "ServiceProvider";
    }

    await db.UserRole.create({
      userId: user.id,
      role: account.role,
      relatedId,
      relatedType,
    });
  }

  accounts.provider.serviceProvider = provider;
  accounts.providerRep.serviceProvider = provider;
  accounts.providerTwo.serviceProvider = providerTwo;

  const client = accounts.client;
  const providerUser = accounts.provider;

  // User profiles for the demo clients
  for (const key of ["client", "student", "student2", "student3", "druid"]) {
    const account = ACCOUNTS[key];
    await db.UserProfile.findOrCreate({
      where: { userId: accounts[key].id },
      defaults: {
        userId: accounts[key].id,
        nationality: account.nationality || "Germany",
        countryOfResidence: "Germany",
        phoneNumber: account.phoneNumber || "+4915198765432",
      },
    });
  }

  const subcategories = await db.Subcategory.findAll({
    attributes: ["id", "title", "label", "categoryId"],
    include: [{ model: db.Category, attributes: ["id", "title", "label"] }],
    order: [["id", "ASC"]],
  });
  const subcategoriesByTitle = new Map(
    subcategories.map((subcategory) => [subcategory.title, subcategory]),
  );

  // ---------------------------------------------------------------- services
  const mainServiceDefs = [
    {
      title: "Visa Application Assistance",
      subcategoryTitle: "visa-file-preparation",
      description:
        "Full support preparing and submitting your German visa application, including document checklists and embassy appointment booking.",
      price: 249.0,
      type: "oneTime",
      status: "approved",
      deliveryMode: "online",
    },
    {
      title: "Apartment Finding Service",
      subcategoryTitle: "housing-search",
      description:
        "We shortlist flats, accompany you to viewings and review your rental contract before you sign.",
      price: 399.0,
      type: "oneTime",
      status: "approved",
      deliveryMode: "inPerson",
    },
    {
      title: "City Registration (Anmeldung)",
      subcategoryTitle: "anmeldung-support",
      description:
        "Guided Anmeldung appointment: documents, translation and a person who joins you at the Bürgeramt.",
      price: 89.0,
      type: "oneTime",
      status: "approved",
      deliveryMode: "hybrid",
    },
    {
      title: "German Language Coaching (Monthly)",
      subcategoryTitle: "private-lessons",
      description:
        "Four 60-minute 1:1 sessions per month with a certified tutor, tailored to your level.",
      price: 159.0,
      type: "timeline",
      status: "approved",
      deliveryMode: "online",
      timelines: [
        {
          label: "Spring 2026 Cohort",
          price: 159.0,
          start: 7,
          deadline: 30,
          end: 90,
          maxParticipants: 12,
        },
        {
          label: "Summer 2026 Cohort",
          price: 169.0,
          start: 45,
          deadline: 70,
          end: 130,
          maxParticipants: 12,
        },
        {
          label: "Autumn 2026 Cohort",
          price: 179.0,
          start: 100,
          deadline: 125,
          end: 190,
          maxParticipants: 10,
        },
      ],
    },
    {
      title: "Bank Account Setup Help",
      subcategoryTitle: "bank-account-setup",
      description:
        "Step-by-step help opening a German bank account, including document preparation.",
      price: 49.0,
      type: "oneTime",
      status: "approved",
      deliveryMode: "online",
    },
    {
      title: "Relocation All-in-One Package",
      subcategoryTitle: "bureaucracy-support",
      description:
        "Visa, housing, registration, insurance and utilities handled as one coordinated package.",
      price: 899.0,
      type: "oneTime",
      status: "approved",
      deliveryMode: "hybrid",
    },
    {
      title: "Interview Coaching Intensive",
      subcategoryTitle: "job-interview-preparation",
      description:
        "Two intensive 90-minute sessions covering German interview culture, salary negotiation and follow-up. Currently paused while the coach is on leave.",
      price: 120.0,
      type: "oneTime",
      status: "approved",
      isPaused: true,
      deliveryMode: "online",
    },
    {
      title: "Anmeldung Group Workshop",
      subcategoryTitle: "anmeldung-support",
      description:
        "Small-group workshop that walks you through the Anmeldung forms and books your Bürgeramt slot.",
      price: 39.0,
      type: "timeline",
      status: "approved",
      deliveryMode: "hybrid",
      timelines: [
        {
          label: "January Workshop",
          price: 39.0,
          start: 10,
          deadline: 20,
          end: 25,
          maxParticipants: 15,
        },
        {
          label: "February Workshop",
          price: 39.0,
          start: 40,
          deadline: 50,
          end: 55,
          maxParticipants: 15,
        },
        {
          label: "March Workshop",
          price: 45.0,
          start: 70,
          deadline: 80,
          end: 85,
          maxParticipants: 15,
        },
      ],
    },
    {
      title: "German for Professionals (Cohort)",
      subcategoryTitle: "business-german",
      description:
        "A 10-week B2 business German cohort for professionals, with weekly live classes and workplace role-plays.",
      price: 199.0,
      type: "timeline",
      status: "approved",
      deliveryMode: "online",
      timelines: [
        {
          label: "B2 Evening Cohort",
          price: 199.0,
          start: 14,
          deadline: 21,
          end: 84,
          maxParticipants: 18,
        },
        {
          label: "B2 Weekend Cohort",
          price: 219.0,
          start: 28,
          deadline: 35,
          end: 98,
          maxParticipants: 18,
        },
        {
          label: "C1 Evening Cohort",
          price: 249.0,
          start: 56,
          deadline: 63,
          end: 126,
          maxParticipants: 14,
        },
      ],
    },
    {
      title: "Student Visa Document Review",
      subcategoryTitle: "student-visa-support",
      description:
        "A draft service for a 45-minute document review before you submit your student visa file. Still being edited.",
      price: 79.0,
      type: "oneTime",
      status: "draft",
      deliveryMode: "online",
    },
    {
      title: "Health Insurance Registration",
      subcategoryTitle: "health-insurance-registration",
      description:
        "Guided sign-up for German public health insurance, including comparison and provider switch support.",
      price: 59.0,
      type: "oneTime",
      status: "pending",
      deliveryMode: "online",
    },
    {
      title: "Job Seeker Visa Package",
      subcategoryTitle: "job-seeker-visa",
      description:
        "End-to-end support for the job seeker visa, including proof-of-funds guidance and embassy preparation.",
      price: 329.0,
      type: "oneTime",
      status: "rejected",
      deliveryMode: "online",
      rejectionReason:
        "Please add a clear refund policy and a sample document checklist before resubmitting.",
    },
    {
      title: "Airport Pickup & First Day",
      subcategoryTitle: "bureaucracy-support",
      description:
        "A retired service that included airport pickup and a first-day orientation tour of Berlin.",
      price: 69.0,
      type: "oneTime",
      status: "archived",
      deliveryMode: "inPerson",
    },
    {
      title: "Scholarship Application Sprint",
      subcategoryTitle: "daad-support",
      description:
        "A four-week sprint to prepare scholarship essays and motivation letters. Draft with two planned cohorts.",
      price: 149.0,
      type: "timeline",
      status: "draft",
      deliveryMode: "online",
      timelines: [
        {
          label: "April Sprint",
          price: 149.0,
          start: 30,
          deadline: 44,
          end: 58,
          maxParticipants: 10,
        },
        {
          label: "May Sprint",
          price: 149.0,
          start: 60,
          deadline: 74,
          end: 88,
          maxParticipants: 10,
        },
      ],
    },
  ];

  const careerServiceDefs = [
    {
      title: "Career Coaching Session",
      subcategoryTitle: "career-coaching-general",
      description:
        "A 60-minute 1:1 session to map your next career step in Germany, including target roles and a 90-day plan.",
      price: 89.0,
      type: "oneTime",
      status: "approved",
      deliveryMode: "online",
    },
    {
      title: "CV & LinkedIn Makeover",
      subcategoryTitle: "cv-cover-letter",
      description:
        "We rewrite your CV and LinkedIn profile for the German market and include one tailored cover letter.",
      price: 129.0,
      type: "oneTime",
      status: "approved",
      deliveryMode: "online",
    },
    {
      title: "Mock Interview Pack",
      subcategoryTitle: "job-interview-preparation",
      description:
        "Three recorded mock interviews with written feedback and a personalised question bank.",
      price: 149.0,
      type: "timeline",
      status: "approved",
      deliveryMode: "online",
      timelines: [
        {
          label: "March Interview Round",
          price: 149.0,
          start: 12,
          deadline: 26,
          end: 40,
          maxParticipants: 8,
        },
        {
          label: "April Interview Round",
          price: 149.0,
          start: 40,
          deadline: 54,
          end: 68,
          maxParticipants: 8,
        },
      ],
    },
    {
      title: "Job Search Strategy Session",
      subcategoryTitle: "job-search-strategy-germany",
      description:
        "A draft workshop on targeting German employers, referrals and application tracking.",
      price: 59.0,
      type: "oneTime",
      status: "draft",
      deliveryMode: "online",
    },
    {
      title: "Salary Negotiation Workshop",
      subcategoryTitle: "career-coaching-general",
      description:
        "A group workshop on salary bands, negotiation scripts and the probation period in Germany.",
      price: 79.0,
      type: "timeline",
      status: "pending",
      deliveryMode: "online",
      timelines: [
        {
          label: "Spring Negotiation Lab",
          price: 79.0,
          start: 20,
          deadline: 34,
          end: 48,
          maxParticipants: 20,
        },
      ],
    },
  ];

  const createdServices = [];
  const serviceByTitle = new Map();

  for (const [i, def] of mainServiceDefs.entries()) {
    const entry = await ensureService({
      providerUser,
      provider,
      subcategory: pickSubcategory(
        subcategories,
        subcategoriesByTitle,
        def,
        i,
      ),
      def,
      index: i,
    });
    createdServices.push(entry);
    serviceByTitle.set(def.title, entry);
  }

  for (const [i, def] of careerServiceDefs.entries()) {
    const entry = await ensureService({
      providerUser: accounts.providerTwo,
      provider: providerTwo,
      subcategory: pickSubcategory(
        subcategories,
        subcategoriesByTitle,
        def,
        i,
      ),
      def,
      index: i,
    });
    createdServices.push(entry);
    serviceByTitle.set(def.title, entry);
  }

  // ------------------------------------------------------------------ orders
  const orderDefs = [
    // Max (demo client)
    { key: "visa", client: client, title: "Visa Application Assistance", status: "completed" },
    {
      key: "coaching",
      client: client,
      title: "German Language Coaching (Monthly)",
      status: "active",
      timelineIndex: 0,
    },
    {
      key: "anmeldung",
      client: client,
      title: "City Registration (Anmeldung)",
      status: "pending_completion",
    },
    {
      key: "relocation",
      client: client,
      title: "Relocation All-in-One Package",
      status: "active",
    },
    { key: "bank", client: client, title: "Bank Account Setup Help", status: "completed" },
    {
      key: "max-apartment",
      client: client,
      title: "Apartment Finding Service",
      status: "active",
    },
    {
      key: "max-refund",
      client: client,
      title: "Apartment Finding Service",
      status: "refunded",
    },
    {
      key: "max-cancelled",
      client: client,
      title: "Anmeldung Group Workshop",
      status: "cancelled",
      timelineIndex: 1,
    },
    {
      key: "max-cv",
      client: client,
      title: "CV & LinkedIn Makeover",
      status: "active",
    },
    // Aisha
    {
      key: "aisha-visa",
      client: accounts.student,
      title: "Visa Application Assistance",
      status: "active",
    },
    {
      key: "aisha-german",
      client: accounts.student,
      title: "German for Professionals (Cohort)",
      status: "active",
      timelineIndex: 0,
    },
    {
      key: "aisha-anmeldung",
      client: accounts.student,
      title: "City Registration (Anmeldung)",
      status: "completed",
    },
    {
      key: "aisha-relocation",
      client: accounts.student,
      title: "Relocation All-in-One Package",
      status: "completed",
    },
    {
      key: "aisha-interview",
      client: accounts.student,
      title: "Mock Interview Pack",
      status: "completed",
      timelineIndex: 0,
    },
    // Omar
    {
      key: "omar-cv",
      client: accounts.student2,
      title: "CV & LinkedIn Makeover",
      status: "completed",
    },
    {
      key: "omar-interview",
      client: accounts.student2,
      title: "Mock Interview Pack",
      status: "active",
      timelineIndex: 1,
    },
    {
      key: "omar-visa",
      client: accounts.student2,
      title: "Visa Application Assistance",
      status: "pending_acceptance",
    },
    {
      key: "omar-career",
      client: accounts.student2,
      title: "Career Coaching Session",
      status: "completed",
    },
    // Sofia
    {
      key: "sofia-apartment",
      client: accounts.student3,
      title: "Apartment Finding Service",
      status: "active",
    },
    {
      key: "sofia-coaching",
      client: accounts.student3,
      title: "German Language Coaching (Monthly)",
      status: "completed",
      timelineIndex: 1,
    },
    {
      key: "sofia-career",
      client: accounts.student3,
      title: "Career Coaching Session",
      status: "completed",
    },
    {
      key: "sofia-interview",
      client: accounts.student3,
      title: "Interview Coaching Intensive",
      status: "completed",
    },
    {
      key: "sofia-german",
      client: accounts.student3,
      title: "German for Professionals (Cohort)",
      status: "active",
      timelineIndex: 1,
    },
  ];

  const orders = {};
  for (const def of orderDefs) {
    const entry = serviceByTitle.get(def.title);
    if (!entry) {
      console.warn(`⚠️  Missing service for order seed: ${def.title}`);
      continue;
    }
    orders[def.key] = await ensureOrder({
      client: def.client,
      serviceEntry: entry,
      status: def.status,
      timelineIndex: def.timelineIndex ?? 0,
    });
  }

  // ---------------------------------------------------------------- payouts
  const payoutDefs = [
    { key: "visa", status: "paid" },
    { key: "bank", status: "paid" },
    { key: "max-apartment", status: "pending" },
    { key: "aisha-anmeldung", status: "paid" },
    { key: "aisha-relocation", status: "processing" },
    { key: "omar-cv", status: "paid" },
    { key: "omar-career", status: "processing" },
    { key: "sofia-coaching", status: "paid" },
    { key: "sofia-career", status: "pending" },
    { key: "sofia-interview", status: "pending" },
    { key: "aisha-interview", status: "paid" },
    { key: "anmeldung", status: "pending" },
  ];
  for (const def of payoutDefs) {
    const order = orders[def.key];
    if (!order) continue;
    await ensurePayout(order, {
      amount: Number(order.amount),
      ratio: 0.9,
      status: def.status,
    });
  }

  // --------------------------------------------------------------- favorites
  const favoriteTitles = [
    "Visa Application Assistance",
    "Relocation All-in-One Package",
    "German for Professionals (Cohort)",
    "CV & LinkedIn Makeover",
  ];
  for (const title of favoriteTitles) {
    const entry = serviceByTitle.get(title);
    if (!entry) continue;
    await db.Favorite.findOrCreate({
      where: { userId: client.id, serviceId: entry.service.id },
      defaults: { userId: client.id, serviceId: entry.service.id },
    });
  }

  // ----------------------------------------------------------------- reviews
  const reviewDefs = [
    {
      title: "Visa Application Assistance",
      client: client,
      rating: 5,
      body: "They handled my visa application end to end. Absolutely recommended.",
    },
    {
      title: "German Language Coaching (Monthly)",
      client: accounts.student3,
      rating: 5,
      body: "My tutor adapted every session to my level. I passed my B1 speaking exam.",
    },
    {
      title: "CV & LinkedIn Makeover",
      client: accounts.student2,
      rating: 5,
      body: "I got three interview invitations within two weeks of the rewrite.",
    },
    {
      title: "Career Coaching Session",
      client: accounts.student3,
      rating: 4,
      body: "Clear, practical advice on targeting Berlin tech roles.",
    },
    {
      title: "City Registration (Anmeldung)",
      client: accounts.student,
      rating: 5,
      body: "Registered in a single appointment — the document checklist was perfect.",
    },
    {
      title: "Relocation All-in-One Package",
      client: accounts.student,
      rating: 5,
      body: "The combination of visa, housing and Anmeldung support made the first weeks in Berlin much easier.",
    },
  ];
  for (const def of reviewDefs) {
    const entry = serviceByTitle.get(def.title);
    if (!entry) continue;
    await db.Review.findOrCreate({
      where: { userId: def.client.id, serviceId: entry.service.id },
      defaults: {
        userId: def.client.id,
        serviceId: entry.service.id,
        rating: def.rating,
        body: def.body,
      },
    });
  }

  // Derive rating/totalReviews from the active Review rows that actually exist
  // for every demo service (0/0 when a service has no active reviews).
  await recomputeServiceReviewAggregates(
    createdServices.map((entry) => entry.service.id),
  );

  // ---------------------------------------------------------------- disputes
  const disputeDefs = [
    {
      key: "max-refund",
      status: "open",
      reason: "Service not as described",
      description:
        "The apartment shortlist arrived after the agreed deadline and none of the flats were still available.",
    },
    {
      key: "anmeldung",
      status: "in_review",
      reason: "Service not delivered on time",
      description:
        "The appointment support was booked for last week but nobody showed up.",
      providerResponse:
        "We are reviewing the calendar and have offered a free replacement appointment.",
    },
    {
      key: "aisha-relocation",
      status: "in_review",
      reason: "Delayed delivery",
      description:
        "The relocation package milestones are two weeks behind the agreed plan.",
      providerResponse:
        "Two supplier appointments were rescheduled by the Bürgeramt; a revised plan is attached.",
    },
    {
      key: "omar-career",
      status: "resolved",
      resolution: "buyer_won",
      resolvedAt: daysFromNow(-6),
      reason: "Coach did not attend",
      description:
        "The career coaching session was booked and paid for but the coach never joined the call.",
      providerResponse:
        "We missed the call because of a scheduling error and have refunded the order in full.",
    },
    {
      key: "sofia-interview",
      status: "resolved",
      resolution: "provider_won",
      resolvedAt: daysFromNow(-12),
      reason: "Client requested cancellation after delivery",
      description:
        "I attended both sessions but the client asked for a refund afterwards.",
      providerResponse:
        "Both recorded sessions were delivered and the feedback pack was downloaded.",
    },
    {
      key: "max-cancelled",
      status: "resolved",
      resolution: "cancelled",
      resolvedAt: daysFromNow(-3),
      reason: "Workshop postponed",
      description:
        "The workshop date changed and both parties agreed to cancel the order.",
      providerResponse:
        "The client moved abroad and we agreed to cancel without penalty.",
    },
  ];
  for (const def of disputeDefs) {
    const order = orders[def.key];
    if (!order) continue;
    await ensureDispute(order, def);
  }

  // ------------------------------------------------------------------ chats
  const chatDefs = [
    {
      key: "visa",
      clientKey: "client",
      providerKey: "provider",
      orderKey: "visa",
      messages: [
        message(
          client.id,
          "Hi! I just booked the Visa Application Assistance package. Where should I start?",
          2880,
          { seen: true },
        ),
        message(
          providerUser.id,
          "Welcome Max! Please upload your passport, admission letter and blocked account confirmation.",
          2820,
          { seen: true },
        ),
        message(client.id, "Uploaded my passport scan here.", 1500, {
          seen: false,
          attachments: [
            imageAttachment("passport-scan.jpg", "ga-visa-passport"),
          ],
        }),
        message(
          providerUser.id,
          "Thanks — I reviewed it. Everything looks good, I'll book the embassy slot tomorrow.",
          60,
          { seen: false },
        ),
      ],
    },
    {
      key: "coaching",
      clientKey: "client",
      providerKey: "provider",
      orderKey: "coaching",
      messages: [
        message(
          client.id,
          "Quick update: I finished module 3 of the workbook.",
          900,
          { seen: true },
        ),
        message(client.id, "Here is a photo of the exercise I struggled with.", 880, {
          seen: true,
          attachments: [
            imageAttachment("workbook-exercise.jpg", "ga-workbook"),
          ],
        }),
        message(
          providerUser.id,
          "Great progress! Let's focus on speaking in Thursday's session.",
          800,
          { seen: false },
        ),
      ],
    },
    {
      key: "max-apartment",
      clientKey: "client",
      providerKey: "provider",
      orderKey: "max-apartment",
      messages: [
        message(
          client.id,
          "I found a flat in Kreuzberg — can you review the contract before I sign?",
          220,
          { seen: false },
        ),
        message(providerUser.id, "Of course, please upload the draft contract here.", 200, {
          seen: true,
        }),
        message(client.id, "Here it is.", 190, {
          seen: false,
          attachments: [documentAttachment("rental-contract-draft.pdf", 412000)],
        }),
      ],
    },
    {
      key: "aisha-german",
      clientKey: "student",
      providerKey: "provider",
      orderKey: "aisha-german",
      messages: [
        message(
          accounts.student.id,
          "Can we move Friday's session to Saturday morning?",
          600,
          { seen: false },
        ),
        message(
          providerUser.id,
          "Saturday 10:00 works. I added it to your plan.",
          540,
          { seen: true },
        ),
        message(providerUser.id, "Here is the updated session plan.", 530, {
          seen: false,
          attachments: [documentAttachment("session-plan.pdf")],
        }),
      ],
    },
    {
      key: "omar-cv",
      clientKey: "student2",
      providerKey: "providerTwo",
      orderKey: "omar-cv",
      messages: [
        message(accounts.student2.id, "Here is my current CV for the makeover.", 700, {
          seen: true,
          attachments: [documentAttachment("omar-cv.pdf", 318000)],
        }),
        message(
          accounts.providerTwo.id,
          "Got it. I'll send the revised version within 2 days.",
          650,
          { seen: true },
        ),
        message(
          accounts.student2.id,
          "Any updates on the LinkedIn headline?",
          100,
          { seen: false },
        ),
      ],
    },
    {
      key: "sofia-apartment",
      clientKey: "student3",
      providerKey: "provider",
      orderKey: "sofia-apartment",
      messages: [
        message(
          accounts.student3.id,
          "I have three viewings next week — can you join the second one?",
          400,
          { seen: false },
        ),
        message(
          providerUser.id,
          "Yes, send me the address and I'll be there.",
          350,
          { seen: true },
        ),
        message(
          accounts.student3.id,
          "Perfect, it's in Prenzlauer Berg at 16:30.",
          200,
          { seen: false },
        ),
      ],
    },
    {
      key: "max-cv",
      clientKey: "client",
      providerKey: "providerTwo",
      orderKey: "max-cv",
      messages: [
        message(
          client.id,
          "Do you also help with cover letters for product roles?",
          300,
          { seen: true },
        ),
        message(
          accounts.providerTwo.id,
          "Yes — the CV makeover includes one tailored cover letter.",
          240,
          { seen: true },
        ),
      ],
    },
    {
      key: "aisha-interview",
      clientKey: "student",
      providerKey: "providerTwo",
      orderKey: "aisha-interview",
      messages: [
        message(
          accounts.student.id,
          "The mock interview was really helpful, thank you!",
          500,
          { seen: true },
        ),
        message(accounts.providerTwo.id, "You're welcome. I attached the feedback sheet.", 480, {
          seen: false,
          attachments: [documentAttachment("interview-feedback.pdf", 164000)],
        }),
      ],
    },
    {
      key: "sofia-german",
      clientKey: "student3",
      providerKey: "provider",
      orderKey: "sofia-german",
      messages: [
        message(
          accounts.student3.id,
          "I'd like to join the next B2 cohort.",
          1200,
          { seen: true },
        ),
        message(
          providerUser.id,
          "The next cohort starts in two weeks — I've reserved your seat.",
          1100,
          { seen: true },
        ),
      ],
    },
    {
      // Legacy/pre-sale thread: intentionally not linked to an order so the
      // provider UI shows the "General enquiry" warning.
      key: "general",
      clientKey: "client",
      providerKey: "provider",
      orderKey: null,
      messages: [
        message(
          client.id,
          "Hi! Is the visa assistance still available for next month?",
          24 * 60,
          { seen: true },
        ),
        message(
          providerUser.id,
          "Hello Max, yes it is. I will send you the document checklist today.",
          23 * 60,
          { seen: false },
        ),
      ],
    },
  ];

  let chatCount = 0;
  for (const def of chatDefs) {
    await ensureChat({
      order: def.orderKey ? orders[def.orderKey] : null,
      clientUser: accounts[def.clientKey],
      providerUser: accounts[def.providerKey],
      messages: def.messages,
    });
    chatCount += 1;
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
      endTime: "19:00",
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
      endTime: "18:30",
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
      endTime: "20:00",
      timezone: "Europe/Berlin",
      registrationDeadline: dateOnlyFromNow(-12),
      eventLink: "https://teams.microsoft.com/l/meetup-join/dev-career-coaching",
      capacity: 80,
      registeredCount: 67,
      notes: "Recording is available under Past sessions.",
      recordingUrl: "https://example.com/recordings/career-coaching-demo",
      recordingPublishedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
      status: "completed",
    },
    {
      title: "Interview Preparation Workshop",
      description:
        "A practical workshop covering common German interview questions, salary negotiation and the probation period. Cancelled because the host was unavailable.",
      eventDate: dateOnlyFromNow(-3),
      startTime: "18:30",
      endTime: "19:30",
      timezone: "Europe/Berlin",
      registrationDeadline: dateOnlyFromNow(-5),
      eventLink: "https://meet.google.com/dev-interview-workshop",
      capacity: 40,
      registeredCount: 0,
      notes: "Cancelled because the host was unavailable.",
      status: "cancelled",
    },
    {
      title: "Salary Negotiation Clinic",
      description:
        "A practical clinic on German salary bands, negotiation scripts and how to handle the probation period.",
      eventDate: dateOnlyFromNow(9),
      startTime: "18:00",
      endTime: "19:00",
      timezone: "Europe/Berlin",
      registrationDeadline: dateOnlyFromNow(7),
      eventLink: "https://zoom.us/j/dev-salary-clinic",
      capacity: 60,
      registeredCount: 23,
      notes: "Bring an anonymised offer if you want live feedback.",
      status: "active",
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

  // Provider team: the Berlin account is a company with an active operations
  // representative (provider.rep@germanyassist.dev) and two pending staff
  // invitations for manual join-page testing. Tokens are generated per run
  // and only printed by local dev seeds; they are never stored in the repo.
  const hashTeamToken = (token) =>
    crypto.createHash("sha256").update(token).digest("hex");
  const newStaffInviteToken = crypto.randomBytes(32).toString("hex");
  const financeStaffInviteToken = crypto.randomBytes(32).toString("hex");
  const teamInviteDefs = [
    {
      email: "new.staff@germanyassist.dev",
      accessLevel: "operations",
      tokenHash: hashTeamToken(newStaffInviteToken),
      status: "pending",
    },
    {
      email: "finance.staff@germanyassist.dev",
      accessLevel: "operations_finance",
      tokenHash: hashTeamToken(financeStaffInviteToken),
      status: "pending",
    },
  ];
  for (const def of teamInviteDefs) {
    const [invite, created] = await db.ProviderTeamInvite.findOrCreate({
      where: {
        serviceProviderId: provider.id,
        email: def.email,
        status: "pending",
      },
      defaults: {
        serviceProviderId: provider.id,
        invitedByUserId: providerUser.id,
        expiresAt: daysFromNow(7),
        lastSentAt: new Date(Date.now() - 10 * 60 * 1000),
        ...def,
      },
    });
    if (!created) {
      await invite.update({
        accessLevel: def.accessLevel,
        tokenHash: def.tokenHash,
        status: def.status,
        expiresAt: daysFromNow(7),
      });
    }
  }
  // The demo rep must stay operations-only; remove any finance permission that
  // an earlier manual test granted to this deterministic demo account.
  const financePermission = await db.Permission.findOne({
    where: { action: "access", resource: "financial" },
  });
  if (financePermission) {
    await db.UserPermission.destroy({
      where: {
        userId: accounts.providerRep.id,
        permissionId: financePermission.id,
      },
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
    {
      amount: 75.0,
      destination: "N26 ···7710",
      reference: "WD-DEVSEED3",
      status: "processing",
      adminNote: null,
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
      performanceReports: false,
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

  const [settingTwo] = await db.ProviderSetting.findOrCreate({
    where: { serviceProviderId: providerTwo.id },
    defaults: {
      serviceProviderId: providerTwo.id,
      ...portalSettings,
      payoutMethod: {
        holder: "Munich Career Studio",
        bank: "Commerzbank",
        iban: "DE44 5004 0000 0532 0130 00",
      },
    },
  });
  await settingTwo.update({
    ...portalSettings,
    payoutMethod: {
      holder: "Munich Career Studio",
      bank: "Commerzbank",
      iban: "DE44 5004 0000 0532 0130 00",
    },
  });

  // Verification requests (identity / category / badge) for the admin dashboard.
  // Provider identities are approved because their demo accounts already own
  // approved categories and are flagged as verified in the provider profile.
  const verificationDefs = [
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      type: "identity",
      status: "approved",
      adminNote: "Identity verified for the Berlin demo account.",
    },
    {
      userId: accounts.providerTwo.id,
      serviceProviderId: providerTwo.id,
      type: "identity",
      status: "approved",
      adminNote: "Identity verified for the Munich demo account.",
    },
    {
      userId: accounts.student.id,
      serviceProviderId: null,
      type: "identity",
      status: "adminRequest",
      adminNote: "Please verify this student account manually (dev seed).",
    },
    {
      userId: client.id,
      serviceProviderId: null,
      type: "identity",
      status: "adminRequest",
      adminNote: "Please verify this account manually (dev seed).",
    },
    // One pending category so the Verification Centre shows a request the
    // admin can approve while testing the listing gate.
    {
      userId: providerTwo.id,
      serviceProviderId: providerTwo.id,
      type: "category",
      status: "pending",
      relatedId: 5,
      adminNote: null,
    },
  ];
  for (const def of verificationDefs) {
    // Match on the identity of the request, not on its status, so re-running
    // the seed converges existing rows instead of adding duplicates.
    const existing = await db.VerificationRequest.findOne({
      where: {
        userId: def.userId,
        serviceProviderId: def.serviceProviderId ?? null,
        type: def.type,
        relatedId: def.relatedId ?? null,
      },
    });
    if (existing) {
      await existing.update({ status: def.status, adminNote: def.adminNote });
    } else {
      await db.VerificationRequest.create(def);
    }
  }

  /* Approved service categories for the demo providers. The listing wizard
   * only offers categories approved in the Verification Centre, so these make
   * provider and provider2 able to create listings out of the box. */
  const approvedCategories = [
    {
      user: providerUser,
      provider,
      categories: [1, 3, 7, 8], // Career Coaching, German Language, Relocation, University
      note: "Categories approved for the Berlin relocation demo account.",
    },
    {
      user: accounts.providerTwo,
      provider: providerTwo,
      categories: [1, 4, 6], // Career Coaching, Translation, Recruitment
      note: "Categories approved for the Munich career demo account.",
    },
  ];
  for (const entry of approvedCategories) {
    for (const categoryId of entry.categories) {
      const existing = await db.VerificationRequest.findOne({
        where: {
          serviceProviderId: entry.provider.id,
          type: "category",
          relatedId: categoryId,
        },
      });
      if (existing) {
        await existing.update({ status: "approved", adminNote: entry.note });
        continue;
      }
      await db.VerificationRequest.create({
        userId: entry.user.id,
        serviceProviderId: entry.provider.id,
        type: "category",
        status: "approved",
        relatedId: categoryId,
        adminNote: entry.note,
      });
    }
  }

  // Clients subscribe to the provider timelines
  const firstTimeline = serviceByTitle.get("German Language Coaching (Monthly)")?.timelines[0];
  if (firstTimeline) {
    for (const userId of [client.id, accounts.student.id, accounts.student3.id]) {
      await db.Subscriber.findOrCreate({
        where: {
          userId,
          relatedId: firstTimeline.id,
          relatedType: "timeline",
        },
        defaults: {
          userId,
          relatedId: firstTimeline.id,
          relatedType: "timeline",
        },
      });
    }
  }

  // A demo coupon (coupon codes must be UUIDv4 in the database)
  const demoCouponCode = "00000000-0000-4000-8000-000000000010";
  await db.Coupon.findOrCreate({
    where: { couponCode: demoCouponCode },
    defaults: {
      couponCode: demoCouponCode,
      discount_rate: 10.0,
      expDate: new Date(Date.now() + 180 * DAY),
    },
  });

  // ---------------- Affiliate demo accounts (ADR 0014) ----------------
  // Mirrors the invite-accept flow in affiliates.services.js: User + UserRole
  // (created by the generic loop above with a null relatedId) + AffiliateProfile
  // linked onto the role. Referral codes are deterministic so the owner can
  // share /r/<code> links when testing.
  const affiliateDefs = [
    {
      key: "affiliate",
      referralCode: "DEVAYLIN",
      status: "active",
      payoutMethod: {
        holder: "Aylin Demir",
        bank: "Deutsche Bank",
        iban: "DE89 3704 0044 0532 0130 00",
      },
      referredClients: ["student", "student2"],
    },
    {
      key: "affiliate2",
      referralCode: "DEVMARCO",
      status: "active",
      payoutMethod: null,
      referredClients: ["student3"],
    },
    {
      // Suspended on purpose: lets the admin test status changes and proves
      // suspended affiliates keep history but earn nothing new.
      key: "affiliate3",
      referralCode: "DEVSARA1",
      status: "suspended",
      payoutMethod: null,
      referredClients: [],
    },
  ];
  const affiliateProfiles = {};
  for (const def of affiliateDefs) {
    const user = accounts[def.key];
    const values = {
      referralCode: def.referralCode,
      commissionRate: 0.01,
      status: def.status,
      payoutMethod: def.payoutMethod,
      cookieDays: 30,
    };
    const [profile] = await db.AffiliateProfile.findOrCreate({
      where: { userId: user.id },
      defaults: { userId: user.id, ...values },
    });
    await profile.update(values);
    await db.UserRole.update(
      { relatedId: profile.id, relatedType: "Affiliate" },
      { where: { userId: user.id, role: "affiliate" } },
    );
    affiliateProfiles[def.key] = profile;
    // First-touch attribution, sticky like production: the referred demo
    // clients keep this affiliate for every future order.
    for (const clientKey of def.referredClients) {
      await accounts[clientKey].update({ referredByAffiliateId: profile.id });
    }
  }

  // Demo commissions for the referred clients' completed orders. This mirrors
  // createAffiliateCommission (server/src/services/affiliateCommission.service.js)
  // row for row — same idempotent per-order guard, same ledger entry and
  // reference — but inlined so the seed stays DB-only (importing that service
  // would open a Redis queue connection at import time). Only clean completed
  // orders are used: disputed/refunded orders would need a clawback row.
  const commissionSeedDefs = [
    {
      affiliateKey: "affiliate",
      orderKeys: ["aisha-anmeldung", "aisha-interview", "omar-cv"],
    },
    {
      affiliateKey: "affiliate2",
      orderKeys: ["sofia-coaching", "sofia-career"],
    },
  ];
  let seededCommissionCount = 0;
  for (const def of commissionSeedDefs) {
    const profile = affiliateProfiles[def.affiliateKey];
    if (!profile || profile.status !== "active") continue;
    for (const orderKey of def.orderKeys) {
      const order = orders[orderKey];
      if (!order) continue;
      const grossCents = Math.max(Math.round(Number(order.amount) * 100), 0);
      const rate = Number(profile.commissionRate);
      const amountCents = Math.round(grossCents * rate);
      if (!Number.isFinite(rate) || rate <= 0 || amountCents <= 0) continue;
      const [commission, created] = await db.AffiliateCommission.findOrCreate({
        where: { orderId: order.id },
        defaults: {
          affiliateProfileId: profile.id,
          orderId: order.id,
          clientUserId: order.userId,
          orderGrossCents: grossCents,
          commissionRate: rate,
          amountCents,
          currency: order.currency || "eur",
          status: "pending",
        },
      });
      if (!created) continue;
      await ledgerService.postEntry({
        userId: profile.userId,
        orderId: order.id,
        kind: "affiliate_commission",
        amount: amountCents / 100,
        currency: order.currency || "eur",
        description: "Affiliate commission",
        reference: `order:${order.id}:affiliate-commission`,
        metadata: {
          affiliateProfileId: profile.id,
          commissionId: commission.id,
          commissionRate: rate,
          orderGrossCents: grossCents,
          source: "dev_seed",
        },
        actorType: "system",
      });
      seededCommissionCount += 1;
    }
  }

  // ---------------- Employer demo accounts (ADR 0015) ----------------
  // Mirrors acceptInvite in employer.services.js: employer_root gets a fresh
  // EmployerProfile linked onto its UserRole; the employer_rep is linked to
  // the root's company exactly like a team-invite accept.
  const employerDefs = [
    {
      key: "employer1",
      companyName: "Berlin Tech Ventures",
      about:
        "Berlin-based software company hiring international professionals for engineering and data roles. Demo employer account for the invite-only employer portal.",
      website: "https://example.com/berlin-tech-ventures",
      city: "Berlin",
      industry: "Software",
      isVerified: true,
    },
    {
      key: "employer2",
      companyName: "Munich Health Labs",
      about:
        "Munich diagnostics laboratory group. Demo employer account with an unverified company profile.",
      website: null,
      city: "Munich",
      industry: "Healthcare",
      isVerified: false,
    },
  ];
  const employerProfiles = {};
  for (const def of employerDefs) {
    const user = accounts[def.key];
    const values = {
      companyName: def.companyName,
      about: def.about,
      website: def.website,
      city: def.city,
      industry: def.industry,
      isVerified: def.isVerified,
    };
    const [profile] = await db.EmployerProfile.findOrCreate({
      where: { userId: user.id },
      defaults: { userId: user.id, ...values },
    });
    await profile.update(values);
    await db.UserRole.update(
      { relatedId: profile.id, relatedType: "EmployerProfile" },
      { where: { userId: user.id, role: "employer_root" } },
    );
    employerProfiles[def.key] = profile;
  }
  // Team rep linked to employer1's company (mirrors a team-invite accept).
  await db.UserRole.update(
    {
      relatedId: employerProfiles.employer1.id,
      relatedType: "EmployerProfile",
    },
    { where: { userId: accounts.employerRep.id, role: "employer_rep" } },
  );

  // Job posts: a mix of active and draft so every portal state is visible.
  const jobPostDefs = [
    {
      employerKey: "employer1",
      title: "Frontend Engineer (React)",
      description:
        "Build and ship customer-facing React features for our relocation platform. Remote-friendly within Germany, visa sponsorship possible for the right candidate.",
      professionCategory: "Software Development",
      employmentType: "full_time",
      location: "Berlin",
      salaryMin: 55000,
      salaryMax: 75000,
      germanLevelRequired: "b1",
      englishLevelRequired: "c1",
      status: "active",
      viewsCount: 12,
    },
    {
      employerKey: "employer1",
      title: "Working Student — Data Analytics",
      description:
        "Part-time working student position supporting the data team with dashboards and reporting. Draft — still being edited.",
      professionCategory: "Data & Analytics",
      employmentType: "part_time",
      location: "Berlin",
      salaryMin: null,
      salaryMax: null,
      germanLevelRequired: "a2",
      englishLevelRequired: "b2",
      status: "draft",
      viewsCount: 0,
    },
    {
      employerKey: "employer2",
      title: "Laboratory Technician",
      description:
        "Run diagnostic samples and maintain lab documentation at our Munich site. Recognition of foreign qualifications supported.",
      professionCategory: "Healthcare",
      employmentType: "full_time",
      location: "Munich",
      salaryMin: 42000,
      salaryMax: 52000,
      germanLevelRequired: "b2",
      englishLevelRequired: "b1",
      status: "active",
      viewsCount: 4,
    },
  ];
  const jobPostsByTitle = new Map();
  for (const def of jobPostDefs) {
    const profile = employerProfiles[def.employerKey];
    const values = {
      description: def.description,
      professionCategory: def.professionCategory,
      employmentType: def.employmentType,
      location: def.location,
      salaryMin: def.salaryMin,
      salaryMax: def.salaryMax,
      germanLevelRequired: def.germanLevelRequired,
      englishLevelRequired: def.englishLevelRequired,
      status: def.status,
      viewsCount: def.viewsCount,
      createdByUserId: accounts[def.employerKey].id,
    };
    const [post] = await db.JobPost.findOrCreate({
      where: { employerProfileId: profile.id, title: def.title },
      defaults: { employerProfileId: profile.id, title: def.title, ...values },
    });
    await post.update(values);
    jobPostsByTitle.set(def.title, post);
  }

  // Demo candidates opt in to employer search (ADR 0015 candidate side), so
  // the candidate search and opportunity-request flows have real rows.
  for (const key of ["student", "student2", "student3"]) {
    await db.UserProfile.update(
      { openToWork: true, openToWorkSince: daysFromNow(-20) },
      { where: { userId: accounts[key].id } },
    );
  }

  // Introductions: the monetization/attribution anchor (ADR 0015). One sent
  // request the candidate can accept/decline, one already accepted, and one
  // from the second employer.
  const introductionDefs = [
    {
      employerKey: "employer1",
      candidateKey: "student",
      jobPostTitle: "Frontend Engineer (React)",
      status: "sent",
      message:
        "Hi Aisha — your profile matches our Frontend Engineer role. Would you be open to a first call next week?",
      employerNotes: "Strong B1 German; check visa status on the call.",
    },
    {
      employerKey: "employer1",
      candidateKey: "student2",
      jobPostTitle: "Frontend Engineer (React)",
      status: "accepted",
      message:
        "Hi Omar — we liked your CV makeover results. Interested in our Frontend Engineer opening?",
      employerNotes: null,
    },
    {
      employerKey: "employer2",
      candidateKey: "student3",
      jobPostTitle: "Laboratory Technician",
      status: "sent",
      message:
        "Hello Sofia — your background fits our Laboratory Technician position in Munich. Happy to answer questions.",
      employerNotes: null,
    },
  ];
  for (const def of introductionDefs) {
    const profile = employerProfiles[def.employerKey];
    const post = jobPostsByTitle.get(def.jobPostTitle);
    const values = {
      jobPostId: post ? post.id : null,
      source: "contact_request",
      status: def.status,
      message: def.message,
      employerNotes: def.employerNotes,
    };
    const existing = await db.Introduction.findOne({
      where: {
        employerProfileId: profile.id,
        candidateUserId: accounts[def.candidateKey].id,
      },
    });
    if (existing) {
      await existing.update(values);
    } else {
      await db.Introduction.create({
        employerProfileId: profile.id,
        candidateUserId: accounts[def.candidateKey].id,
        ...values,
      });
    }
  }

  // Notifications for the demo accounts
  const notificationDefs = [
    {
      userId: client.id,
      message: "Your order for Visa Application Assistance is completed.",
      title: "Order completed",
      type: "info",
      category: "orders",
      tag: "order_completed",
      isUrgent: false,
      isRead: false,
      url: `/orders`,
      metadata: { source: "dev_seed" },
    },
    {
      userId: client.id,
      message: "New message from Berlin Relocation Experts.",
      title: "New message",
      type: "alert",
      category: "system",
      tag: "message",
      isUrgent: true,
      isRead: false,
      url: `/messages`,
      metadata: {
        source: "dev_seed",
        templateKey: "message.new",
        templateParams: {},
      },
    },
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      message: "New order received for German Language Coaching (Monthly).",
      title: "New order request",
      type: "info",
      category: "orders",
      tag: "new_order",
      isUrgent: true,
      isRead: false,
      url: `/orders`,
      metadata: {
        source: "dev_seed",
        chips: [{ label: "Order #ORD-8820" }, { label: "€130" }],
        actions: [
          {
            id: "viewOrder",
            label: "View order",
            url: "/dashboard/orders",
            tone: "primary",
          },
        ],
      },
    },
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      message: "Your identity verification request is pending review.",
      title: "Verification pending review",
      type: "warning",
      category: "verification",
      tag: "verification",
      isUrgent: false,
      isRead: true,
      url: `/verification`,
      metadata: {
        source: "dev_seed",
      },
    },
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      message:
        "A client opened a dispute on order #ORD-8780. Respond within the timeframe shown in the Resolution Center.",
      title: "A client opened a dispute",
      type: "alert",
      category: "orders",
      tag: "dispute",
      isUrgent: true,
      isRead: false,
      url: `/disputes`,
      metadata: {
        source: "dev_seed",
        templateKey: "dispute.raised",
        templateParams: {
          orderRef: "ORD-8780",
        },
        chips: [
          { label: "Order #ORD-8780" },
          { label: "€150 protected" },
        ],
        actions: [
          {
            id: "viewDispute",
            label: "Resolution Center",
            url: "/dashboard/disputes",
            tone: "danger",
          },
        ],
        details: [
          {
            label: "Trigger",
            value: "The client filed a formal dispute about this order.",
          },
          {
            label: "Deadline to respond",
            value: "Reply within the timeframe shown in the Resolution Center.",
          },
        ],
      },
    },
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      message:
        "The deadline for order #ORD-8749 has passed. Deliver the work or contact the client immediately.",
      title: "Order delivery is overdue",
      type: "warning",
      category: "orders",
      tag: "deadline",
      isUrgent: true,
      isRead: false,
      url: `/orders`,
      metadata: {
        source: "dev_seed",
        templateKey: "order.deadline.overdue",
        templateParams: {
          orderRef: "ORD-8749",
          serviceTitle: "B1 Workshop",
        },
        chips: [{ label: "Order #ORD-8749" }, { label: "B1 Workshop" }],
      },
    },
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      message:
        "Your withdrawal request for €1,120 has been processed and will be transferred after manual review.",
      title: "Payout processed",
      type: "info",
      category: "finance",
      tag: "payout",
      isUrgent: false,
      isRead: true,
      url: `/finance`,
      metadata: {
        source: "dev_seed",
        templateKey: "payout.updated",
        templateParams: {
          amount: 1120,
          currency: "eur",
          status: "approved",
        },
        chips: [{ label: "€1,120 net" }, { label: "IBAN ending ···4821" }],
      },
    },
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      message:
        "Good news! Your service 'German B2 Workshop' has been approved. Publish it to make it visible to clients.",
      title: "Your service is approved",
      type: "info",
      category: "orders",
      tag: "service_approved",
      isUrgent: false,
      isRead: true,
      url: `/services`,
      metadata: {
        source: "dev_seed",
        templateKey: "service.approved",
        templateParams: {
          serviceTitle: "German B2 Workshop",
        },
        chips: [{ label: "German B2 Workshop" }],
      },
    },
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      message:
        "Your identity verification is complete. Your profile is now fully active.",
      title: "Your ID is verified",
      type: "info",
      category: "verification",
      tag: "verification",
      isUrgent: false,
      isRead: true,
      url: `/verification`,
      metadata: {
        source: "dev_seed",
        templateKey: "verification.updated",
        templateParams: {
          status: "approved",
        },
        chips: [{ label: "Identity approved" }],
      },
    },
    {
      userId: providerUser.id,
      serviceProviderId: provider.id,
      message:
        "A login to your account from a new device/location was detected. If this wasn't you, secure your account immediately.",
      title: "New login detected",
      type: "alert",
      category: "system",
      tag: "security",
      isUrgent: true,
      isRead: false,
      url: `/settings`,
      metadata: {
        source: "dev_seed",
        templateKey: "security.login",
        templateParams: {},
        actions: [
          {
            id: "secureAccount",
            label: "Secure account",
            url: "/dashboard/settings",
            tone: "danger",
          },
        ],
      },
    },
    {
      userId: accounts.providerTwo.id,
      serviceProviderId: providerTwo.id,
      message: "New CV & LinkedIn Makeover order from Omar Haddad.",
      title: "New order request",
      type: "info",
      category: "orders",
      tag: "new_order",
      isUrgent: true,
      isRead: false,
      url: `/orders`,
      metadata: { source: "dev_seed" },
    },
    {
      userId: accounts.student.id,
      message: "Your German for Professionals cohort starts in two weeks.",
      title: "Your cohort starts soon",
      type: "info",
      category: "orders",
      tag: "reminder",
      isUrgent: false,
      isRead: false,
      url: `/orders`,
      metadata: { source: "dev_seed" },
    },
    {
      userId: accounts.student2.id,
      message: "Your CV makeover has been delivered.",
      title: "Order delivered",
      type: "info",
      category: "orders",
      tag: "delivered",
      isUrgent: false,
      isRead: true,
      url: `/orders`,
      metadata: { source: "dev_seed" },
    },
    {
      userId: accounts.student3.id,
      message: "A new viewing appointment was added to your apartment search.",
      title: "New viewing appointment",
      type: "alert",
      category: "system",
      tag: "reminder",
      isUrgent: true,
      isRead: false,
      url: `/messages`,
      metadata: { source: "dev_seed" },
    },
    {
      userId: accounts.admin.id,
      message: "5 verification requests are waiting for review.",
      title: "Verification requests waiting",
      type: "alert",
      category: "verification",
      tag: "verification",
      isUrgent: true,
      isRead: false,
      url: `/dashboard/verification-requests`,
      metadata: { source: "dev_seed" },
    },
  ];
  for (const def of notificationDefs) {
    // Match on the stable recipient + message rather than the JSON metadata,
    // which is not guaranteed to compare in a stable key order.
    const existing = await db.Notification.findOne({
      where: {
        userId: def.userId ?? null,
        serviceProviderId: def.serviceProviderId ?? null,
        isAdmin: def.isAdmin ?? false,
        message: def.message,
      },
    });
    if (!existing) await db.Notification.create(def);
  }

  const [eventCount, teamInviteCount, withdrawalCount, settingCount] =
    await Promise.all([
      db.ProviderEvent.count({
        where: { createdByUserId: accounts.admin.id },
      }),
      db.ProviderTeamInvite.count({
        where: { serviceProviderId: provider.id },
      }),
      db.Withdrawal.count({ where: { serviceProviderId: provider.id } }),
      db.ProviderSetting.count(),
    ]);
  console.log(
    `   Portal seeds: ${eventCount} events, ${teamInviteCount} team invites, ` +
      `${withdrawalCount} withdrawals, ${settingCount} settings`,
  );
  if (isLocalSeedEnvironment) {
    console.log(
      `   Team join demo link: /join/team/${newStaffInviteToken} (new.staff@germanyassist.dev)`,
    );
  }
  console.log(
    `   Marketplace seeds: ${serviceByTitle.size} services, ` +
      `${Object.keys(orders).length} orders, ${disputeDefs.length} disputes, ` +
      `${chatCount} chats`,
  );
  console.log(
    `   Affiliate/employer seeds: ${Object.keys(affiliateProfiles).length} affiliates ` +
      `(${seededCommissionCount} commissions), ` +
      `${Object.keys(employerProfiles).length} employers, ` +
      `${jobPostsByTitle.size} job posts, ${introductionDefs.length} introductions`,
  );

  console.log("✅ Dev accounts ready:");
  for (const [key, account] of Object.entries(ACCOUNTS)) {
    const credential = seedCredentials[key];
    if (isLocalSeedEnvironment && credential.generated) {
      console.log(`   ${account.email} / ${credential.password} (${account.role})`);
    } else {
      console.log(
        `   ${account.email} (${account.role}) — password from ${credential.source}`,
      );
    }
  }
  if (!isLocalSeedEnvironment) {
    console.log(
      "   Demo passwords were supplied through the environment and are not printed.",
    );
  }
}
