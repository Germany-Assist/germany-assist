import { NODE_ENV, REFRESH_COOKIE_AGE } from "../../configs/serverConfig.js";
const secureCookie =
  NODE_ENV === "production" || NODE_ENV === "staging"
    ? true
    : process.env.COOKIE_SECURE === "true";
const cookieOptions = {
  httpOnly: true,
  secure: secureCookie,
  sameSite: "lax",
  maxAge: REFRESH_COOKIE_AGE,
  path: "/",
};
const forgetMeCookieOptions = {
  httpOnly: true,
  secure: secureCookie,
  sameSite: "lax",
  path: "/",
};
const authDomain = { cookieOptions, forgetMeCookieOptions };
export default authDomain;
