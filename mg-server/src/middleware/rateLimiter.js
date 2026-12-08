"use strict";
const DB = require("../models");
const redis = require("../utils/redisClient");
const { sha256 } = require("../lib/crypto");
const { invalidateSession, clearSessionCookies } = require("../lib/session");
const { logSecurityEvent, EVENT } = require("../utils/securityLogger");
const { buildLimiter } = require("../utils/limiter");
const { recordAbuse, blockIp } = require("./ipBlacklist");

const { Op } = DB.Sequelize;
const getLoginAttempts = () => DB.models.LoginAttempt;

const generalLimiter = buildLimiter({
  windowMs: 60 * 1000,
  max: 100,
  message: "Too many requests. Please try again in a minute.",
});

// Enforces per-(account, IP) and global account failed-login lockouts.
function loginAttemptGuard(identifierPath) {
  return async (req, res, next) => {
    let identifier = req.ip;
    if (identifierPath) {
      let val = req;
      for (const p of identifierPath.split(".")) val = val?.[p];
      if (val && typeof val === "string") identifier = val.toLowerCase().trim();
    }

    const WINDOW_MS = 15 * 60 * 1000;
    const MAX_FAILS = 5;
    const GLOBAL_MAX_FAILS = 20;
    const cutoff = new Date(Date.now() - WINDOW_MS);
    const LoginAttempt = getLoginAttempts();
    if (!LoginAttempt) return next();

    const failWhere = { identifier, success: false, attemptedAt: { [Op.gte]: cutoff } };
    const failCount = await LoginAttempt.count({ where: { ...failWhere, ipAddress: req.ip } }).catch(() => 0);
    const globalFailCount =
      failCount < MAX_FAILS ? await LoginAttempt.count({ where: failWhere }).catch(() => 0) : 0;

    if (failCount >= MAX_FAILS) {
      logSecurityEvent(
        EVENT.LOGIN_ATTEMPT_BLOCKED,
        {
          ip: req.ip,
          details: {
            identifier: identifier.substring(0, 64),
            failCount,
            globalFailCount,
            scope: "account_address",
          },
          req,
        },
        "warn",
      );
      return res.status(429).json({
        status: "fail",
        error: "too_many_attempts",
        message: "Too many failed login attempts. Please try again in 15 minutes.",
        retryAfter: WINDOW_MS / 1000,
      });
    }

    // Global spike on one account: slow guessing down instead of locking the owner out.
    if (globalFailCount >= GLOBAL_MAX_FAILS) {
      req.requireChallenge = true;
      const delayMs = Math.min(2000, (globalFailCount - GLOBAL_MAX_FAILS + 1) * 250);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    req._loginIdentifier = identifier;
    req.recordLoginSuccess = () => LoginAttempt.create({ identifier, ipAddress: req.ip, success: true }).catch(() => {});
    req.recordLoginFailure = () => LoginAttempt.create({ identifier, ipAddress: req.ip, success: false }).catch(() => {});
    next();
  };
}

const BLOCKED_UA_PATTERNS = [
  "python-requests", "python-urllib", "go-http-client", "curl/", "wget/",
  "libwww-perl", "scrapy", "httpie", "okhttp", "java/", "apache-httpclient",
  "axios/", "node-fetch", "undici", "got/", "superagent", "ruby", "perl/",
  "perl5", "masscan", "nikto", "sqlmap", "zgrab", "nuclei",
];
const MALICIOUS_UA_PATTERNS = new Set(["sqlmap", "nikto", "masscan", "zgrab", "nuclei"]);

function botDetector(req, res, next) {
  const ua = (req.headers["user-agent"] || "").trim();
  if (!ua) {
    logSecurityEvent(EVENT.BOT_DETECTED, { ip: req.ip, details: { reason: "missing_ua" }, req }, "warn");
    recordAbuse(req.ip, "bot:missing_ua").catch(() => {});
    return res.status(403).json({ status: "fail", error: "bot_detected", message: "Automated requests are not allowed." });
  }

  const lower = ua.toLowerCase();
  const matched = BLOCKED_UA_PATTERNS.find((p) => lower.includes(p));
  if (matched) {
    logSecurityEvent(
      EVENT.BOT_DETECTED,
      { ip: req.ip, details: { reason: "blocked_ua", pattern: matched, ua: ua.substring(0, 200) }, req },
      "warn",
    );
    if (MALICIOUS_UA_PATTERNS.has(matched)) {
      blockIp(req.ip, `malicious_ua:${matched}`).catch(() => {});
    } else {
      recordAbuse(req.ip, `bot:${matched}`).catch(() => {});
    }
    return res.status(403).json({ status: "fail", error: "bot_detected", message: "Automated requests are not allowed." });
  }
  next();
}

async function suspiciousSessionDetector(req, res, next) {
  const sessionToken = req.cookies?.session_token;
  if (!sessionToken) return next();

  const tokenHash = sha256(sessionToken);
  const redisKey = `sess_ips:${tokenHash}`;
  const now = Date.now();
  try {
    await redis.zAdd(redisKey, [{ score: now, value: req.ip }]);
    await redis.expire(redisKey, 120);
    await redis.zRemRangeByScore(redisKey, "-inf", now - 60_000);
    const distinctIPs = await redis.zCard(redisKey);

    if (distinctIPs >= 4) {
      await invalidateSession(tokenHash, "suspicious").catch(() => {});
      await redis.del(redisKey).catch(() => {});
      logSecurityEvent(
        EVENT.SUSPICIOUS_ACTIVITY,
        { ip: req.ip, details: { reason: "multi_ip_session", distinctIPs, tokenHashPrefix: tokenHash.substring(0, 12) }, req },
        "warn",
      );
      clearSessionCookies(res, req);
      return res.status(401).json({
        status: "fail",
        error: "suspicious_session",
        message: "Your session was detected from multiple locations and has been invalidated for your security.",
      });
    }
  } catch {}
  next();
}

module.exports = {
  generalLimiter,
  loginAttemptGuard,
  botDetector,
  suspiciousSessionDetector,
};
