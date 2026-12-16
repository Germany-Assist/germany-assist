import { Router } from "express";
import jwtMiddleware from "../../middlewares/jwt.middleware.js";
import orderController from "./order.controller.js";
import { validateExpress } from "../../middlewares/expressValidator.js";
import {
  idHashedOrderIdParamValidator,
  idHashedServiceIdParamValidator,
} from "../../validators/general.validators.js";

const ordersRouter = Router();

ordersRouter.get(
  "/pay",
  jwtMiddleware.authenticateJwt,
  orderController.payOrder,
);

//---------get order-----------//
ordersRouter.get(
  "/admin",
  jwtMiddleware.authenticateJwt,
  orderController.getOrdersAdmin,
);
ordersRouter.get(
  "/admin/:orderId",
  jwtMiddleware.authenticateJwt,
  orderController.getOrderAdmin,
);
ordersRouter.get(
  "/client/checkIfBought/:serviceId",
  jwtMiddleware.authenticateJwt,
  orderController.checkIfUserBoughtService,
);
ordersRouter.get(
  "/serviceProvider/getAll",
  jwtMiddleware.authenticateJwt,
  orderController.getOrdersSP,
);
ordersRouter.get(
  "/client/getAll",
  jwtMiddleware.authenticateJwt,
  orderController.getOrdersClient,
);
ordersRouter.get(
  "/client/wallet",
  jwtMiddleware.authenticateJwt,
  orderController.getWallet,
);
ordersRouter.get(
  "/client/ledger",
  jwtMiddleware.authenticateJwt,
  orderController.getLedger,
);
ordersRouter.get(
  "/client/owned-service/:serviceId",
  jwtMiddleware.authenticateJwt,
  idHashedServiceIdParamValidator,
  validateExpress,
  orderController.getClientOwnedServiceOrders,
);
ordersRouter.get(
  "/client/:orderId/invoice",
  jwtMiddleware.authenticateJwt,
  idHashedOrderIdParamValidator,
  validateExpress,
  orderController.downloadInvoice,
);
ordersRouter.get(
  "/client/:orderId",
  jwtMiddleware.authenticateJwt,
  orderController.getClientOrderDetail,
);
ordersRouter.post(
  "/client/:orderId/confirm",
  jwtMiddleware.authenticateJwt,
  idHashedOrderIdParamValidator,
  validateExpress,
  orderController.confirmClientOrder,
);
ordersRouter.post(
  "/client/:orderId/cancel",
  jwtMiddleware.authenticateJwt,
  idHashedOrderIdParamValidator,
  validateExpress,
  orderController.requestCancellation,
);
ordersRouter.post(
  "/provider/:orderId/accept",
  jwtMiddleware.authenticateJwt,
  idHashedOrderIdParamValidator,
  validateExpress,
  orderController.acceptOrder,
);
ordersRouter.post(
  "/provider/:orderId/decline",
  jwtMiddleware.authenticateJwt,
  idHashedOrderIdParamValidator,
  validateExpress,
  orderController.declineOrder,
);
ordersRouter.post(
  "/provider/:orderId/cancel",
  jwtMiddleware.authenticateJwt,
  idHashedOrderIdParamValidator,
  validateExpress,
  orderController.cancelOrderMutually,
);
ordersRouter.get(
  "/provider/:orderId",
  jwtMiddleware.authenticateJwt,
  idHashedOrderIdParamValidator,
  validateExpress,
  orderController.getProviderOrderDetail,
);
ordersRouter.post(
  "/serviceProvider/close/:orderId",
  jwtMiddleware.authenticateJwt,
  idHashedOrderIdParamValidator,
  validateExpress,
  orderController.serviceProviderCloseOrder,
);
export default ordersRouter;
