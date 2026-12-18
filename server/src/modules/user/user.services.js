import { sequelize } from "../../configs/database.js";
import { roleTemplates } from "../../database/templates.js";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import AssetService from "../../services/assts.services.js";
import authUtil from "../../utils/authorize.util.js";
import bcryptUtil from "../../utils/bcrypt.util.js";
import { AppError } from "../../utils/error.class.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { errorLogger } from "../../utils/loggers.js";
import { NOTIFICATION_EVENTS } from "../../configs/constants.js";
import notificationQueue from "../../jobs/queues/notification.queue.js";
import AssetRepository from "../assets/assets.repository.js";
import authServices from "../auth/auth.service.js";
import { normalizeSignupLegalAcceptance } from "../auth/signupLegal.js";
import affiliatesServices from "../affiliates/affiliates.services.js";
import permissionServices from "../permission/permission.services.js";
import verificationRequestRepository from "../verificationRequests/verificationRequest.repository.js";
import userDomain from "./user.domain.js";
import userMapper from "./user.mapper.js";
import userRepository from "./user.repository.js";
import db from "../../database/index.js";

const getFile = (files, field) => files?.[field]?.[0] || null;

// Helper to process category files - parses categoryEntries and maps files to categories
// categoryEntries: [{"categoryId": "german_language", "fileIndices": [0, 1]}, ...]
// files: array of uploaded files from req.files?.categoryFiles
const processCategoryFiles = (body, files) => {
  const categoryFilesMap = {};

  if (!body.categoryEntries || !files || files.length === 0) {
    return categoryFilesMap;
  }

  try {
    const categoryEntries = JSON.parse(body.categoryEntries);

    categoryEntries.forEach(({ categoryId, fileIndices }) => {
      categoryFilesMap[categoryId] = fileIndices
        .filter((idx) => files[idx])
        .map((idx) => files[idx]);
    });
  } catch (e) {
    console.error("Error parsing categoryEntries:", e);
  }

  return categoryFilesMap;
};

export const registerClient = async (body, files, { referralCookie = null } = {}) => {
  const googleIdentity = authServices.resolveGoogleSignupIdentity(body);
  const legalAcceptance = normalizeSignupLegalAcceptance(body);
  const t = await sequelize.transaction();
  try {
    const {
      firstName,
      lastName,
      dob,
      image,
      phone,
      nationality,
      countryOfResidence,
      bio,
    } = body;
    const email = googleIdentity ? googleIdentity.email : body.email;
    const password = googleIdentity
      ? null
      : await bcryptUtil.hashPasswordAsync(body.password);
    // Referral attribution (ADR 0014 D2): resolve the first-touch ga_ref
    // cookie to an active affiliate. Invalid/absent cookies and
    // self-referrals resolve to null — signup stays backward-compatible.
    const referredByAffiliateId = referralCookie
      ? await affiliatesServices.resolveReferralAttribution(referralCookie, email)
      : null;
    const userData = {
      firstName,
      lastName,
      email,
      password,
      googleId: googleIdentity ? googleIdentity.googleId : null,
      dob,
      isVerified: Boolean(googleIdentity),
      referredByAffiliateId,
      ...legalAcceptance,
      UserRole: {
        role: "client",
        relatedType: "client",
        relatedId: null,
      },
      UserProfile: {
        nationality: nationality,
        countryOfResidence: countryOfResidence,
        phoneNumber: phone,
      },
    };
    const profileImage = getFile(files, "profileImage");
    const profileImageUrl = body.profileImageUrl;
    const idDocument = getFile(files, "idDocument");
    const userExists = await userRepository.getUserByEmail(email);
    if (userExists) {
      throw new AppError(
        409,
        "User already exists",
        false,
        "Email already in use",
      );
    }
    if (googleIdentity) {
      const linkedAccount = await db.User.findOne({
        where: { googleId: googleIdentity.googleId },
        attributes: ["id"],
      });
      if (linkedAccount) {
        throw new AppError(
          409,
          "Google account already linked",
          true,
          "This Google account is already linked to another account.",
        );
      }
    }
    const user = await userRepository.createUser(userData, t);
    await permissionServices.initPermissions(user.id, roleTemplates.client, t);
    // ADR 0016: a password signup does not receive a session before email
    // verification. Google signups are verified at creation and keep theirs.
    const tokens = googleIdentity ? jwtUtils.generateTokens(user) : null;
    const sanitizedUser = await userMapper.sanitizeUser(user);
    if (profileImage) {
      await AssetService.uploadAsset({
        files: [profileImage],
        ownerId: user.id,
        typeKey: "userImage",
        userId: user.id,
        transaction: t,
      });
    } else if (!googleIdentity && profileImageUrl) {
      // Google signup tickets must not trigger a third-party image fetch.
      const userProfile = await AssetService.createAssetFromUrl({
        url: profileImageUrl,
        ownerId: user.id,
        typeKey: "userImage",
        userId: user.id,
        transaction: t,
      });
    }

    if (idDocument) {
      const request = await verificationRequestRepository.createRequest(
        {
          auth: user,
          userId: user.id,
          relatedId: user.id,
          type: "identity",
        },
        t,
      );
      await AssetService.uploadAsset({
        files: [idDocument],
        ownerId: request.id,
        typeKey:
          idDocument.mimetype === "application/pdf"
            ? "verificationDocument"
            : "verificationImage",
        userId: user.id,
        transaction: t,
      });
    }
    await t.commit();
    if (!googleIdentity) {
      await authServices.sendVerificationEmail(email, user.id);
    }
    // ADR 0018 D3: notify the affiliate when a referred client signs up.
    // Fires once per attributed signup, after the transaction commits.
    // No client PII is passed — the handler only needs the profile id.
    if (referredByAffiliateId) {
      await notificationQueue
        .add(NOTIFICATION_EVENTS.AFFILIATE.REFERRAL_SIGNUP, {
          affiliateProfileId: referredByAffiliateId,
        })
        .catch((error) =>
          errorLogger("Failed to queue affiliate referral-signup notification:", error),
        );
    }
    return {
      user: sanitizedUser,
      ...(tokens
        ? { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }
        : {}),
    };
  } catch (error) {
    await t.rollback();
    throw error;
  }
};

