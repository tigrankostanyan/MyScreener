"use strict";
const AppError = require("../utils/appError");
const sessionManager = require("../utils/sessionManager");
const totp = require("../utils/totp");
const redis = require("../utils/redisClient");
const { encryptMfaSecret, decryptMfaSecret } = require("../lib/mfaCrypto");
const { logSecurityEvent, EVENT } = require("../utils/securityLogger");
const authRepo = require("../repositories/auth");

const ISSUER = "MG Drive Autoschools";
const RECOVERY_CODE_COUNT = 10;
const TOTP_STEP_REPLAY_TTL_SECONDS = 120;
const MFA_CHALLENGE_REPLAY_TTL_SECONDS = 360;

async function consumeTotpStep(userId, delta) {
  const step = Math.floor(Date.now() / 1000 / totp.DEFAULT_STEP_SECONDS) + Number(delta || 0);
  const key = `mfa:totp:${userId}:${step}`;
  const acquired = await redis.set(key, "1", { NX: true, EX: TOTP_STEP_REPLAY_TTL_SECONDS });
  if (!acquired) {
    throw new AppError("This verification code has already been used.", 401, "MFA_CODE_REUSED");
  }
}

async function consumeChallengeJti(jti) {
  if (!jti) return;
  const acquired = await redis.set(`mfa:challenge:${jti}`, "1", {
    NX: true,
    EX: MFA_CHALLENGE_REPLAY_TTL_SECONDS,
  });
  if (!acquired) {
    throw new AppError(
      "The multi-factor challenge has already been used. Please sign in again.",
      401,
      "MFA_CHALLENGE_REUSED",
    );
  }
}

