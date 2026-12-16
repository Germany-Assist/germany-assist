import { Router } from "express";
import {
  createAdminValidators,
  createUserValidators,
} from "./user.validators.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import userControllers from "./user.controller.js";
import jwt from "../../middlewares/jwt.middleware.js";
import {
  multerUserProfileImageUpload,
  multerUserSignupUpload,
} from "../../configs/multer.config.js";
import { signupRateLimit } from "../../middlewares/authRateLimit.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
import authUtil from "../../utils/authorize.util.js";
const userRouter = Router();

//creation
userRouter.post(
  "/",
  signupRateLimit,
  uploadRateLimit,
  multerUserSignupUpload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "idDocument", maxCount: 1 },
  ]),
  createUserValidators,
  validateExpress,
  // categoryEntries is sent as text field alongside categoryFiles
  userControllers.createClientController,
);

userRouter.post(
  "/admin",
  jwt.authenticateJwt,
  createAdminValidators,
  validateExpress,
  userControllers.createAdminController,
);
// Direct representative creation and unfiltered rep listing were retired in
// favour of scoped team invitations (/api/team) with email verification.
userRouter.get(
  "/onboarding",
  jwt.authenticateJwt,
  userControllers.getOnboarding,
);
userRouter.put(
  "/onboarding",
  jwt.authenticateJwt,
  userControllers.saveOnboarding,
);
userRouter.get("/admin/all", jwt.authenticateJwt, userControllers.getAllUsers);
// update user profile image
userRouter.post(
  "/profile/image",
  jwt.authenticateJwt,
  uploadRateLimit,
  multerUserProfileImageUpload.single("image"),
  userControllers.updateImage,
);

export default userRouter;
