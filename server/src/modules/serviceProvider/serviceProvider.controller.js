import serviceProviderServices from "./serviceProvider.services.js";
import { AppError } from "../../utils/error.class.js";
import authUtils from "../../utils/authorize.util.js";
import hashIdUtil from "../../utils/hashId.util.js";
import authDomain from "../auth/auth.domain.js";
import badgeService from "../../services/badge.service.js";
import { syncProviderTimezone } from "../../utils/providerTimezone.util.js";
import { stableDisplayImageUrl } from "../../configs/s3Configs.js";

export async function signupFreelancer(req, res, next) {
  try {
    const result = await serviceProviderServices.registerFreelancer(
      req.body,
      req.files,
    );
    // ADR 0016: password signups return no session until the email is
    // verified; only Google signups (verified at creation) set the cookie.
    if (result.refreshToken) {
      res.cookie("refreshToken", result.refreshToken, authDomain.cookieOptions);
    }
    res.status(201).json({
      ...(result.accessToken ? { accessToken: result.accessToken } : {}),
      user: result.user,
    });
  } catch (error) {
    next(error);
  }
}

export async function signupCompany(req, res, next) {
  try {
    const result = await serviceProviderServices.registerCompany(
      req.body,
      req.files,
    );
    if (result.refreshToken) {
      res.cookie("refreshToken", result.refreshToken, authDomain.cookieOptions);
    }
    res.status(201).json({
      ...(result.accessToken ? { accessToken: result.accessToken } : {}),
      user: result.user,
    });
  } catch (error) {
    next(error);
  }
}

export async function createServiceProvider(req, res, next) {
  try {
    await authUtils.checkRoleAndPermission(req.auth, ["admin", "super_admin"]);
    const sp = await serviceProviderServices.createServiceProvider(req.body);
    res.status(201).json({ serviceProvider: sp });
  } catch (error) {
    next(error);
  }
}
export async function getAllServiceProvider(req, res, next) {
  try {
    const profiles = await serviceProviderServices.getAllServiceProvider();
    res.status(200).json(profiles);
  } catch (error) {
    next(error);
  }
}
export async function getServiceProviderById(req, res, next) {
  try {
    const isAdminViewer = ["admin", "super_admin"].includes(req.auth?.role);
    const profile = await serviceProviderServices.getServiceProviderById(
      req.params.id,
      { includeContact: isAdminViewer },
    );
    const sanitizedSPProfile = {
      ...profile,
      services: (profile.Services ?? []).map((i) => {
        return {
          title: i.title,
          rating: i.rating,
          // Asset rows store bare S3 keys, which are not renderable URLs.
          // Resolve the first displayable (public-prefix) image to the stable
          // /media URL instead of leaking the raw key to the browser.
          image:
            (i.assets ?? [])
              .map((asset) => stableDisplayImageUrl(asset?.url))
              .find(Boolean) || null,
          id: hashIdUtil.hashIdEncode(i.id),
        };
      }),
    };
    delete sanitizedSPProfile.Services;
    res.status(200).json(sanitizedSPProfile);
  } catch (error) {
    next(error);
  }
}
export async function updateServiceProvider(req, res, next) {
  try {
    const hasPermission = await authUtils.checkRoleAndPermission(
      req.auth,
      ["service_provider_root", "super_admin"],
      true,
      "serviceProvider",
      "update",
    );
    // The provider is always the one named in the signed token; there is no
    // separate resource id to compare against. Rejecting a missing relatedId
    // keeps a malformed token from updating provider 0/null.
    if (!hasPermission || !req.auth.relatedId) {
      throw new AppError(403, "UnAuthorized", true, "UnAuthorized");
    }
    const allowedFields = [
      "name",
      "about",
      "description",
      "phoneNumber",
      "image",
      "email",
      "type",
      "legalName",
      "registrationNumber",
      "vatId",
      "legalAddress",
      "city",
      "country",
      "timezone",
    ];
    const requiredFields = new Set(["name", "email", "type"]);
    const updateFields = {};
    allowedFields.forEach((field) => {
      if (req.body[field] === undefined) return;
      let value = req.body[field];
      if (typeof value === "string") value = value.trim();
      // Optional profile fields can be cleared from the edit form; they are
      // stored as NULL instead of silently keeping the old value.
      if (!requiredFields.has(field) && field !== "image" && value === "") {
        value = null;
      }
      updateFields[field] = value;
    });
    // The timezone is shared with provider settings. An empty input must not
    // wipe a custom saved timezone, so it is ignored instead of stored as NULL.
    if (updateFields.timezone === null || updateFields.timezone === "") {
      delete updateFields.timezone;
    }
    if (updateFields.type !== undefined) {
      await serviceProviderServices.assertCanChangeProviderType(
        req.auth.relatedId,
        updateFields.type,
      );
    }
    const isProviderRoot = req.auth.role === "service_provider_root";
    const profile =
      req.file && isProviderRoot
        ? await serviceProviderServices.updateServiceProviderWithImage(
            req.auth.relatedId,
            updateFields,
            { authId: req.auth.id, file: req.file },
          )
        : await serviceProviderServices.updateServiceProvider(
            req.auth.relatedId,
            updateFields,
          );
    if (updateFields.timezone) {
      await syncProviderTimezone(req.auth.relatedId, updateFields.timezone);
    }
    const updatedProfile = profile.toJSON ? profile.toJSON() : profile;
    // Never send a raw column value that may be a stripped presigned S3 URL.
    updatedProfile.image = stableDisplayImageUrl(updatedProfile.image);
    res.status(200).json(updatedProfile);
  } catch (error) {
    next(error);
  }
}
export async function getMyProviderProfile(req, res, next) {
  try {
    await authUtils.checkRoleAndPermission(req.auth, [
      "service_provider_root",
      "service_provider_rep",
    ]);
    res
      .status(200)
      .json(
        await serviceProviderServices.getMyProviderProfile(req.auth.relatedId),
      );
  } catch (error) {
    next(error);
  }
}

