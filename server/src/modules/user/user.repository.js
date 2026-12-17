import { Op, Sequelize } from "sequelize";
import db from "../../database/index.js";
import { AppError } from "../../utils/error.class.js";
import { ANALYTICS_NOTIFICATION_TAGS } from "../../utils/notification.util.js";

export const createUser = async (userData, t) => {
  const user = await db.User.create(userData, {
    transaction: t,
    include: [{ model: db.UserRole }, { model: db.UserProfile }],
  });
  return user;
};

export const loginUser = async (email) => {
  return await db.User.findOne({
    where: { email },
    include: [
      { model: db.UserRole },
      { model: db.Asset, as: "profilePicture", required: false },
    ],
  });
};
export const loginUserId = async (id) => {
  return await db.User.findOne({
    where: { id },
  });
};
export const getUserById = async (id, t) => {
  const user = await db.User.findByPk(id, {
    attributes: { exclude: ["password"] },
    include: [
      { model: db.UserRole },
      { model: db.Asset, as: "profilePicture", required: false },
    ],
    nest: false,
    transaction: t,
  });
  if (!user)
    throw new AppError(401, "User not found", true, "invalid credentials");
  return user;
};

export const userExists = async (id) => {
  try {
    let x = await getUserById(id);
    return true;
  } catch (error) {
    return false;
  }
};

const getUserByEmail = async (email, t) => {
  return db.User.findOne({
    where: { email },
    include: [
      { model: db.UserRole },
      { model: db.Asset, as: "profilePicture", required: false },
      { model: db.UserProfile },
    ],
    transaction: t,
  });
};
export const updateUser = async (id, updates) => {
  const user = await db.User.findByPk(id);
  if (!user)
    throw new AppError(401, "User not found", true, "invalid credentials");
  return await user.update(updates);
};

export const deleteUser = async (id) => {
  const user = await db.User.findByPk(id);
  if (!user) throw new AppError(401, "User not found", true, "User not found");
  await user.destroy();
  return user;
};
export const alterUserVerification = async (id, status, t) => {
  const user = await db.User.findByPk(id);
  if (!user) throw new AppError(404, "User not found", true, "User not found");
  return await user.update({ isVerified: status }, { transaction: t });
};

const USER_LIST_INCLUDE = (whereRole = null) => [
  {
    model: db.UserRole,
    ...(whereRole ? { where: whereRole } : {}),
    include: [
      {
        model: db.ServiceProvider,
        as: "serviceProvider",
        attributes: ["id", "type"],
        required: false,
      },
    ],
  },
  { model: db.UserProfile, required: false },
];

export const getAllUsers = async () => {
  const users = await db.User.findAll({
    attributes: { exclude: ["password"] },
    include: USER_LIST_INCLUDE(),
    order: [["createdAt", "DESC"]],
  });
  return users;
};

export const adminListUsers = async ({
  limit = 10,
  offset = 0,
  search = "",
  isVerified,
  role,
} = {}) => {
  const where = {};
  const needle = String(search || "").trim();
  if (needle) {
    where[Op.or] = [
      { firstName: { [Op.iLike]: `%${needle}%` } },
      { lastName: { [Op.iLike]: `%${needle}%` } },
      { email: { [Op.iLike]: `%${needle}%` } },
    ];
  }
  if (isVerified === true || isVerified === false) {
    where.isVerified = isVerified;
  }
  const roleFilter = role ? { role } : null;
  const { rows, count } = await db.User.findAndCountAll({
    where,
    attributes: { exclude: ["password"] },
    include: USER_LIST_INCLUDE(roleFilter),
    distinct: true,
    order: [["createdAt", "DESC"]],
    limit,
    offset,
  });
  return { rows, count };
};
export const getBusinessReps = async (relatedId) => {
  const reps = await db.User.findAll({
    attributes: { exclude: ["password"] },
    include: {
      model: db.UserRole,
      required: true,
      where: {
        relatedId,
        relatedType: "ServiceProvider",
        role: "service_provider_rep",
        isActive: true,
      },
    },
  });
  return reps;
};
export const getUserProfile = async (id) => {
  const user = await db.User.findByPk(id, {
    attributes: { exclude: ["password"] },
    include: [
      { model: db.UserRole },
      { model: db.UserProfile, required: false },
      { model: db.Asset, as: "profilePicture", required: false },
      {
        model: db.Favorite,
        required: false,
        attributes: ["id"],
        include: [
          {
            model: db.Service,
            attributes: ["title", "description", "rating", "type", "id"],
          },
        ],
      },
    ],
  });

  const where = { isRead: false };
  const role = user.UserRole.role;
  if (
    role === "service_provider_root" ||
    role === "service_provider_rep"
  ) {
    where.serviceProviderId = user.UserRole.relatedId;
  } else if (role === "admin" || role === "super_admin") {
    where.isAdmin = true;
    if (role === "admin") {
      // Analytics alerts/digests are super-admin-only; keep the profile unread
      // count aligned with the notification listing for plain admins.
      where[Op.and] = [
        {
          [Op.or]: [
            { tag: { [Op.notIn]: ANALYTICS_NOTIFICATION_TAGS } },
            { tag: { [Op.is]: null } },
          ],
        },
      ];
    }
  } else {
    where.userId = user.id;
  }
  const notifications = await db.Notification.count({
    where,
  });
  return { user, notifications };
};

const userRepository = {
  getUserProfile,
  createUser,
  getUserByEmail,
  loginUser,
  getUserById,
  alterUserVerification,
  deleteUser,
  updateUser,
  userExists,
  getAllUsers,
  adminListUsers,
  loginUserId,
  getBusinessReps,
};
export default userRepository;
