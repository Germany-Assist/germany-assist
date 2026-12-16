import { Op } from "sequelize";
import db from "../../database/index.js";

const createToken = async (tokenData, t) => {
  return await db.Token.create(tokenData, { transaction: t });
};
const retrieveToken = async (hashedToken, userEmail, t) => {
  const token = await db.Token.findOne({
    where: { token: hashedToken },
    include: {
      model: db.User,
      where: { email: userEmail },
      required: true,
    },
    transaction: t,
  });
  return token;
};

const retrieveTokenByHash = async (hashedToken, t) => {
  const token = await db.Token.findOne({
    where: { token: hashedToken },
    include: {
      model: db.User,
      required: true,
    },
    transaction: t,
  });
  return token;
};
const findActiveTokens = async (userId, type, t) => {
  return await db.Token.findAll({
    where: { userId, type, isValid: true },
    transaction: t,
  });
};
const invalidateTokens = async (userId, type, t) => {
  return await db.Token.update(
    { isValid: false },
    {
      where: { userId, type },
      transaction: t,
    },
  );
};

const getRecentTokensByEmail = async (userEmail, type, withinSeconds, t) => {
  // Find user first, then get recent tokens
  const user = await db.User.findOne({
    where: { email: userEmail },
    transaction: t,
  });
  if (!user) return [];

  const since = new Date(Date.now() - withinSeconds * 1000);

  return await db.Token.findAll({
    where: {
      userId: user.id,
      type,
      createdAt: { [Op.gte]: since },
    },
    order: [["createdAt", "DESC"]],
    limit: 1,
    transaction: t,
  });
};
const findRecentToken = (userId, type, seconds, t) => {
  return db.Token.findOne({
    where: {
      userId,
      type,
      createdAt: {
        [Op.gt]: new Date(Date.now() - seconds * 1000),
      },
    },
    transaction: t,
  });
};
const authRepository = {
  createToken,
  retrieveToken,
  retrieveTokenByHash,
  findActiveTokens,
  invalidateTokens,
  findRecentToken,
  getRecentTokensByEmail,
};
export default authRepository;
