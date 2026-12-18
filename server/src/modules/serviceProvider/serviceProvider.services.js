import { Op } from "sequelize";
import { sequelize } from "../../configs/database.js";
import db from "../../database/index.js";
import bcryptUtil from "../../utils/bcrypt.util.js";
import { AppError } from "../../utils/error.class.js";
import userRepository from "../user/user.repository.js";
import serviceProviderRepository from "./serviceProvider.repository .js";
import authServices from "../auth/auth.service.js";
import { normalizeSignupLegalAcceptance } from "../auth/signupLegal.js";
import userDomain from "../user/user.domain.js";
import permissionServices from "../permission/permission.services.js";
import { roleTemplates } from "../../database/templates.js";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import userMapper from "../user/user.mapper.js";
import AssetService from "../../services/assts.services.js";
import AssetRepository from "../assets/assets.repository.js";
import verificationRequestRepository from "../verificationRequests/verificationRequest.repository.js";
import badgeService from "../../services/badge.service.js";
import { PROVIDER_TYPES } from "../../configs/constants.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { resolveProviderTimezone } from "../../utils/providerTimezone.util.js";
import { stableDisplayImageUrl } from "../../configs/s3Configs.js";

const getFile = (files, field) => files?.[field]?.[0] || null;

const MAX_CATEGORIES = 2;
const MAX_FILES_PER_CATEGORY = 10;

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

    if (categoryEntries.length > MAX_CATEGORIES) {
      throw new AppError(
        400,
        `Only ${MAX_CATEGORIES} category is allowed`,
        true,
      );
    }

    categoryEntries.forEach(({ categoryId, fileIndices }) => {
      if (fileIndices.length > MAX_FILES_PER_CATEGORY) {
        throw new AppError(
          400,
          `Maximum ${MAX_FILES_PER_CATEGORY} files allowed per category`,
          true,
        );
      }
      categoryFilesMap[categoryId] = fileIndices
        .filter((idx) => files[idx])
        .map((idx) => files[idx]);
    });
  } catch (e) {
    if (e instanceof AppError) throw e;
    console.error("Error parsing categoryEntries:", e);
  }

  return categoryFilesMap;
};

