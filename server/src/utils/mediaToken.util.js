import jwt from "jsonwebtoken";
import { ACCESS_TOKEN_SECRET } from "../configs/serverConfig.js";
import { AppError } from "./error.class.js";

const MEDIA_TOKEN_TTL = "1h";

export function createMediaToken(assetId) {
  return jwt.sign({ assetId, kind: "media" }, ACCESS_TOKEN_SECRET, {
    expiresIn: MEDIA_TOKEN_TTL,
  });
}

export function verifyMediaToken(token) {
  try {
    const payload = jwt.verify(token, ACCESS_TOKEN_SECRET);
    if (payload?.kind !== "media" || !payload.assetId) {
      throw new Error("not a media token");
    }
    return payload;
  } catch {
    throw new AppError(
      403,
      "invalid or expired media link",
      true,
      "invalid or expired media link",
    );
  }
}

export default { createMediaToken, verifyMediaToken };
