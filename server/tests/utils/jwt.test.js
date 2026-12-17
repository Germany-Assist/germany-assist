// auth.jwt.test.js
import test from "node:test";
import assert from "node:assert";
import sinon from "sinon";
import jwt from "jsonwebtoken";
import jwtUtil from "../../src/middlewares/jwt.middleware.js";
import { ACCESS_TOKEN_SECRET } from "../../src/configs/serverConfig.js";
import { AppError } from "../../src/utils/error.class.js";

test.describe("jwt.middleware", () => {
  test.afterEach(() => sinon.restore());

  // -----------------------
  // verifyRefreshToken (refresh)
  // -----------------------
  test("verifyRefreshToken - valid token", () => {
    const fakePayload = { id: 1 };
    sinon.stub(jwt, "verify").returns(fakePayload);

    const result = jwtUtil.verifyRefreshToken("validToken");

    assert.deepEqual(result, fakePayload);
  });

  test("verifyRefreshToken - invalid token throws AppError", () => {
    sinon.stub(jwt, "verify").throws(new Error("bad token"));

    assert.throws(
      () => jwtUtil.verifyRefreshToken("invalidToken"),
      (err) => {
        assert(err instanceof AppError);
        assert.equal(err.message, "invalid token");
        assert.equal(err.httpCode, 401);
        return true;
      }
    );
  });

  // -----------------------
  // verifyAccessToken
  // -----------------------
  test("verifyAccessToken - valid token", () => {
    const fakePayload = { id: 2, role: "client" };
    sinon.stub(jwt, "verify").returns(fakePayload);

    const result = jwtUtil.verifyAccessToken("accessToken");

    assert.deepEqual(result, fakePayload);
  });

  test("verifyAccessToken rejects tokens without a valid account role", () => {
    const verifyStub = sinon.stub(jwt, "verify");

    verifyStub.returns({ id: 2 });
    assert.throws(
      () => jwtUtil.verifyAccessToken("accessToken"),
      (err) => err instanceof AppError && err.httpCode === 401,
    );

    verifyStub.returns({ id: 2, role: "not_a_real_role" });
    assert.throws(
      () => jwtUtil.verifyAccessToken("accessToken"),
      (err) => err instanceof AppError && err.httpCode === 401,
    );
  });

  test("verifyRefreshToken rejects typed non-session tokens", () => {
    const verifyStub = sinon.stub(jwt, "verify");

    for (const type of ["2fa", "google_signup"]) {
      verifyStub.returns({ id: 2, type });
      assert.throws(
        () => jwtUtil.verifyRefreshToken("token"),
        (err) => err instanceof AppError && err.httpCode === 401,
      );
    }
  });

  test("authentication rejects an access token with an invalid account role", () => {
    const rejectChallenge = jwtUtil.authenticateJwt[1];
    let captured = null;

    rejectChallenge(
      { auth: { id: 2, role: "not_a_real_role" } },
      {},
      (error) => {
        captured = error;
      },
    );

    assert.ok(captured instanceof AppError);
    assert.equal(captured.httpCode, 403);
  });

  test("verifyAccessToken - invalid token throws AppError", () => {
    sinon.stub(jwt, "verify").throws(new Error("jwt expired"));

    assert.throws(
      () => jwtUtil.verifyAccessToken("badAccess"),
      (err) => {
        assert(err instanceof AppError);
        assert.equal(err.message, "jwt expired");
        assert.equal(err.httpCode, 401);
        return true;
      }
    );
  });

  // -----------------------
  // generateAccessToken / generateRefreshToken
  // -----------------------
  const fakeUser = {
    id: 123,
    UserRole: {
      role: "admin",
      relatedType: "company",
      relatedId: 55,
    },
  };

  test("generateAccessToken returns signed token", () => {
    sinon.stub(jwt, "sign").returns("signedAccessToken");

    const token = jwtUtil.generateAccessToken(fakeUser);

    assert.equal(token, "signedAccessToken");
    assert(jwt.sign.calledOnce);
    const [payload] = jwt.sign.firstCall.args;
    assert.deepEqual(payload, {
      id: 123,
      role: "admin",
      relatedType: "company",
      relatedId: 55,
    });
  });

  test("generateRefreshToken returns signed token", () => {
    sinon.stub(jwt, "sign").returns("signedRefreshToken");

    const token = jwtUtil.generateRefreshToken(fakeUser);

    assert.equal(token, "signedRefreshToken");
    assert(jwt.sign.calledOnce);
  });

  test("generateTokens returns both tokens", () => {
    const signStub = sinon.stub(jwt, "sign");
    signStub.onCall(0).returns("accessX");
    signStub.onCall(1).returns("refreshX");

    const result = jwtUtil.generateTokens(fakeUser);

    assert.deepEqual(result, {
      accessToken: "accessX",
      refreshToken: "refreshX",
    });
  });

  test("rejects token generation when the user has not chosen a role", () => {
    assert.throws(
      () => jwtUtil.generateAccessToken({ id: 123 }),
      (err) => err instanceof AppError && err.httpCode === 403,
    );
    assert.throws(
      () => jwtUtil.generateRefreshToken({ id: 123, UserRole: {} }),
      (err) => err instanceof AppError && err.httpCode === 403,
    );
  });

  test("Google signup tickets are typed and cannot be normal access tokens", () => {
    const signStub = sinon.stub(jwt, "sign").returns("signup-ticket");
    const ticket = jwtUtil.generateGoogleSignupTicket({
      sub: "google-sub",
      email: "person@example.com",
      firstName: "Greta",
      lastName: "Google",
      picture: null,
    });
    assert.equal(ticket, "signup-ticket");
    assert.equal(signStub.firstCall.args[0].type, "google_signup");
    assert.equal(signStub.firstCall.args[0].sub, "google-sub");

    sinon.restore();
    sinon.stub(jwt, "verify").returns({ type: "google_signup" });
    assert.throws(
      () => jwtUtil.verifyAccessToken("signup-ticket"),
      (err) =>
        err instanceof AppError &&
        err.httpCode === 401 &&
        /google signup ticket/i.test(err.message),
    );
  });

  test("generateGoogleSignupTicket issues a 15-minute ticket with profile claims", () => {
    const ticket = jwtUtil.generateGoogleSignupTicket({
      sub: "google-sub-contract",
      email: "person@example.com",
      firstName: "Greta",
      lastName: "Google",
      picture: "https://example.com/greta.png",
    });

    const decoded = jwt.decode(ticket);
    assert.equal(decoded.type, "google_signup");
    assert.equal(decoded.sub, "google-sub-contract");
    assert.equal(decoded.email, "person@example.com");
    assert.equal(decoded.firstName, "Greta");
    assert.equal(decoded.lastName, "Google");
    assert.equal(decoded.picture, "https://example.com/greta.png");
    assert.equal(decoded.exp - decoded.iat, 900);

    const verified = jwtUtil.verifyGoogleSignupTicket(ticket);
    assert.equal(verified.type, "google_signup");
    assert.equal(verified.sub, "google-sub-contract");
    assert.equal(verified.email, "person@example.com");
    assert.equal(verified.firstName, "Greta");
    assert.equal(verified.lastName, "Google");
    assert.equal(verified.picture, "https://example.com/greta.png");

    const minimal = jwt.decode(
      jwtUtil.generateGoogleSignupTicket({
        sub: "google-sub-minimal",
        email: "minimal@example.com",
      }),
    );
    assert.equal(minimal.firstName, null);
    assert.equal(minimal.lastName, null);
    assert.equal(minimal.picture, null);
  });

  test("generateGoogleSignupTicket rejects missing sub or email", () => {
    for (const profile of [
      null,
      undefined,
      {},
      { sub: "google-sub-only" },
      { email: "person@example.com" },
      { sub: "   ", email: "person@example.com" },
      { sub: "google-sub", email: "   " },
    ]) {
      assert.throws(
        () => jwtUtil.generateGoogleSignupTicket(profile),
        (err) => err instanceof AppError && err.httpCode === 401,
      );
    }
  });

  test("verifyGoogleSignupTicket rejects access tokens, tampered tickets and expired tickets", () => {
    const isTicketError = (err) =>
      err instanceof AppError &&
      err.httpCode === 401 &&
      /invalid google signup ticket|Google sign-up expired/i.test(
        err.publicMessage || "",
      );

    const accessToken = jwtUtil.generateAccessToken(fakeUser);
    assert.throws(() => jwtUtil.verifyGoogleSignupTicket(accessToken), isTicketError);

    const ticket = jwtUtil.generateGoogleSignupTicket({
      sub: "google-sub-tamper",
      email: "person@example.com",
      firstName: "Greta",
      lastName: "Google",
      picture: null,
    });
    const [header, payload, signature] = ticket.split(".");
    const decodedPayload = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    decodedPayload.email = "attacker@example.com";
    const tampered = [
      header,
      Buffer.from(JSON.stringify(decodedPayload)).toString("base64url"),
      signature,
    ].join(".");
    assert.throws(() => jwtUtil.verifyGoogleSignupTicket(tampered), isTicketError);

    const expired = jwt.sign(
      {
        type: "google_signup",
        sub: "google-sub-expired",
        email: "person@example.com",
      },
      ACCESS_TOKEN_SECRET,
      { expiresIn: -10 },
    );
    assert.throws(() => jwtUtil.verifyGoogleSignupTicket(expired), isTicketError);
  });

  test("Google signup tickets are rejected as access and refresh session tokens", () => {
    const ticket = jwtUtil.generateGoogleSignupTicket({
      sub: "google-sub-session",
      email: "person@example.com",
      firstName: "Greta",
      lastName: "Google",
      picture: null,
    });

    assert.throws(
      () => jwtUtil.verifyAccessToken(ticket),
      (err) =>
        err instanceof AppError &&
        err.httpCode === 401 &&
        /google signup ticket/i.test(err.message),
    );
    assert.throws(
      () => jwtUtil.verifyRefreshToken(ticket),
      (err) => err instanceof AppError && err.httpCode === 401,
    );
  });
});
