import { AppError } from "../../utils/error.class.js";
import jwt from "../../middlewares/jwt.middleware.js";
import db from "../../database/index.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];

export default async function socketAuthMiddleware(socket, next) {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(
        new AppError(401, "No token provided", true, "No token provided"),
      );
    }

    const decoded = jwt.verifyAccessToken(token); // verify JWT
    if (PROVIDER_ROLES.includes(decoded.role)) {
      const role = await db.UserRole.findOne({
        where: { userId: decoded.id },
        attributes: ["id", "isActive"],
      });
      if (!role || role.isActive === false) {
        return next(
          new AppError(
            403,
            "Team membership is inactive",
            true,
            "Your access to this team has been removed",
          ),
        );
      }
    }
    socket.auth = decoded; // store user info
    return next();
  } catch (error) {
    return next(error);
  }
}
