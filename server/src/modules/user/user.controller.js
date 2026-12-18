import authDomain from "../auth/auth.domain.js";
import userDomain from "./user.domain.js";
import userServices from "./user.services.js";
import authUtil from "../../utils/authorize.util.js";
export async function createClientController(req, res, next) {
  try {
    const result = await userServices.registerClient(req.body, req.files, {
      // First-touch referral attribution (ADR 0014 D2): the ga_ref cookie is
      // read once at signup; existing users are never re-attributed.
      referralCookie: req.cookies?.ga_ref ?? null,
    });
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

export async function createRepController(req, res, next) {
  try {
    const result = await userServices.registerRep(req.body, req.auth);
    res.status(201).json({ user: result.user });
  } catch (error) {
    next(error);
  }
}

export async function createAdminController(req, res, next) {
  try {
    const result = await userServices.registerAdmin(req.body, req.auth);
    res.status(201).json({ user: result.user });
  } catch (error) {
    next(error);
  }
}

export async function getAllUsers(req, res, next) {
  try {
    const users = await userServices.getAllUsers(req.auth, req.query);
    res.send(users);
  } catch (error) {
    next(error);
  }
}

export async function getReps(req, res, next) {
  try {
    const users = await userServices.getReps(req.auth);
    res.send(users);
  } catch (error) {
    next(error);
  }
}
export async function updateImage(req, res, next) {
  try {
    const result = await userServices.updateImage(req.auth, req.file);
    res.send({
      success: true,
      message: "image updated successfully",
      publicUrls: result?.urls || [],
    });
  } catch (error) {
    next(error);
  }
}
export async function getOnboarding(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    res.send(await userServices.getOnboarding(req.auth.id));
  } catch (error) {
    next(error);
  }
}

export async function saveOnboarding(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ["client"]);
    res.send(await userServices.saveOnboarding(req.auth.id, req.body));
  } catch (error) {
    next(error);
  }
}

const userController = {
  getReps,
  getAllUsers,
  updateImage,
  createAdminController,
  createRepController,
  createClientController,
  getOnboarding,
  saveOnboarding,
};
export default userController;
