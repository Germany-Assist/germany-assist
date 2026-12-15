import notificationServices from "./notification.services.js";
import authUtil from "../../utils/authorize.util.js";

const NOTIFICATION_ROLES = [
  "client",
  "service_provider_root",
  "service_provider_rep",
  "admin",
  "super_admin",
];

export const getAll = async (req, res, next) => {
  try {
    const user = await authUtil.checkRoleAndPermission(
      req.auth,
      NOTIFICATION_ROLES,
    );
    const userType = user.UserRole.role;
    const id =
      userType === "client" ? user.id : user.UserRole.relatedId ?? user.id;
    const data = await notificationServices.getAll(id, userType, req.query);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
};
export const updateRead = async (req, res, next) => {
  try {
    const user = await authUtil.checkRoleAndPermission(
      req.auth,
      NOTIFICATION_ROLES,
    );
    const userType = user.UserRole.role;
    const recipientId =
      userType === "client" ? user.id : user.UserRole.relatedId ?? user.id;

    const { notificationIds, markAs = "read" } = req.body;

    await notificationServices.updateRead({
      recipientId,
      userType,
      notificationIds,
      markAs,
    });

    res.status(200).json({
      message: `Notification marked as ${markAs} successfully`,
    });
  } catch (error) {
    next(error);
  }
};
export const markAllAsRead = async (req, res, next) => {
  try {
    const user = await authUtil.checkRoleAndPermission(
      req.auth,
      NOTIFICATION_ROLES,
    );
    const userType = user.UserRole.role;
    const id =
      userType === "client" ? user.id : user.UserRole.relatedId ?? user.id;
    await notificationServices.updateRead({
      recipientId: id,
      userType,
      all: true,
    });
    res
      .status(200)
      .json({ success: true, message: "All notifications marked as read" });
  } catch (error) {
    next(error);
  }
};
const notificationController = { getAll, updateRead, markAllAsRead };

export default notificationController;
