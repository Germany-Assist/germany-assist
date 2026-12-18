import { FRONTEND_URL } from "../../configs/serverConfig.js";
import { errorLogger } from "../../utils/loggers.js";
import authServices from "./auth.service.js";
import passwordSetupService from "./passwordSetup.service.js";
import { AppError } from "../../utils/error.class.js";
import authUtil from "../../utils/authorize.util.js";
import authDomain from "./auth.domain.js";
import adminTwoFactorService, {
  ADMIN_ROLES,
} from "./adminTwoFactor.service.js";

function handleAuthError(res, next, error) {
  if (error?.retryAfterSeconds) {
    res.setHeader("Retry-After", String(error.retryAfterSeconds));
  }
  next(error);
}

async function checkEmailExists(req, res, next) {
  try {
    // The client keeps calling this for compatibility, but a public endpoint
    // must not confirm whether an arbitrary email has an account. Duplicate
    // addresses are still rejected with a generic conflict at signup.
    res.status(200).json({ exists: false });
  } catch (error) {
    next(error);
  }
}

async function googleAuthRetrieveInfo(req, res, next) {
  try {
    const user = await authServices.googleAuthRetrieveInfo(req.body);
    res.status(200).json(user);
  } catch (error) {
    handleAuthError(res, next, error);
  }
}
async function googleAuthSignin(req, res, next) {
  try {
    const payload = req.body?.payload;
    if (
      !payload ||
      typeof payload !== "object" ||
      Array.isArray(payload) ||
      typeof payload.credential !== "string" ||
      !payload.credential.trim()
    ) {
      throw new AppError(
        422,
        "Google credential is required",
        true,
        "Google credential is required",
      );
    }
    const result = await authServices.googleAuthSignin(payload);
    if (result.requires2fa || result.needsSignup) {
      // No access token or refresh cookie until 2FA completes or the person
      // chooses a role and finishes signup.
      res.status(200).json(result);
      return;
    }
    const rememberMe = Boolean(payload.rememberMe);
    const { refreshToken, accessToken, user, status } = result;
    res
      .cookie(
        "refreshToken",
        refreshToken,
        rememberMe
          ? authDomain.cookieOptions
          : authDomain.forgetMeCookieOptions,
      )
      .status(status || 200)
      .json({ accessToken, user });
  } catch (error) {
    handleAuthError(res, next, error);
  }
}

// TODO needs to be deleted or updated

// export async function verifyAccount(req, res, next) {
//   try {
//     const token = req.query.token;
//     const success = await authServices.verifyAccountConfirm(token);
//     if (!success) return res.redirect(`${FRONTEND_URL}/verified?status=error`);
//     res.redirect(`${FRONTEND_URL}/verified?status=success`);
//   } catch (error) {
//     next(error);
//   }
// }
export async function verifyAccountByDigits(req, res, next) {
  try {
    const token = req.body.token;
    const email = req.body.email;
    const success = await authServices.verifyAccountConfirm(token, email);
    if (!success)
      return res
        .status(400)
        .json({ success: false, message: "Account already verified" });
    res.status(200).json({ success: true, message: "Account verified" });
  } catch (error) {
    next(error);
  }
}

// The "Verify Email" button in the verification email opens this endpoint in a
// browser (GET, token only). Verify, then send the user to the sign-in page so
// they can log in — an API route must never render a raw 404 in a tab.
export async function verifyAccountByLink(req, res) {
  const signInUrl = (status) => `${FRONTEND_URL}/signin?verified=${status}`;

  try {
    const token = req.query.token;
    if (!token) return res.redirect(signInUrl("error"));

    const user = await authServices.verifyAccountConfirm(token);
    const role = user?.UserRole?.role || "";
    const nextPath =
      role.startsWith("service_provider") || role.endsWith("_root")
        ? "/dashboard"
        : "/onboarding";
    const email = user?.email ? `&email=${encodeURIComponent(user.email)}` : "";
    return res.redirect(
      `${signInUrl("1")}${email}&next=${encodeURIComponent(nextPath)}`,
    );
  } catch (error) {
    errorLogger(error);
    return res.redirect(signInUrl("error"));
  }
}

