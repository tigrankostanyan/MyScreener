"use strict";
const {
  sha256,
  generateSessionToken,
  generateSessionSig,
  buildFingerprint,
} = require("./crypto");
const { logSecurityEvent, EVENT } = require("../utils/securityLogger");
const { notifyKickedOut } = require("./sse");
const { authCookieOptions, IDLE_TIMEOUT_MS } = require("../constants/session");
const { rotateCsrfCookie } = require("../security/csrf");
const sessionRepo = require("../repositories/session");

const SESSION_TTL_SECONDS = 10 * 24 * 60 * 60;
const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;
const ROTATE_EVERY_MS = 15 * 60 * 1000;
const ROTATE_GRACE_MS = 30 * 1000;
const SLIDE_THRESHOLD_MS = 24 * 60 * 60 * 1000;
const ACTIVITY_THROTTLE_MS = 60 * 1000;
const HARD_DELETE_REASONS = new Set(["manual_logout", "suspicious", "expired"]);

function cookieOpts(req, overrides = {}) {
  return authCookieOptions(req, { maxAge: SESSION_TTL_MS, ...overrides });
}

function normalizeUserAgent(ua) {
  return String(ua || "").trim().substring(0, 512);
}

async function createSessionAndSetCookies(user, req, res) {
  const userId = user.id;
  await sessionRepo.invalidateAllForUser(userId, "new_login");

  const sessionToken = generateSessionToken();
  const sessionSig = generateSessionSig();
  const tokenHash = sha256(sessionToken);
  const fingerprint = buildFingerprint(req.ip, req.headers["user-agent"], sessionSig);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await sessionRepo.createSession({
    userId,
    sessionTokenHash: tokenHash,
    sessionSig,
    ipAddress: req.ip || "0.0.0.0",
    userAgent: normalizeUserAgent(req.headers["user-agent"]),
    fingerprintHash: fingerprint,
    sessionVersion: user.sessionVersion || 0,
    isValid: true,
    expiresAt,
  });

  res.cookie("session_token", sessionToken, cookieOpts(req, { httpOnly: true }));
  res.cookie("session_sig", sessionSig, cookieOpts(req, { httpOnly: true }));
  rotateCsrfCookie(res, req, sessionSig);

  notifyKickedOut(userId);
  logSecurityEvent(EVENT.SESSION_CREATED, {
    userId,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    req,
  });

  return { tokenHash, sessionSig, fingerprint, expiresAt };
}

// Reads strictly from MySQL so stale cache cannot resurrect revoked sessions.
async function getSessionFromCookies(req) {
  const sessionToken = req.cookies?.session_token;
  if (!sessionToken || typeof sessionToken !== "string") return null;

  const tokenHash = sha256(sessionToken);
  const row = await sessionRepo.findByTokenOrGrace(tokenHash);
  if (!row) return null;

  return {
    ...row.dataValues,
    user_id: row.userId,
    session_sig: row.sessionSig,
    fingerprint_hash: row.fingerprintHash,
    session_version: row.sessionVersion,
    user_agent: row.userAgent,
    expires_at: row.expiresAt,
    last_used_at: row.lastUsedAt,
    rotated_at: row.rotatedAt,
    created_at: row.createdAt,
    is_valid: row.isValid,
    invalidation_reason: row.invalidationReason,
    _tokenHash: row.sessionTokenHash,
    _viaGrace: row.sessionTokenHash !== tokenHash,
    _id: row.id,
  };
}

async function invalidateSession(tokenHash, reason = "suspicious") {
  if (HARD_DELETE_REASONS.has(reason)) {
    await sessionRepo.hardDeleteByHash(tokenHash);
  } else {
    await sessionRepo.markInvalid(tokenHash, reason);
  }
}

function cleanupSessions() {
  return sessionRepo.cleanupOldSessions();
}

async function revokeAllUserSessions(userId, reason = "admin_action") {
  await sessionRepo.invalidateAllForUser(userId, reason);
}

// Throttles activity writes to once per minute to cut DB write load.
async function updateSessionActivity(tokenHash, lastUsedAt) {
  if (lastUsedAt && Date.now() - new Date(lastUsedAt).getTime() < ACTIVITY_THROTTLE_MS) {
    return;
  }
  await sessionRepo.touchActivity(tokenHash);
}

function slideSession(req, res, session, tokenHash, sessionSig) {
  const currentExpiry = new Date(session.expires_at).getTime();
  if (SESSION_TTL_MS - (currentExpiry - Date.now()) < SLIDE_THRESHOLD_MS) {
    return Promise.resolve(false);
  }
  const sessionToken = req.cookies?.session_token;
  if (!sessionToken) return Promise.resolve(false);

  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  if (!res.headersSent) {
    res.cookie("session_token", sessionToken, cookieOpts(req, { httpOnly: true }));
    res.cookie("session_sig", sessionSig, cookieOpts(req, { httpOnly: true }));
  }
  session.expires_at = expiresAt.toISOString();

  return sessionRepo.extendExpiry(tokenHash, expiresAt).then(() => true);
}

async function rotateSession(req, res) {
  const sessionToken = req.cookies?.session_token;
  if (!sessionToken) return false;

  const oldTokenHash = sha256(sessionToken);
  const newToken = generateSessionToken();
  const newHash = sha256(newToken);
  const now = new Date();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const graceUntil = new Date(now.getTime() + ROTATE_GRACE_MS);

  const [rowsAffected] = await sessionRepo.rotateHashCAS(
    oldTokenHash,
    newHash,
    now,
    graceUntil,
    expiresAt,
  );
  if (rowsAffected === 0) return false;

  res.cookie("session_token", newToken, cookieOpts(req, { httpOnly: true }));

  logSecurityEvent(EVENT.TOKEN_ROTATED, {
    userId: req.user?.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    req,
  });
  return true;
}

async function rotateIfDue(req, res, session) {
  if (session._viaGrace) return false;
  const last = new Date(session.rotated_at || session.created_at).getTime();
  if (!last || Date.now() - last < ROTATE_EVERY_MS) return false;
  return rotateSession(req, res).catch(() => false);
}

function clearSessionCookies(res, req) {
  const base = authCookieOptions(req);
  res.clearCookie("session_token", { ...base, httpOnly: true });
  res.clearCookie("session_sig", { ...base, httpOnly: true });
  rotateCsrfCookie(res, req, "");
}

module.exports = {
  SESSION_TTL_SECONDS,
  SESSION_TTL_MS,
  IDLE_TIMEOUT_MS,
  normalizeUserAgent,
  createSessionAndSetCookies,
  getSessionFromCookies,
  invalidateSession,
  cleanupSessions,
  revokeAllUserSessions,
  updateSessionActivity,
  slideSession,
  rotateSession,
  rotateIfDue,
  clearSessionCookies,
};
