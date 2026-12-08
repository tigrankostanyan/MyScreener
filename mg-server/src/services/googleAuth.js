"use strict";
const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");
const AppError = require("../utils/appError");
const sessionManager = require("../utils/sessionManager");
const { revokeAllUserSessions } = require("../lib/session");
const { notifyAdminForceLogout } = require("../lib/sse");
const { logSecurityEvent, EVENT } = require("../utils/securityLogger");
const authRepo = require("../repositories/auth");

let googleClient = null;
let googleCodeClient = null;

function getGoogleClient() {
  if (googleClient) return googleClient;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return null;
  googleClient = new OAuth2Client(clientId);
  return googleClient;
}

function getGoogleCodeClient() {
  if (googleCodeClient) return googleCodeClient;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  googleCodeClient = new OAuth2Client(clientId, clientSecret, "postmessage");
  return googleCodeClient;
}

async function verifyGooglePayload({ credential, code }, req) {
  if (!credential && !code) {
    throw new AppError("Google credential or authorization code is required", 400);
  }
  try {
    if (credential) {
      const client = getGoogleClient();
      if (!client) throw new AppError("Google OAuth is not configured", 500);
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      return ticket.getPayload();
    }
    const client = getGoogleCodeClient();
    if (!client) throw new AppError("Google OAuth is not configured", 500);
    const { tokens } = await client.getToken(code);
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    return ticket.getPayload();
  } catch (err) {
    if (err instanceof AppError) throw err;
    logSecurityEvent(
      EVENT.LOGIN_OAUTH_FAILURE,
      { ip: req.ip, userAgent: req.headers["user-agent"], details: { error: err.message }, req },
      "warn",
    );
    throw new AppError("Google authentication failed", 401);
  }
}

function normalizeGooglePicture(url) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  // Request 256px avatar instead of default 96px thumbnail.
  return trimmed.replace(/=s\d+-c$/, "=s256-c");
}

async function authenticateWithGoogle(body, req) {
  const payload = await verifyGooglePayload(body || {}, req);
  const googleId = payload?.sub;
  const email = payload?.email;
  const name = payload?.name || payload?.given_name || "User";
  const picture = normalizeGooglePicture(payload?.picture);

  if (!googleId || !email) {
    throw new AppError("Invalid Google account data", 401);
  }
  if (!payload.email_verified) {
    logSecurityEvent(
      EVENT.LOGIN_OAUTH_FAILURE,
      { ip: req.ip, details: { googleId, reason: "email_not_verified" }, req },
      "warn",
    );
    throw new AppError("Google account email is not verified", 401);
  }

  const allowedDomains = process.env.GOOGLE_ALLOWED_DOMAINS;
  if (allowedDomains) {
    const domain = email.split("@")[1];
    const allowed = allowedDomains.split(",").map((d) => d.trim());
    if (!allowed.includes(domain)) {
      throw new AppError("This Google account domain is not allowed", 403);
    }
  }

  let user =
    (await authRepo.findByGoogleId(googleId, true)) ||
    (await authRepo.findByEmail(email, true));
  let isNewUser = false;

  if (user) {
    if (user.googleId && user.googleId !== googleId) {
      logSecurityEvent(
        EVENT.SUSPICIOUS_ACTIVITY,
        {
          userId: user.id,
          ip: req.ip,
          details: { existingGoogleId: user.googleId, attemptedGoogleId: googleId },
          req,
        },
        "error",
      );
      throw new AppError("Authentication failed", 401);
    }
    let dirty = false;
    let linkedExistingEmail = false;
    if (!user.googleId) {
      user.googleId = googleId;
      // Rotate password so any pre-registered unverified password cannot be reused.
      user.password = crypto.randomBytes(32).toString("hex");
      dirty = true;
      linkedExistingEmail = true;
    }
    if (picture && user.avatar !== picture) {
      user.avatar = picture;
      dirty = true;
    }
    if (dirty) {
      await authRepo.saveUser(user, { validate: false });
      await user.reload();
    }
    if (linkedExistingEmail) {
      await revokeAllUserSessions(user.id, "new_login").catch(() => {});
      notifyAdminForceLogout(user.id);
      logSecurityEvent(EVENT.LOGIN_OAUTH_SUCCESS, {
        userId: user.id,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
        details: { linkedExistingEmail: true },
        req,
      });
    }
  } else {
    const deletedAccount = await authRepo.findDeletedByEmailOrGoogleId(email, googleId);
    if (deletedAccount) {
      logSecurityEvent(
        EVENT.LOGIN_OAUTH_FAILURE,
        { userId: deletedAccount.id, ip: req.ip, details: { reason: "user_deleted" }, req },
        "warn",
      );
      throw new AppError("Account is disabled", 403);
    }
    user = await authRepo.createUser({
      name,
      email,
      googleId,
      avatar: picture,
      password: crypto.randomBytes(32).toString("hex"),
      phone: null,
      role: "user",
    });
    isNewUser = true;
  }

  if (user.disabledAt) {
    logSecurityEvent(
      EVENT.LOGIN_OAUTH_FAILURE,
      { userId: user.id, ip: req.ip, details: { reason: "user_disabled" }, req },
      "warn",
    );
    throw new AppError("Account is disabled", 403);
  }

  // Enforce MFA challenge for MFA-enabled admins even on Google OAuth sign-in.
  if (user.role === "admin" && user.mfaEnabledAt) {
    const mfaToken = sessionManager.createMfaChallengeToken(user);
    logSecurityEvent(EVENT.MFA_CHALLENGE_ISSUED, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
      details: { reason: "google_oauth_accepted" },
      req,
    });
    return { mfaRequired: true, mfaToken };
  }

  return { mfaRequired: false, user, isNewUser };
}

module.exports = { authenticateWithGoogle };