export async function resendVerificationEmail(req, res, next) {
  try {
    const email = req.body.email;
    await authServices.resendVerificationEmail(email);
    res.status(200).json({ success: true, message: "Email sent" });
  } catch (error) {
    handleAuthError(res, next, error);
  }
}
export async function login(req, res, next) {
  try {
    const result = await authServices.loginUser(req.body);
    if (result.requires2fa) {
      // Do not issue a refresh cookie before the second factor succeeds.
      res.status(200).json(result);
      return;
    }
    const rememberMe = req.body.rememberMe;
    const { refreshToken, accessToken, user } = result;

    if (rememberMe) {
      res
        .cookie("refreshToken", refreshToken, authDomain.cookieOptions)
        .status(200)
        .json({ accessToken: accessToken, user });
      return;
    } else {
      res
        .cookie("refreshToken", refreshToken, authDomain.forgetMeCookieOptions)
        .status(200)
        .json({ accessToken, user });
      return;
    }
  } catch (error) {
    handleAuthError(res, next, error);
  }
}
export async function loginWith2fa(req, res, next) {
  try {
    const result = await authServices.loginWith2fa(req.body);
    const rememberMe = req.body.rememberMe;
    const { refreshToken, accessToken, user } = result;
    if (rememberMe) {
      res
        .cookie("refreshToken", refreshToken, authDomain.cookieOptions)
        .status(200)
        .json({ accessToken, user });
      return;
    }
    res
      .cookie("refreshToken", refreshToken, authDomain.forgetMeCookieOptions)
      .status(200)
      .json({ accessToken, user });
  } catch (error) {
    handleAuthError(res, next, error);
  }
}
export async function loginToken(req, res, next) {
  try {
    const user = await authServices.loginToken(req.auth);
    res.send(user);
  } catch (error) {
    next(error);
  }
}
export async function adminGetTwoFactorStatus(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res.status(200).json(await adminTwoFactorService.getStatus(req.auth.id));
  } catch (error) {
    next(error);
  }
}

export async function adminSetupTwoFactor(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res
      .status(200)
      .json(await adminTwoFactorService.setupTwoFactor(req.auth.id));
  } catch (error) {
    next(error);
  }
}

export async function adminEnableTwoFactor(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res
      .status(200)
      .json(
        await adminTwoFactorService.enableTwoFactor(
          req.auth.id,
          req.body?.code,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function adminDisableTwoFactor(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(req.auth, ADMIN_ROLES);
    res
      .status(200)
      .json(
        await adminTwoFactorService.disableTwoFactor(
          req.auth.id,
          req.body?.code,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function verifyUserManual(req, res, next) {
  try {
    await authUtil.checkRoleAndPermission(
      req.auth,
      ["admin", "super_admin"],
      true,
      "user",
      "verify",
    );
    await authServices.verifyUserManual(req.params.id, true);
    res.sendStatus(200);
  } catch (error) {
    next(error);
  }
}

export async function refreshUserToken(req, res, next) {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
      throw new AppError(401, "missing cookie", true, "missing cookie");
    }
    const accessToken = await authServices.refreshUserToken(refreshToken);
    res.send({ success: true, accessToken });
  } catch (error) {
    handleAuthError(res, next, error);
  }
}
export async function getUserProfile(req, res, next) {
  try {
    const user = await authServices.getUserProfile(req.auth.id);
    res.send(user);
  } catch (error) {
    next(error);
  }
}
export async function updatePassword(req, res, next) {
  try {
    await authServices.updatePassword({
      userId: req.auth.id,
      oldPassword: req.body.password,
      newPassword: req.body.newPassword,
    });
    res.sendStatus(200);
  } catch (error) {
    handleAuthError(res, next, error);
  }
}
export async function requestPasswordSetupCode(req, res, next) {
  try {
    const result = await passwordSetupService.requestPasswordSetupCode({
      userId: req.auth.id,
      locale: req.body?.locale,
    });
    res.status(200).json(result);
  } catch (error) {
    handleAuthError(res, next, error);
  }
}
export async function setupPassword(req, res, next) {
  try {
    const result = await passwordSetupService.setupPassword({
      userId: req.auth.id,
      code: req.body?.code,
      newPassword: req.body?.newPassword,
      totpCode: req.body?.totpCode,
    });
    res.status(200).json(result);
  } catch (error) {
    handleAuthError(res, next, error);
  }
}
export async function logout(req, res, next) {
  try {
    await authServices.logout(req.cookies?.refreshToken);
  } catch {
    // Clearing the cookie is still a successful client logout.
  }
  res.clearCookie("refreshToken", authDomain.cookieOptions);
  res.sendStatus(200);
}
export async function passwordReset(req, res, next) {
  try {
    const result = await authServices.passwordReset(req.body.email);
    res.status(200).json(result);
  } catch (error) {
    handleAuthError(res, next, error);
  }
}
export async function passwordResetConfirm(req, res, next) {
  try {
    await authServices.passwordResetConfirm(req.body);
    res.sendStatus(200);
  } catch (error) {
    handleAuthError(res, next, error);
  }
}
export async function verifyResetCode(req, res, next) {
  try {
    const result = await authServices.verifyResetCode(req.body);
    res.status(200).json(result);
  } catch (error) {
    handleAuthError(res, next, error);
  }
}
const authController = {
  checkEmailExists,
  googleAuthRetrieveInfo,
  googleAuthSignin,
  getUserProfile,
  verifyAccountByDigits,
  verifyAccountByLink,
  resendVerificationEmail,
  login,
  loginWith2fa,
  loginToken,
  adminGetTwoFactorStatus,
  adminSetupTwoFactor,
  adminEnableTwoFactor,
  adminDisableTwoFactor,
  verifyUserManual,
  refreshUserToken,
  updatePassword,
  requestPasswordSetupCode,
  setupPassword,
  logout,
  passwordReset,
  passwordResetConfirm,
  verifyResetCode,
};

export default authController;
