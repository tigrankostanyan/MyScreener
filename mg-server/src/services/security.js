"use strict";
const AppError = require("../utils/appError");
const { logSecurityEvent, EVENT } = require("../utils/securityLogger");
const { recordViolation } = require("../middleware/violations");

const ALLOWED_KINDS = new Set([
  "screenshot_key",
  "screen_capture",
  "print",
  "devtools",
  "automation",
]);

async function handleViolation(kind, req) {
  if (typeof kind !== "string" || !ALLOWED_KINDS.has(kind)) {
    throw new AppError("Invalid violation kind", 400, "INVALID_VIOLATION");
  }
  try {
    const { count, blocked } = await recordViolation(req.ip, kind);
    logSecurityEvent(
      EVENT.SUSPICIOUS_ACTIVITY,
      { ip: req.ip, details: { reason: "content_protection", kind, count, blocked }, req },
      "warn",
    );
    return { blocked, count };
  } catch {
    return { blocked: false, count: null };
  }
}

module.exports = { handleViolation };