function parseRecoveryHashes(user) {
  if (!user.mfaRecoveryCodeHashes) return [];
  try {
    const parsed = JSON.parse(user.mfaRecoveryCodeHashes);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function enroll(user, req) {
  if (user.mfaEnabledAt) {
    throw new AppError("MFA is already enabled. Disable it before re-enrolling.", 409, "MFA_ALREADY_ENABLED");
  }
  const secret = totp.generateSecret();
  user.mfaSecret = encryptMfaSecret(secret);
  user.mfaEnabledAt = null;
  await authRepo.saveUser(user, { fields: ["mfaSecret", "mfaEnabledAt"] });

  const otpauthUri = totp.buildOtpAuthUri({ secret, accountName: user.email, issuer: ISSUER });
  logSecurityEvent(EVENT.MFA_ENROLLED, {
    userId: user.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    details: { stage: "pending" },
    req,
  });
  return { secret, otpauthUri };
}

async function verify(user, rawToken, req) {
  if (!user.mfaSecret) {
    throw new AppError("No pending MFA enrollment was found. Start enrollment first.", 400, "MFA_NOT_ENROLLED");
  }
  const secret = decryptMfaSecret(user.mfaSecret);
  const { valid, delta } = totp.verifyTotp(secret, String(rawToken || ""));
  if (!valid) {
    logSecurityEvent(
      EVENT.MFA_ENROLLMENT_FAILED,
      { userId: user.id, ip: req.ip, userAgent: req.headers["user-agent"], details: { reason: "invalid_code" }, req },
      "warn",
    );
    throw new AppError("The verification code is invalid or has expired.", 400, "MFA_INVALID_CODE");
  }
  await consumeTotpStep(user.id, delta);

  const codes = totp.generateRecoveryCodes(RECOVERY_CODE_COUNT);
  const now = new Date();
  user.mfaEnabledAt = now;
  user.mfaVerifiedAt = now;
  user.mfaRecoveryCodeHashes = JSON.stringify(codes.map((c) => c.hash));
  await authRepo.saveUser(user, { fields: ["mfaEnabledAt", "mfaVerifiedAt", "mfaRecoveryCodeHashes"] });

  logSecurityEvent(EVENT.MFA_ENROLLED, {
    userId: user.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    details: { stage: "active", recoveryCodes: codes.length },
    req,
  });
  return { enrolledAt: now, recoveryCodes: codes.map((c) => c.code) };
}

async function disable(user, password, rawToken, req) {
  if (!(await user.correctPassword(String(password || "")))) {
    logSecurityEvent(
      EVENT.MFA_ENROLLMENT_FAILED,
      { userId: user.id, ip: req.ip, details: { action: "disable", reason: "invalid_password" }, req },
      "warn",
    );
    throw new AppError("The password is incorrect.", 401, "MFA_INVALID_PASSWORD");
  }
  const secret = decryptMfaSecret(user.mfaSecret);
  const totpResult = totp.verifyTotp(secret, String(rawToken || ""));
  if (!totpResult.valid) {
    throw new AppError("The verification code is invalid or has expired.", 400, "MFA_INVALID_CODE");
  }
  await consumeTotpStep(user.id, totpResult.delta);
  user.mfaSecret = null;
  user.mfaEnabledAt = null;
  user.mfaRecoveryCodeHashes = null;
  user.mfaVerifiedAt = null;
  await authRepo.saveUser(user, {
    fields: ["mfaSecret", "mfaEnabledAt", "mfaRecoveryCodeHashes", "mfaVerifiedAt"],
  });
  logSecurityEvent(EVENT.MFA_DISABLED, {
    userId: user.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    req,
  });
}

async function challenge(body, req) {
  const mfaToken = body?.mfaToken;
  const token = String(body?.token || body?.code || "");
  const recoveryCode = body?.recoveryCode ? String(body.recoveryCode) : "";

  const result = await sessionManager.verifyMfaChallengeToken(mfaToken);
  if (!result.valid) {
    logSecurityEvent(
      EVENT.MFA_CHALLENGE_FAILURE,
      { ip: req.ip, userAgent: req.headers["user-agent"], details: { reason: result.reason }, req },
      "warn",
    );
    throw new AppError("The multi-factor challenge is invalid or has expired. Please sign in again.", 401, "MFA_CHALLENGE_INVALID");
  }

  const user = result.user;
  let verified = false;
  let totpDelta = 0;
  let usedRecoveryIndex = -1;
  if (recoveryCode) {
    const match = totp.verifyRecoveryCode(recoveryCode, parseRecoveryHashes(user));
    if (match.valid) {
      verified = true;
      usedRecoveryIndex = match.index;
    }
  } else {
    const secret = decryptMfaSecret(user.mfaSecret);
    const totpResult = totp.verifyTotp(secret, token);
    verified = totpResult.valid;
    totpDelta = totpResult.delta;
  }

  if (!verified) {
    logSecurityEvent(
      EVENT.MFA_CHALLENGE_FAILURE,
      {
        userId: user.id,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
        details: { reason: recoveryCode ? "invalid_recovery_code" : "invalid_code" },
        req,
      },
      "warn",
    );
    throw new AppError("The verification code is invalid or has expired.", 401, "MFA_INVALID_CODE");
  }

  await consumeChallengeJti(result.jti);
  if (!recoveryCode) {
    await consumeTotpStep(user.id, totpDelta);
  }

  if (usedRecoveryIndex !== -1) {
    const hashes = parseRecoveryHashes(user);
    hashes.splice(usedRecoveryIndex, 1);
    user.mfaRecoveryCodeHashes = hashes.length ? JSON.stringify(hashes) : null;
    logSecurityEvent(
      EVENT.MFA_RECOVERY_CODE_USED,
      { userId: user.id, ip: req.ip, userAgent: req.headers["user-agent"], details: { remaining: hashes.length }, req },
      "warn",
    );
  }

  user.mfaVerifiedAt = new Date();
  await authRepo.saveUser(user, { fields: ["mfaVerifiedAt", "mfaRecoveryCodeHashes"] });
  logSecurityEvent(EVENT.MFA_CHALLENGE_SUCCESS, {
    userId: user.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    details: { method: recoveryCode ? "recovery_code" : "totp" },
    req,
  });
  return user;
}

module.exports = { enroll, verify, disable, challenge };
