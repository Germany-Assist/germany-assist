import { Router } from "express";
import bodyParser from "body-parser";
import paymentController from "./payment.controller.js";

const paymentsRouter = Router();

paymentsRouter.post(
  "/webhook",
  bodyParser.raw({ type: "application/json", limit: "1mb" }),
  paymentController.processPaymentWebhook
);

export default paymentsRouter;
