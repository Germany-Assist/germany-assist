import { Router } from "express";
import mediaController from "./media.controller.js";

const mediaRouter = Router();

mediaRouter.get("/attachment/:token", mediaController.getAttachment);
mediaRouter.get("/:assetId", mediaController.getMedia);

export default mediaRouter;