export async function registerRep(body, auth) {
  const t = await sequelize.transaction();
  try {
    const permission = await authUtil.checkRoleAndPermission(
      auth,
      ["service_provider_root", "employer_root"],
      true,
      "user",
      "create",
    );
    if (!permission) throw new AppError(403, "forbidden", true, "forbidden");
    const { role, relatedType } = userDomain.setRoleAndTypeRep(auth.role);
    const { firstName, lastName, email, dob, image } = body;
    const existingUser = await userRepository.getUserByEmail(email, t);
    if (existingUser) {
      throw new AppError(
        409,
        "User already exists",
        false,
        "Email already in use",
      );
    }
    const password = await bcryptUtil.hashPasswordAsync(body.password);
    const user = await userRepository.createUser(
      {
        firstName,
        lastName,
        email,
        password,
        dob,
        image,
        isVerified: false,
        UserRole: {
          role,
          relatedType,
          relatedId: auth.relatedId,
        },
      },
      t,
    );
    await permissionServices.initPermissions(user.id, roleTemplates[role], t);
    const sanitizedUser = await userMapper.sanitizeUser(user);
    await t.commit();
    await authServices.sendVerificationEmail(email, user.id);
    return {
      user: sanitizedUser,
    };
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

export async function registerAdmin(body, auth) {
  const t = await sequelize.transaction();
  try {
    const permission = await authUtil.checkRoleAndPermission(
      auth,
      ["super_admin"],
      true,
      "admin",
      "create",
    );
    const { firstName, lastName, email, dob, image } = body;
    const phoneNumber = body.phone || body.phoneNumber || null;
    const existingUser = await userRepository.getUserByEmail(email, t);
    if (existingUser) {
      throw new AppError(
        409,
        "User already exists",
        false,
        "Email already in use",
      );
    }
    const password = await bcryptUtil.hashPasswordAsync(body.password);
    const user = await userRepository.createUser(
      {
        firstName,
        lastName,
        email,
        password,
        dob,
        image,
        isVerified: false,
        UserRole: {
          role: "admin",
          relatedType: "admin",
          relatedId: null,
        },
        UserProfile: {
          phoneNumber,
        },
      },
      t,
    );
    await permissionServices.initPermissions(user.id, roleTemplates.admin, t);
    const sanitizedUser = await userMapper.sanitizeUser(user);
    await t.commit();
    await authServices.sendVerificationEmail(email, user.id);
    return {
      user: sanitizedUser,
    };
  } catch (error) {
    await t.rollback();
    throw error;
  }
}

export async function getAllUsers(auth, query = {}) {
  await authUtil.checkRoleAndPermission(
    auth,
    ["admin", "super_admin"],
    true,
    "user",
    "read",
  );
  const hasListParams = ["page", "limit", "search", "isVerified", "role"].some(
    (key) => query?.[key] !== undefined && query?.[key] !== "",
  );
  if (!hasListParams) {
    const users = await userRepository.getAllUsers();
    return await Promise.all(users.map((e) => userMapper.sanitizeUser(e)));
  }

  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const isVerified =
    query.isVerified === "true" || query.isVerified === true
      ? true
      : query.isVerified === "false" || query.isVerified === false
        ? false
        : undefined;
  const { rows, count } = await userRepository.adminListUsers({
    limit,
    offset: (page - 1) * limit,
    search: query.search,
    isVerified,
    role: query.role,
  });
  const data = await Promise.all(
    rows.map((row) => userMapper.sanitizeUser(row)),
  );
  return {
    data,
    page,
    limit,
    total: count,
    totalPages: Math.max(Math.ceil(count / limit), 1),
  };
}
export async function getReps(auth) {
  await authUtil.checkRoleAndPermission(
    auth,
    ["service_provider_root", "service_provider_rep"],
    true,
    "user",
    "read",
  );
  const users = await userRepository.getBusinessReps(auth.relatedId);
  const sanitizedUsers = users.map(async (e) => {
    return await userMapper.sanitizeUser(e);
  });
  return await Promise.all(sanitizedUsers);
}
export async function getOnboarding(userId) {
  const [user, profile] = await Promise.all([
    db.User.findByPk(userId, {
      attributes: ["id", "onboardingCompletedAt"],
    }),
    db.UserProfile.findOne({ where: { userId } }),
  ]);
  if (!user) throw new AppError(404, "User not found", true, "User not found");
  return {
    completed: Boolean(user.onboardingCompletedAt),
    completedAt: user.onboardingCompletedAt,
    answers: {
      background: profile?.background || null,
      objective: profile?.objective || null,
      readiness: profile?.readiness || null,
      germanLevel: profile?.germanLevel || null,
      englishLevel: profile?.englishLevel || null,
      city: profile?.city || null,
      nationality: profile?.nationality || null,
      countryOfResidence: profile?.countryOfResidence || null,
    },
  };
}

const ONBOARDING_ENUMS = {
  background: ["student", "job_seeker", "skilled_worker", "ausbildung", "other"],
  objective: ["study", "work", "ausbildung", "relocation"],
  readiness: ["exploring", "preparing", "ready_to_apply", "already_moving"],
  germanLevel: ["none", "a1", "a2", "b1", "b2", "c1", "c2", "native"],
  englishLevel: ["none", "a1", "a2", "b1", "b2", "c1", "c2", "native"],
};

export async function saveOnboarding(userId, payload = {}) {
  const answers = {};
  for (const [field, allowed] of Object.entries(ONBOARDING_ENUMS)) {
    if (payload[field] === undefined) continue;
    if (payload[field] === null) {
      answers[field] = null;
      continue;
    }
    if (!allowed.includes(payload[field])) {
      throw new AppError(
        422,
        `Invalid value for ${field}`,
        true,
        `Invalid ${field}`,
      );
    }
    answers[field] = payload[field];
  }
  if (payload.city !== undefined) {
    answers.city = String(payload.city || "").slice(0, 120) || null;
  }
  if (!Object.keys(answers).length) {
    throw new AppError(422, "No answers submitted", true, "No answers submitted");
  }

  await sequelize.transaction(async (t) => {
    const [profile] = await db.UserProfile.findOrCreate({
      where: { userId },
      defaults: { userId },
      transaction: t,
    });
    await profile.update(answers, { transaction: t });
    await db.User.update(
      { onboardingCompletedAt: new Date() },
      { where: { id: userId }, transaction: t },
    );
  });

  return getOnboarding(userId);
}

export const updateImage = async (auth, file) => {
  // 1.first i accept the image from the user
  // 2.i need to mark the current image as unconfirmed in the assets
  // 3.i need to save the new image and receive the url from the s3 service and the upload service
  // 4.i need to update the image in the database which will happen automatically in the upload service
  const t = await sequelize.transaction();
  try {
    const profileImageIds = await AssetRepository.findProfileImageId(
      auth.id,
      t,
    );
    if (profileImageIds?.length) {
      await AssetRepository.markAsUnconfirmed(profileImageIds, t);
    }
    const result = await AssetService.uploadAsset({
      files: [file],
      ownerId: auth.id,
      typeKey: "userImage",
      userId: auth.id,
      transaction: t,
    });
    await t.commit();
    return result;
  } catch (error) {
    errorLogger(error);
    await t.rollback();
    throw error;
  }
};

const userServices = {
  updateImage,
  registerClient,
  registerRep,
  registerAdmin,
  getAllUsers,
  getReps,
  getOnboarding,
  saveOnboarding,
};
export default userServices;
