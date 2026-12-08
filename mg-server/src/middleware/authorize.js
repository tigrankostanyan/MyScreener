"use strict";
const { logSecurityEvent, EVENT } = require("../utils/securityLogger");
const { hasStudentAccess } = require("../utils/studentAccess");

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ status: "fail", error: "unauthorized" });
    }
    if (!roles.includes(req.user.role)) {
      logSecurityEvent(
        EVENT.ADMIN_ACCESS_DENIED,
        {
          userId: req.user.id,
          ip: req.ip,
          details: { requiredRoles: roles, actualRole: req.user.role },
          req,
        },
        "warn",
      );
      return res.status(403).json({
        status: "fail",
        error: "forbidden",
        message: "You do not have permission to perform this action.",
      });
    }
    next();
  };
}

function requireStepUp(maxAgeMinutes = 15, { requireMfa = false } = {}) {
  const maxAgeMs = maxAgeMinutes * 60 * 1000;
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ status: "fail", error: "unauthorized" });
    }
    if (!req.user.mfaEnabledAt) {
      if (requireMfa && process.env.NODE_ENV === "production") {
        logSecurityEvent(
          EVENT.STEP_UP_REQUIRED,
          {
            userId: req.user.id,
            ip: req.ip,
            details: { route: `${req.method} ${req.originalUrl || req.url}`, reason: "mfa_not_enrolled" },
            req,
          },
          "warn",
        );
        return res.status(403).json({
          status: "fail",
          error: "mfa_enrollment_required",
          message: "This action requires multi-factor authentication (2FA) to be enabled.",
        });
      }
      return next();
    }
    const verifiedAt = req.user.mfaVerifiedAt ? new Date(req.user.mfaVerifiedAt).getTime() : 0;
    if (verifiedAt <= 0 || Date.now() - verifiedAt > maxAgeMs) {
      logSecurityEvent(
        EVENT.STEP_UP_REQUIRED,
        {
          userId: req.user.id,
          ip: req.ip,
          details: { route: `${req.method} ${req.originalUrl || req.url}`, maxAgeMinutes },
          req,
        },
        "warn",
      );
      return res.status(403).json({
        status: "fail",
        error: "step_up_required",
        message: "This action requires a recent multi-factor verification.",
      });
    }
    next();
  };
}

function requireStudentAccess(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      status: "fail",
      error: "unauthorized",
      message: "Խնդրում ենք մուտք գործել",
    });
  }
  if (!hasStudentAccess(req.user)) {
    logSecurityEvent(
      EVENT.STUDENT_ACCESS_DENIED,
      {
        userId: req.user.id,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
        details: {
          role: req.user.role,
          isPaid: Boolean(req.user.isPaid),
          route: `${req.method} ${req.originalUrl || req.url}`,
        },
        req,
      },
      "warn",
    );
    return res.status(403).json({
      status: "fail",
      error: "access_required",
      code: "ACCESS_REQUIRED",
      message: "Խմբերին և թեստերին մուտք գործելու համար անհրաժեշտ է ակտիվացնել հասանելիությունը",
    });
  }
  next();
}

module.exports = { requireRole, requireStepUp, requireStudentAccess };
