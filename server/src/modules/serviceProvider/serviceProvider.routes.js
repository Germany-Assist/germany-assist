import express from "express";
import serviceProviderController from "./serviceProvider.controller.js";
import jwt from "../../middlewares/jwt.middleware.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import {
  updateServiceProviderValidator,
  createFreelancerValidator,
  createCompanyValidator,
} from "./serviceProvider.validators.js";
import { idIntParamValidator } from "../../validators/general.validators.js";
import multerUpload from "../../configs/multer.config.js";
import { signupRateLimit } from "../../middlewares/authRateLimit.js";
import { uploadRateLimit } from "../../middlewares/uploadRateLimit.js";
const serviceProviderRouter = express.Router();

serviceProviderRouter.get("/", serviceProviderController.getAllServiceProvider);

// Admin-created service provider (company profile + optional root account)
serviceProviderRouter.post(
  "/",
  jwt.authenticateJwt,
  serviceProviderController.createServiceProvider,
);

serviceProviderRouter.post(
  "/freelancer/signup",
  signupRateLimit,
  uploadRateLimit,
  multerUpload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "idDocument", maxCount: 1 },
    { name: "proofOfResidence", maxCount: 1 },
    { name: "businessRegistration", maxCount: 1 },
    { name: "categoryFiles", maxCount: 24 },
  ]),
  createFreelancerValidator,
  validateExpress,
  // categoryEntries is sent as text field alongside categoryFiles
  serviceProviderController.signupFreelancer,
);

serviceProviderRouter.post(
  "/company/signup",
  signupRateLimit,
  uploadRateLimit,
  multerUpload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "idDocument", maxCount: 1 },
    { name: "proofOfResidence", maxCount: 1 },
    { name: "businessRegistration", maxCount: 1 },
    { name: "categoryFiles", maxCount: 24 },
  ]),
  createCompanyValidator,
  validateExpress,
  // categoryEntries is sent as text field alongside categoryFiles
  serviceProviderController.signupCompany,
);

serviceProviderRouter.get(
  "/me/profile",
  jwt.authenticateJwt,
  serviceProviderController.getMyProviderProfile,
);
serviceProviderRouter.get(
  "/me/badges",
  jwt.authenticateJwt,
  serviceProviderController.getMyBadges,
);
serviceProviderRouter.get(
  "/:id/badges",
  serviceProviderController.getProviderBadgesPublic,
);
serviceProviderRouter.get(
  "/:id",
  jwt.optionalAuthenticateJwt,
  idIntParamValidator,
  validateExpress,
  serviceProviderController.getServiceProviderById,
);
serviceProviderRouter.delete(
  "/:id",
  idIntParamValidator,
  validateExpress,
  jwt.authenticateJwt,
  serviceProviderController.deleteServiceProvider,
);
serviceProviderRouter.put(
  "/",
  jwt.authenticateJwt,
  uploadRateLimit,
  multerUpload.single("profileImage"),
  updateServiceProviderValidator,
  validateExpress,
  serviceProviderController.updateServiceProvider,
);

serviceProviderRouter.get(
  "/restore/:id",
  idIntParamValidator,
  validateExpress,
  jwt.authenticateJwt,
  serviceProviderController.restoreServiceProvider,
);

export default serviceProviderRouter;
