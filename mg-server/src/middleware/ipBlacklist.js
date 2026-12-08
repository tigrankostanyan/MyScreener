"use strict";
const redis = require("../utils/redisClient");
const AppError = require("../utils/appError");
const { logSecurityEvent, EVENT } = require("../utils/securityLogger");
const { isPrivateIP } = require("../security/trustProxy");

const ABUSE_WINDOW_SECONDS = 10 * 60;
const ABUSE_THRESHOLD = 25;
const BLOCK_SECONDS = 30 * 60;
const abuseKey = (ip) => `ipabuse:${ip}`;
const blockKey = (ip) => `ipblock:${ip}`;

function isBlockable(ip) {
  return Boolean(ip) && !isPrivateIP(ip);
}

// Records one abuse strike and blocks the IP once threshold is reached.
async function recordAbuse(ip, reason) {
  if (!isBlockable(ip)) return;
  try {
    const key = abuseKey(ip);
    const strikes = await redis.incr(key);
    if (strikes === 1) await redis.expire(key, ABUSE_WINDOW_SECONDS);
    if (strikes >= ABUSE_THRESHOLD) {
      await redis.set(blockKey(ip), reason || "abuse", { EX: BLOCK_SECONDS });
      await redis.del(key);
      logSecurityEvent(
        EVENT.SUSPICIOUS_ACTIVITY,
        { ip, details: { reason: "ip_blocked", trigger: reason, strikes } },
        "warn",
      );
    }
  } catch {}
}

async function blockIp(ip, reason, ttlSeconds = BLOCK_SECONDS) {
  if (!isBlockable(ip)) return;
  try {
    await redis.set(blockKey(ip), reason || "manual", { EX: ttlSeconds });
    logSecurityEvent(
      EVENT.SUSPICIOUS_ACTIVITY,
      { ip, details: { reason: "ip_blocked", trigger: reason, manual: true } },
      "warn",
    );
  } catch {}
}

async function isBlocked(ip) {
  if (!isBlockable(ip)) return false;
  try {
    return Boolean(await redis.get(blockKey(ip)));
  } catch {
    return false;
  }
}

function ipBlockGuard(req, res, next) {
  isBlocked(req.ip)
    .then((blocked) => {
      if (!blocked) return next();
      logSecurityEvent(
        EVENT.SUSPICIOUS_ACTIVITY,
        { ip: req.ip, details: { reason: "blocked_ip_rejected" }, req },
        "warn",
      );
      return next(
        new AppError(
          "Your address has been blocked due to abusive behaviour.",
          403,
          "ip_blocked",
        ),
      );
    })
    .catch(() => next());
}

module.exports = {
  ipBlockGuard,
  recordAbuse,
  blockIp,
  isBlocked,
  ABUSE_THRESHOLD,
  BLOCK_SECONDS,
};
