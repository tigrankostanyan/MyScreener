"use strict";
const AppError = require("../utils/appError");
const {
  buildFingerprint,
  buildLegacyFingerprint,
  timingSafeCompare,
} = require("../lib/crypto");
const {
  getSessionFromCookies,
  invalidateSession,
  updateSessionActivity,
  slideSession,
  rotateIfDue,
  clearSessionCookies,
  normalizeUserAgent,
  IDLE_TIMEOUT_MS,
} = require("../lib/session");
const { logSecurityEvent, EVENT } = require("../utils/securityLogger");
const { safeUserDTO } = require("../utils/userDto");
const { requireRole, requireStepUp, requireStudentAccess } = require("./authorize");

function getModels() {
  return require("../models").models;
}

async function verifySessionIntegrity(req, res, session, sessionSig) {
  if (!session.is_valid) {
    clearSessionCookies(res, req);
    if (session.invalidation_reason === "new_login") {
      return new AppError(
        "Your account was signed in from another device. You have been logged out.",
        401,
        "kicked_out",
      );
    }
    return new AppError(
      "Your session has been invalidated. Please log in again.",
      401,
      "session_invalidated",
    );
  }

  if (new Date() > new Date(session.expires_at)) {
    await invalidateSession(session._tokenHash, "expired").catch(() => {});
    clearSessionCookies(res, req);
    return new AppError("Your session has expired. Please log in again.", 401, "session_expired");
  }

  if (session.last_used_at && Date.now() - new Date(session.last_used_at).getTime() > IDLE_TIMEOUT_MS) {
    await invalidateSession(session._tokenHash, "expired").catch(() => {});
    clearSessionCookies(res, req);
    return new AppError(
      "Your session has expired due to inactivity.",
      401,
      "session_expired",
    );
  }

  const presentedUA = normalizeUserAgent(req.headers["user-agent"]);
  const storedUA = normalizeUserAgent(session.user_agent);
  if (presentedUA !== storedUA) {
    await invalidateSession(session._tokenHash, "suspicious").catch(() => {});
    logSecurityEvent(
      EVENT.FINGERPRINT_MISMATCH,
      { ip: req.ip, userId: session.user_id, userAgent: req.headers["user-agent"], details: { reason: "user_agent_mismatch" }, req },
      "warn",
    );
    clearSessionCookies(res, req);
    return new AppError(
      "Session context mismatch. Please log in again.",
      401,
      "fingerprint_mismatch",
    );
  }

  if (!timingSafeCompare(session.session_sig, sessionSig)) {
    await invalidateSession(session._tokenHash, "suspicious").catch(() => {});
    logSecurityEvent(EVENT.SIG_MISMATCH, { ip: req.ip, userId: session.user_id, userAgent: req.headers["user-agent"], req }, "warn");
    clearSessionCookies(res, req);
    return new AppError(
      "Session signature mismatch. Possible token hijacking attempt.",
      401,
      "sig_mismatch",
    );
  }

  const currentFingerprint = buildFingerprint(req.ip, req.headers["user-agent"], sessionSig);
  const legacyFingerprint = buildLegacyFingerprint(req.ip, req.headers["user-agent"], sessionSig);
  if (
    !timingSafeCompare(currentFingerprint, session.fingerprint_hash) &&
    !timingSafeCompare(legacyFingerprint, session.fingerprint_hash)
  ) {
    await invalidateSession(session._tokenHash, "suspicious").catch(() => {});
    logSecurityEvent(
      EVENT.FINGERPRINT_MISMATCH,
      { ip: req.ip, userId: session.user_id, userAgent: req.headers["user-agent"], req },
      "warn",
    );
    clearSessionCookies(res, req);
    return new AppError(
      "Session context mismatch. Please log in again.",
      401,
      "fingerprint_mismatch",
    );
  }

  return null;
}

async function authenticate(req, res, next) {
  const sessionToken = req.cookies?.session_token;
  const sessionSig = req.cookies?.session_sig;
  if (!sessionToken || !sessionSig) {
    return next(new AppError("Authentication required.", 401, "unauthorized"));
  }

  let session;
  try {
    session = await getSessionFromCookies(req);
  } catch (err) {
    return next(err);
  }

  if (!session) {
    logSecurityEvent(EVENT.INVALID_SESSION_TOKEN, { ip: req.ip, userAgent: req.headers["user-agent"], req }, "warn");
    clearSessionCookies(res, req);
    return next(new AppError("Session not found. Please log in again.", 401, "session_not_found"));
  }

  const failure = await verifySessionIntegrity(req, res, session, sessionSig);
  if (failure) return next(failure);

  const { User, StudentGroup, File } = getModels();
  let user;
  try {
    user = await User.findByPk(session.user_id, {
      include: [
        { model: StudentGroup, as: "studentGroup" },
        { model: File, as: "files" },
      ],
    });
  } catch (err) {
    return next(err);
  }

  if (!user) {
    clearSessionCookies(res, req);
    return next(new AppError("Associated user account no longer exists.", 401, "user_not_found"));
  }

  if (user.disabledAt || user.deleted) {
    clearSessionCookies(res, req);
    return next(
      new AppError(
        "Your account has been disabled. Please contact support.",
        403,
        "account_suspended",
      ),
    );
  }

  if (
    session.session_version !== null &&
    session.session_version !== undefined &&
    Number(session.session_version) !== Number(user.sessionVersion || 0)
  ) {
    await invalidateSession(session._tokenHash, "admin_action").catch(() => {});
    clearSessionCookies(res, req);
    return next(
      new AppError(
        "Your session has been invalidated. Please log in again.",
        401,
        "session_invalidated",
      ),
    );
  }

  const tokenHash = session._tokenHash;
  updateSessionActivity(tokenHash, session.last_used_at).catch(() => {});

  req.user = user;
  const rotated = await rotateIfDue(req, res, session);
  if (!rotated && !session._viaGrace) {
    slideSession(req, res, session, tokenHash, sessionSig).catch(() => {});
  }

  req.oauthSession = session;
  res.locals.user = safeUserDTO(user);
  next();
}

module.exports = { authenticate, requireRole, requireStepUp, requireStudentAccess };