export async function getMyBadges(req, res, next) {
  try {
    await authUtils.checkRoleAndPermission(req.auth, [
      "service_provider_root",
      "service_provider_rep",
    ]);
    const rows = await badgeService.getProviderBadges(req.auth.relatedId);
    res.status(200).json({
      data: rows.map((row) => ({
        id: row.id,
        key: row.badge?.key,
        name: row.badge?.name,
        kind: row.badge?.kind,
        description: row.badge?.description,
        icon: row.badge?.icon,
        status: row.status,
        awardedAt: row.awardedAt,
        expiresAt: row.expiresAt,
        metrics: row.metrics,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function getProviderBadgesPublic(req, res, next) {
  try {
    const id = /^\d+$/.test(req.params.id)
      ? Number(req.params.id)
      : hashIdUtil.hashIdDecode(req.params.id);
    if (!id) throw new AppError(404, "Provider not found", true);
    res.status(200).json({ data: await badgeService.getPublicBadges(id) });
  } catch (error) {
    next(error);
  }
}

export async function deleteServiceProvider(req, res, next) {
  try {
    const hasPermission = await authUtils.checkRoleAndPermission(
      req.auth,
      ["admin", "super_admin"],
      true,
      "serviceProvider",
      "delete",
    );
    await serviceProviderServices.deleteServiceProvider(req.params.id);
    res.status(200).json({ message: "success" });
  } catch (error) {
    next(error);
  }
}
export async function restoreServiceProvider(req, res, next) {
  try {
    const hasPermission = await authUtils.checkRoleAndPermission(
      req.auth,
      ["admin", "super_admin"],
      true,
      "serviceProvider",
      "delete",
    );
    const profile = await serviceProviderServices.restoreServiceProvider(
      req.params.id,
    );
    res.status(200).json(profile);
  } catch (error) {
    next(error);
  }
}

const serviceProviderController = {
  restoreServiceProvider,
  deleteServiceProvider,
  updateServiceProvider,
  getServiceProviderById,
  getAllServiceProvider,
  createServiceProvider,
  signupFreelancer,
  signupCompany,
  getMyBadges,
  getProviderBadgesPublic,
  getMyProviderProfile,
};
export default serviceProviderController;