export const registerFreelancer = async (body, files) => {
  const googleIdentity = authServices.resolveGoogleSignupIdentity(body);
  const legalAcceptance = normalizeSignupLegalAcceptance(body);
  const t = await sequelize.transaction();
  try {
    const {
      firstName,
      lastName,
      phone,
      nationality,
      countryOfResidence,
      about,
    } = body;
    const email = googleIdentity ? googleIdentity.email : body.email;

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

    const spData = {
      name: firstName + " " + lastName,
      about: about || "",
      phoneNumber: phone,
      email,
      type: PROVIDER_TYPES.freelancer, //"freelancer",
    };

    const sp = await serviceProviderRepository.createServiceProvider(spData, t);
    const hashedPassword = googleIdentity
      ? null
      : await bcryptUtil.hashPasswordAsync(body.password);
    const domain = userDomain.setRoleAndType("serviceProvider");
    const { rootRole, rootRelatedType } = domain;

    const user = await userRepository.createUser(
      {
        firstName,
        lastName,
        email,
        password: hashedPassword,
        googleId: googleIdentity ? googleIdentity.googleId : null,
        isVerified: Boolean(googleIdentity),
        ...legalAcceptance,
        UserRole: {
          role: rootRole,
          relatedType: rootRelatedType,
          relatedId: sp.id,
        },
        UserProfile: {
          nationality,
          countryOfResidence,
          phoneNumber: phone,
        },
      },
      t,
    );
    await permissionServices.initPermissions(
      user.id,
      roleTemplates[rootRole],
      t,
    );

    const profileImage = getFile(files, "profileImage");
    const profileImageUrl = body.profileImageUrl;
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
      await AssetService.createAssetFromUrl({
        url: profileImageUrl,
        ownerId: user.id,
        typeKey: "userImage",
        userId: user.id,
        transaction: t,
      });
    }

    const idDocument = getFile(files, "idDocument");
    const proofOfResidence = getFile(files, "proofOfResidence");
    // Freelancer documents are optional, but any document that is attached must
    // be stored. Business registration is a company-only accreditation.
    if (idDocument || proofOfResidence) {
      const request = await verificationRequestRepository.createRequest(
        {
          userId: user.id,
          serviceProviderId: sp.id,
          type: "identity",
          relatedId: sp.id,
        },
        t,
      );
      if (idDocument) {
        await AssetService.uploadAsset({
          files: [idDocument],
          ownerId: request.id,
          typeKey:
            idDocument.mimetype === "application/pdf"
              ? "verificationDocument"
              : "verificationImage",
          label: "Identity Document",
          userId: user.id,
          transaction: t,
        });
      }
      if (proofOfResidence) {
        await AssetService.uploadAsset({
          files: [proofOfResidence],
          ownerId: request.id,
          typeKey:
            proofOfResidence.mimetype === "application/pdf"
              ? "verificationDocument"
              : "verificationImage",
          label: "proofOfResidence",
          userId: user.id,
          transaction: t,
        });
      }
    }

    // Process category credential files
    // categoryEntries tells us which file indices belong to which category
    const categoryFiles = files?.categoryFiles || [];
    const categoryFilesMap = processCategoryFiles(body, categoryFiles);

    // For each category, create a verification request and upload the files
    for (const [categoryId, catFiles] of Object.entries(categoryFilesMap)) {
      if (catFiles && catFiles.length > 0) {
        const categoryRequest =
          await verificationRequestRepository.createRequest(
            {
              userId: user.id,
              serviceProviderId: sp.id,
              type: "category",
              relatedId: hashIdUtil.hashIdDecode(categoryId),
              isPrimary: true,
            },
            t,
          );
        await AssetService.uploadAsset({
          files: catFiles,
          ownerId: categoryRequest.id,
          typeKey: "verificationDocument",
          label: `Category: ${hashIdUtil.hashIdDecode(categoryId)}`,
          userId: user.id,
          transaction: t,
        });
      }
    }

    // ADR 0016: a password signup does not receive a session before email
    // verification. Google signups are verified at creation and keep theirs.
    const tokens = googleIdentity ? jwtUtils.generateTokens(user) : null;
    const sanitizedUser = await userMapper.sanitizeUser(user);

    await t.commit();
    if (!googleIdentity) {
      await authServices.sendVerificationEmail(email, user.id);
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

export const registerCompany = async (body, files) => {
  const googleIdentity = authServices.resolveGoogleSignupIdentity(body);
  const legalAcceptance = normalizeSignupLegalAcceptance(body);
  const t = await sequelize.transaction();
  try {
    const {
      firstName,
      lastName,
      companyName,
      phone,
      nationality,
      countryOfResidence,
      about,
    } = body;
    const email = googleIdentity ? googleIdentity.email : body.email;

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

    const spData = {
      name: companyName,
      about: about || "",
      phoneNumber: phone,
      email,
      type: PROVIDER_TYPES.company, //"company",
    };

    const sp = await serviceProviderRepository.createServiceProvider(spData, t);
    const hashedPassword = googleIdentity
      ? null
      : await bcryptUtil.hashPasswordAsync(body.password);
    // TODO replace with the constants created
    const domain = userDomain.setRoleAndType("serviceProvider");
    const { rootRole, rootRelatedType } = domain;

    const user = await userRepository.createUser(
      {
        firstName,
        lastName,
        email,
        password: hashedPassword,
        googleId: googleIdentity ? googleIdentity.googleId : null,
        isVerified: Boolean(googleIdentity),
        ...legalAcceptance,
        UserRole: {
          role: rootRole,
          relatedType: rootRelatedType,
          relatedId: sp.id,
        },
        UserProfile: {
          nationality,
          countryOfResidence,
          phoneNumber: phone,
        },
      },
      t,
    );

    await permissionServices.initPermissions(
      user.id,
      roleTemplates[rootRole],
      t,
    );

    const profileImage = getFile(files, "profileImage");
    const profileImageUrl = body.profileImageUrl;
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
      await AssetService.createAssetFromUrl({
        url: profileImageUrl,
        ownerId: user.id,
        typeKey: "userImage",
        userId: user.id,
        transaction: t,
      });
    }
    const idDocument = getFile(files, "idDocument");
    const proofOfResidence = getFile(files, "proofOfResidence");
    const businessRegistration = getFile(files, "businessRegistration");
    if (idDocument || proofOfResidence || businessRegistration) {
      const request = await verificationRequestRepository.createRequest(
        {
          userId: user.id,
          serviceProviderId: sp.id,
          type: "identity",
          relatedId: sp.id,
        },
        t,
      );

      if (idDocument) {
        await AssetService.uploadAsset({
          files: [idDocument],
          ownerId: request.id,
          typeKey:
            idDocument.mimetype === "application/pdf"
              ? "verificationDocument"
              : "verificationImage",
          userId: user.id,
          label: "Identity Document",
          transaction: t,
        });
      }
      if (proofOfResidence) {
        await AssetService.uploadAsset({
          files: [proofOfResidence],
          ownerId: request.id,
          typeKey:
            proofOfResidence.mimetype === "application/pdf"
              ? "verificationDocument"
              : "verificationImage",
          userId: user.id,
          label: "proofOfResidence",
          transaction: t,
        });
      }
      if (businessRegistration) {
        await AssetService.uploadAsset({
          files: [businessRegistration],
          ownerId: request.id,
          typeKey:
            businessRegistration.mimetype === "application/pdf"
              ? "verificationDocument"
              : "verificationImage",
          userId: user.id,
          label: "businessRegistration",
          transaction: t,
        });
      }
    }

    // Process category credential files
    // categoryEntries tells us which file indices belong to which category
    const categoryFiles = files?.categoryFiles || [];
    const categoryFilesMap = processCategoryFiles(body, categoryFiles);

    // For each category, create a verification request and upload the files
    for (const [categoryId, catFiles] of Object.entries(categoryFilesMap)) {
      if (catFiles && catFiles.length > 0) {
        const categoryRequest =
          await verificationRequestRepository.createRequest(
            {
              userId: user.id,
              serviceProviderId: sp.id,
              type: "category",
              relatedId: hashIdUtil.hashIdDecode(categoryId),
              isPrimary: true,
            },
            t,
          );
        await AssetService.uploadAsset({
          files: catFiles,
          ownerId: categoryRequest.id,
          typeKey: "verificationDocument",
          label: `Category: ${hashIdUtil.hashIdDecode(categoryId)}`,
          userId: user.id,
          transaction: t,
        });
      }
    }

    // ADR 0016: a password signup does not receive a session before email
    // verification. Google signups are verified at creation and keep theirs.
    const tokens = googleIdentity ? jwtUtils.generateTokens(user) : null;
    const sanitizedUser = await userMapper.sanitizeUser(user);

    await t.commit();
    if (!googleIdentity) {
      await authServices.sendVerificationEmail(email, user.id);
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

export const createServiceProvider = async (body = {}) => {
  const t = await sequelize.transaction();
  try {
    const name = body.name?.trim();
    const email = body.email?.trim()?.toLowerCase();
    const phoneNumber = body.phoneNumber || body.phone_number || body.phone;
    if (!name || !email)
      throw new AppError(
        422,
        "name and email are required",
        true,
        "name and email are required",
      );

    const existingUser = await userRepository.getUserByEmail(email);
    if (existingUser)
      throw new AppError(
        409,
        "User already exists",
        false,
        "Email already in use",
      );

    const profile = await serviceProviderRepository.createServiceProvider(
      {
        name,
        about: body.about || "",
        description: body.description || "",
        phoneNumber,
        image: body.image,
        email,
        type: body.type || PROVIDER_TYPES.company,
      },
      t,
    );

    // Admins can create a provider together with its root dashboard account.
    if (body.password) {
      const domain = userDomain.setRoleAndType("serviceProvider");
      // The admin form only collects a company name; derive model-safe names.
      const safeName = name
        .replace(/[^\p{L}\p{M}\u0640'’ʼ.\-\s]/gu, "")
        .trim()
        .replace(/\s+/g, " ");
      const [derivedFirst = "", ...derivedRest] = safeName.split(" ");
      const firstName =
        body.firstName || (derivedFirst.slice(0, 50) || "Provider");
      const lastName =
        body.lastName || (derivedRest.join(" ").slice(0, 50) || "Root");
      const user = await userRepository.createUser(
        {
          firstName,
          lastName,
          email,
          password: await bcryptUtil.hashPasswordAsync(body.password),
          isVerified: true,
          UserRole: {
            role: domain.rootRole,
            relatedType: domain.rootRelatedType,
            relatedId: profile.id,
          },
          UserProfile: {
            nationality: body.nationality || null,
            countryOfResidence: body.countryOfResidence || null,
            phoneNumber,
          },
        },
        t,
      );
      await permissionServices.initPermissions(
        user.id,
        roleTemplates[domain.rootRole],
        t,
      );
    }

    await t.commit();
    return profile.toJSON();
  } catch (error) {
    await t.rollback();
    throw error;
  }
};

async function getDeactivatedRootProviderIds(ids = null) {
  const hasFilter = Array.isArray(ids);
  const providerIds = hasFilter
    ? [...new Set(ids.map(Number).filter(Number.isInteger))]
    : null;
  if (hasFilter && providerIds.length === 0) return new Set();
  const rows = await db.UserRole.findAll({
    where: {
      relatedType: "ServiceProvider",
      ...(hasFilter ? { relatedId: { [Op.in]: providerIds } } : {}),
      // Only an active organisation owner closing their account hides the
      // org; a deactivated representative must leave the active org visible.
      role: "service_provider_root",
      isActive: true,
    },
    include: [
      {
        model: db.User,
        attributes: [],
        where: {
          [Op.or]: [
            { isDeactivated: true },
            { deletedAt: { [Op.ne]: null } },
          ],
        },
        required: true,
        paranoid: false,
      },
    ],
    attributes: ["relatedId"],
  });
  return new Set(
    rows
      .map((row) => Number(row.relatedId))
      .filter((id) => Number.isInteger(id)),
  );
}

export async function getHiddenProviderIds(ids = null) {
  const hasFilter = Array.isArray(ids);
  const providerIds = hasFilter
    ? [...new Set(ids.map(Number).filter(Number.isInteger))]
    : null;
  if (hasFilter && providerIds.length === 0) return new Set();

  const providerWhere = hasFilter ? { id: { [Op.in]: providerIds } } : {};
  const [providers, deactivatedRoots] = await Promise.all([
    db.ServiceProvider.findAll({
      where: providerWhere,
      attributes: ["id", "isAnonymized", "deletedAt"],
      paranoid: false,
      raw: true,
    }),
    getDeactivatedRootProviderIds(providerIds),
  ]);

  const hidden = new Set(deactivatedRoots);
  for (const provider of providers) {
    if (provider.isAnonymized === true || provider.deletedAt) {
      hidden.add(Number(provider.id));
    }
  }
  return hidden;
}

export async function getDeactivatedProviderIds(ids = []) {
  const providerIds = [...new Set(ids.map(Number).filter(Number.isInteger))];
  if (providerIds.length === 0) return new Set();
  return getHiddenProviderIds(providerIds);
}

export const getAllServiceProvider = async () => {
  const providers = await db.ServiceProvider.findAll({
    where: { isAnonymized: false },
    attributes: [
      "id",
      "name",
      "about",
      "image",
      "isVerified",
      "totalReviews",
      "rating",
      "type",
      "city",
      "country",
    ],
  });
  const deactivated = await getDeactivatedRootProviderIds(
    providers.map((provider) => provider.id),
  );
  return providers
    .filter((provider) => !deactivated.has(Number(provider.id)))
    .map((provider) => {
      const plain = provider.toJSON ? provider.toJSON() : provider;
      // Rows written by older code hold stripped presigned S3 URLs that the
      // private bucket answers with 403; resolve them to the stable /media URL.
      plain.image = stableDisplayImageUrl(plain.image);
      return plain;
    });
};

export const getMyProviderProfile = async (id) => {
  const profile = await db.ServiceProvider.findByPk(id);
  if (!profile) {
    throw new AppError(
      404,
      "Service Provider not found",
      true,
      "Service Provider not found",
    );
  }
  const timezone = await resolveProviderTimezone(profile.id, {
    provider: profile,
  });
  const data = profile.toJSON();
  data.timezone = timezone;
  // Heal rows stored by older code (stripped presigned S3 URLs) at read time.
  data.image = stableDisplayImageUrl(data.image);
  data.badges = await badgeService.getPublicBadges(profile.id);
  return data;
};

export const getServiceProviderById = async (
  id,
  { includeContact = false } = {},
) => {
  const publicAttributes = [
    "id",
    "name",
    "about",
    "image",
    "isVerified",
    "totalReviews",
    "rating",
    "type",
    "city",
    "country",
    "timezone",
  ];
  const profile = await db.ServiceProvider.findByPk(id, {
    attributes: includeContact
      ? [...publicAttributes, "email", "phoneNumber"]
      : publicAttributes,
    include: [
      {
        model: db.Service,
        attributes: ["id", "title", "rating"],
        required: false,
        where: { status: "approved", isPaused: false },
        include: [
          { model: db.Asset, attributes: ["url"], as: "assets" },
        ],
      },
    ],
  });
  if (!profile)
    throw new AppError(
      404,
      "Service Provider not found",
      true,
      "Service Provider not found",
    );
  const deactivated = await getDeactivatedProviderIds([profile.id]);
  if (deactivated.has(Number(profile.id))) {
    throw new AppError(
      404,
      "Service Provider not found",
      true,
      "Service Provider not found",
    );
  }
  const data = profile.toJSON();
  data.image = stableDisplayImageUrl(data.image);
  data.badges = await badgeService.getPublicBadges(profile.id);
  return data;
};

export const assertCanChangeProviderType = async (id, nextType) => {
  const provider = await db.ServiceProvider.findByPk(id, {
    attributes: ["id", "type"],
  });
  if (!provider) {
    throw new AppError(
      404,
      "Service Provider not found",
      true,
      "Service Provider not found",
    );
  }
  if (provider.type === nextType) return;
  // Freelancer → company/school carries legal and tax implications (company
  // registration, VAT ID, legal name), so it never happens through the plain
  // profile update: the provider must submit a type change request with
  // supporting documents and wait for admin approval. Approval applies the
  // new type through the providerTypeRequests module.
  if (provider.type === PROVIDER_TYPES.freelancer) {
    throw new AppError(
      403,
      "TYPE_CHANGE_REQUIRES_REVIEW",
      true,
      "Changing a freelancer account to a company or school account requires a separate verification request with supporting documents and admin approval. Start it from the profile editor via the account type request.",
    );
  }
  if (nextType !== PROVIDER_TYPES.freelancer) return;
  const [activeReps, pendingInvites] = await Promise.all([
    db.UserRole.count({
      where: {
        relatedId: id,
        relatedType: "ServiceProvider",
        role: "service_provider_rep",
        isActive: true,
      },
    }),
    db.ProviderTeamInvite.count({
      where: {
        serviceProviderId: id,
        status: "pending",
        expiresAt: { [Op.gt]: new Date() },
      },
    }),
  ]);
  if (activeReps > 0 || pendingInvites > 0) {
    throw new AppError(
      409,
      "TEAM_EXISTS",
      true,
      "Remove all team members and pending invitations before switching to an individual account.",
    );
  }
};

export const updateServiceProvider = async (id, updateData) => {
  const [count, [profile]] = await db.ServiceProvider.update(updateData, {
    where: { id },
    returning: true,
  });
  if (count === 0) throw new AppError(404, "Service Provider not found", true);
  return profile;
};

/**
 * Save provider profile fields and, when a photo was selected, replace the
 * root account's avatar with it in the same transaction. The stored value is
 * the stable public /media URL: presigned S3 URLs expire after ~10 minutes
 * and stripping their signature query left a plain S3 URL that the private
 * bucket answers with 403, which is what broke provider photos everywhere
 * the column was rendered.
 */
export const updateServiceProviderWithImage = async (
  id,
  updateData,
  { authId, file } = {},
) => {
  const t = await sequelize.transaction();
  try {
    if (file) {
      const profileImageIds = await AssetRepository.findProfileImageId(
        authId,
        t,
      );
      if (profileImageIds?.length) {
        await AssetRepository.markAsUnconfirmed(profileImageIds, t);
      }

      const result = await AssetService.uploadAsset({
        files: [file],
        ownerId: authId,
        typeKey: "userImage",
        userId: authId,
        transaction: t,
      });
      const uploaded =
        (result.urls || []).find((asset) => asset.thumb === false) ||
        result.urls?.[0];
      if (!uploaded?.url) {
        throw new AppError(500, "Image upload failed", true, "image upload failed");
      }
      // uploaded.url is the bare asset key (images/users/profile/<uuid>.webp),
      // which always resolves to the stable /media URL. Never fall back to a
      // signature-stripped presigned URL: the private bucket answers 403 for
      // it forever. An unexpected shape is stored untouched and healed (or
      // passed through) by the read-time resolver.
      updateData.image = stableDisplayImageUrl(uploaded.url) || uploaded.url;
    }

    const [count, [profile]] = await db.ServiceProvider.update(updateData, {
      where: { id },
      returning: true,
      transaction: t,
    });
    if (count === 0) {
      throw new AppError(404, "Service Provider not found", true);
    }

    await t.commit();
    return profile;
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }
};

export const deleteServiceProvider = async (id) => {
  const profile = await db.ServiceProvider.findByPk(id);
  if (!profile)
    throw new AppError(
      404,
      "Service Provider not found",
      true,
      "Service Provider not found",
    );
  await profile.destroy();
  return { id, message: "Service Provider deleted" };
};
export const restoreServiceProvider = async (id) => {
  const profile = await db.ServiceProvider.findOne({
    where: { id },
    paranoid: false,
  });
  if (!profile)
    throw new AppError(
      404,
      "Service Provider not found",
      true,
      "Service Provider not found",
    );
  if (!profile.deletedAt)
    throw new AppError(
      400,
      "Service Provider is not deleted",
      true,
      "Service Provider is not deleted",
    );
  await profile.restore();
  return profile;
};

export const updateServiceProviderRating = async (id, newRating) => {
  if (typeof newRating !== "number" || newRating < 0 || newRating > 5) {
    throw new AppError(400, "Invalid rating value", true);
  }
  const profile = await db.ServiceProvider.findByPk(id);
  if (!profile)
    throw new AppError(404, "Business not found", true, "Business not found");
  const currentTotalReviews = profile.totalReviews || 0;
  const currentRating = profile.rating || 0;
  const updatedTotalReviews = currentTotalReviews + 1;
  const updatedRating =
    (currentRating * currentTotalReviews + newRating) / updatedTotalReviews;
  return await profile.update({
    rating: updatedRating,
    totalReviews: updatedTotalReviews,
  });
};
const serviceProviderService = {
  getAllServiceProvider,
  createServiceProvider,
  getServiceProviderById,
  getMyProviderProfile,
  assertCanChangeProviderType,
  updateServiceProvider,
  updateServiceProviderWithImage,
  deleteServiceProvider,
  restoreServiceProvider,
  updateServiceProviderRating,
  registerFreelancer,
  registerCompany,
};

export default serviceProviderService;
