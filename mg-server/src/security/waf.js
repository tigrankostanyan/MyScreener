"use strict";
const ipBlacklist = require("../middleware/ipBlacklist");
const { logSecurityEvent, EVENT } = require("../utils/securityLogger");

const SKIP_VALUE_KEYS = new Set([
  "password",
  "passwordCurrent",
  "passwordConfirm",
  "newPassword",
]);
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const ATTACK_PATTERNS = [
  {
    type: "sqli",
    re: /(?:\bunion\s+(?:all\s+)?select\b|\bselect\b[\s\S]{1,40}\bfrom\s+information_schema\b|(?:'|")\s*(?:or|and)\s+['"]?\d+['"]?\s*=\s*['"]?\d+|\b(?:waitfor\s+delay|benchmark\s*\(|sleep\s*\(|load_file\s*\(|into\s+outfile)\b)/i,
  },
  {
    type: "xss",
    re: /(?:<\s*script\b|javascript\s*:|<\s*iframe\b|<\s*svg\b[^>]*\bon\w+\s*=|\bon(?:error|load|mouseover|focus)\s*=\s*['"`]?\w|document\.cookie)/i,
  },
  {
    type: "path_traversal",
    re: /(?:\.\.[\\/]|%2e%2e(?:%2f|%5c|[\\/])|\/etc\/passwd\b|win\.ini\b)/i,
  },
  {
    type: "null_byte",
    re: /(?:\0|%00)/i,
  },
];

function matchPattern(str) {
  if (typeof str !== "string" || str.length === 0) return null;
  for (const { type, re } of ATTACK_PATTERNS) {
    if (re.test(str)) return type;
  }
  return null;
}

function scanValue(val, depth = 0) {
  if (depth > 8 || val == null) return null;
  if (typeof val === "string") return matchPattern(val);
  if (Array.isArray(val)) {
    for (const item of val) {
      const hit = scanValue(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  if (typeof val === "object") {
    for (const key of Object.keys(val)) {
      if (FORBIDDEN_KEYS.has(key)) return "prototype_pollution";
      if (key.startsWith("$")) return "nosql_injection";
      if (SKIP_VALUE_KEYS.has(key)) {
        if (typeof val[key] === "string" && val[key].includes("\0")) return "null_byte";
        continue;
      }
      const hit = scanValue(val[key], depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}

function detectAttack(req) {
  let decodedUrl = req.originalUrl || "";
  try {
    decodedUrl = decodeURIComponent(decodedUrl);
  } catch {
    // Keep raw URL when percent-encoding is malformed.
  }
  const urlHit = matchPattern(decodedUrl);
  if (urlHit) return urlHit;

  if (req.originalUrl && req.originalUrl.startsWith("/api/v1/admin/db/")) {
    return null;
  }
  return scanValue(req.query) || scanValue(req.params) || scanValue(req.body);
}

function wafGuard(req, res, next) {
  const attackType = detectAttack(req);
  if (!attackType) return next();

  logSecurityEvent(
    EVENT.SUSPICIOUS_ACTIVITY,
    {
      ip: req.ip,
      userId: req.user?.id,
      userAgent: req.headers["user-agent"],
      details: { reason: "waf_blocked", attackType, path: req.path },
      req,
    },
    "error",
  );
  ipBlacklist.recordAbuse(req.ip, `waf:${attackType}`).catch(() => {});

  return res.status(403).json({
    status: "fail",
    error: "security_violation",
    message: "Request blocked due to suspicious activity.",
  });
}

module.exports = { wafGuard, detectAttack };
