import express from "express";
import authController from "./auth.controller.js";
import {
  affiliateSignupValidators,
  loginValidators,
  passwordResetConfirmValidators,
  passwordResetValidators,
  passwordSetupCodeValidators,
  passwordSetupValidators,
  updatePasswordValidators,
} from "./auth.validators.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import {
  checkEmailRateLimit,
  changePasswordRateLimit,
  googleSigninRateLimit,
  googleRetrieveRateLimit,
  loginRateLimit,
  passwordResetConfirmRateLimit,
  passwordResetRateLimit,
  passwordSetupCodeRateLimit,
  passwordSetupSubmitRateLimit,
  refreshTokenRateLimit,
  resendVerificationRateLimit,
  signupRateLimit,
  twoFactorRateLimit,
  verifyAccountLinkRateLimit,
  verifyAccountRateLimit,
  verifyResetCodeRateLimit,
} from "../../middlewares/authRateLimit.js";
import { affiliateSignup } from "../affiliates/affiliates.controller.js";

const authRouter = express.Router();

authRouter.post(
  "/google/signin",
  googleSigninRateLimit,
  authController.googleAuthSignin,
);
authRouter.post(
  "/google/retrieveInfo",
  googleRetrieveRateLimit,
  authController.googleAuthRetrieveInfo,
);

// Check if email already exists
authRouter.post(
  "/check-email",
  checkEmailRateLimit,
  authController.checkEmailExists,
);

// Invite-only affiliate signup (ADR 0014 D7). Separate flow from the public
// client/provider/company signup; the invite code is validated server-side.
// Input validation runs before the service hashes the password (review fix:
// the route previously mounted with only the rate limit).
authRouter.post(
  "/affiliate-signup",
  signupRateLimit,
  affiliateSignupValidators,
  validateExpress,
  affiliateSignup,
);

authRouter.post(
  "/verifyAccount",
  verifyAccountRateLimit,
  authController.verifyAccountByDigits,
);
authRouter.get(
  "/verifyAccount",
  verifyAccountLinkRateLimit,
  authController.verifyAccountByLink,
);
authRouter.post(
  "/resendVerificationEmail",
  resendVerificationRateLimit,
  authController.resendVerificationEmail,
);

//user and pass
authRouter.post(
  "/login",
  loginRateLimit,
  loginValidators,
  validateExpress,
  authController.login,
);
//token
authRouter.get("/login", jwtUtils.authenticateJwt, authController.loginToken);
authRouter.post("/login/2fa", twoFactorRateLimit, authController.loginWith2fa);
authRouter.get(
  "/profile",
  jwtUtils.authenticateJwt,
  authController.getUserProfile,
);
//refresh access token
authRouter.post(
  "/refresh-token",
  refreshTokenRateLimit,
  authController.refreshUserToken,
);
authRouter.get("/logout", authController.logout);
authRouter.get(
  "/admin/verify/:id",
  jwtUtils.authenticateJwt,
  authController.verifyUserManual,
);

// Admin/super_admin TOTP two-factor enrollment (role enforced in controller).
authRouter.get(
  "/admin/2fa/status",
  jwtUtils.authenticateJwt,
  authController.adminGetTwoFactorStatus,
);
authRouter.post(
  "/admin/2fa/setup",
  jwtUtils.authenticateJwt,
  authController.adminSetupTwoFactor,
);
authRouter.post(
  "/admin/2fa/enable",
  jwtUtils.authenticateJwt,
  authController.adminEnableTwoFactor,
);
authRouter.post(
  "/admin/2fa/disable",
  jwtUtils.authenticateJwt,
  authController.adminDisableTwoFactor,
);

authRouter.put(
  "/changePassword",
  jwtUtils.authenticateJwt,
  changePasswordRateLimit,
  updatePasswordValidators,
  validateExpress,
  authController.updatePassword,
);

// First-time password setup for passwordless (Google-only) accounts. Both
// routes sit behind the standard JWT guard, so deactivated accounts stay
// blocked by the existing mutation guard.
authRouter.post(
  "/password-setup/code",
  jwtUtils.authenticateJwt,
  passwordSetupCodeRateLimit,
  passwordSetupCodeValidators,
  validateExpress,
  authController.requestPasswordSetupCode,
);

authRouter.put(
  "/password-setup",
  jwtUtils.authenticateJwt,
  passwordSetupSubmitRateLimit,
  passwordSetupValidators,
  validateExpress,
  authController.setupPassword,
);

authRouter.post(
  "/password-reset",
  passwordResetRateLimit,
  passwordResetValidators,
  validateExpress,
  authController.passwordReset,
);

authRouter.post(
  "/password-reset/confirm",
  passwordResetConfirmRateLimit,
  passwordResetConfirmValidators,
  validateExpress,
  authController.passwordResetConfirm,
);

authRouter.post(
  "/verify-reset-code",
  verifyResetCodeRateLimit,
  (req, res, next) => {
    req.body.token = req.body.code;
    next();
  },
  authController.verifyResetCode,
);

export default authRouter;
