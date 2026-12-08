"use strict";
const sanitizeHtml = require("sanitize-html");
const hpp = require("hpp");

const SKIP_XSS_KEYS = new Set(["password", "passwordCurrent", "passwordConfirm", "newPassword"]);
const FORBIDDEN_PROTO_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function stripDollarKeys(obj) {
  if (!obj || typeof obj !== "object") return obj;
  for (const key of Object.keys(obj)) {
    if (key.startsWith("$")) {
      delete obj[key];
    } else if (typeof obj[key] === "object") {
      stripDollarKeys(obj[key]);
    }
  }
  return obj;
}

function sanitizeInputs(req, res, next) {
  if (req.body) req.body = stripDollarKeys(req.body);
  if (req.query) req.query = stripDollarKeys(req.query);
  if (req.params) req.params = stripDollarKeys(req.params);
  next();
}

const CONTROL_AND_BIDI_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\u202A-\u202E\u2066-\u2069]/g;

function sanitizeXss(value) {
  if (typeof value !== "string") return value;
  const cleaned = value.replace(CONTROL_AND_BIDI_RE, "");
  return sanitizeHtml(cleaned, { allowedTags: [], allowedAttributes: {} });
}

function sanitizeTreeXss(obj) {
  if (!obj || typeof obj !== "object") return obj;
  for (const key of Object.keys(obj)) {
    if (SKIP_XSS_KEYS.has(key)) continue;
    if (typeof obj[key] === "string") {
      obj[key] = sanitizeXss(obj[key]);
    } else if (typeof obj[key] === "object") {
      sanitizeTreeXss(obj[key]);
    }
  }
  return obj;
}

function xssMiddleware(req, res, next) {
  if (req.body) req.body = sanitizeTreeXss(req.body);
  if (req.query) req.query = sanitizeTreeXss(req.query);
  if (req.params) req.params = sanitizeTreeXss(req.params);
  next();
}

const hppMiddleware = hpp({
  whitelist: ["sort", "fields", "role", "status"],
});

function stripProtoKeys(obj) {
  if (!obj || typeof obj !== "object") return;
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_PROTO_KEYS.has(key)) {
      delete obj[key];
    } else if (typeof obj[key] === "object") {
      stripProtoKeys(obj[key]);
    }
  }
}

function preventPrototypePollution(req, res, next) {
  if (req.body) stripProtoKeys(req.body);
  if (req.query) stripProtoKeys(req.query);
  if (req.params) stripProtoKeys(req.params);
  next();
}

module.exports = {
  sanitizeInputs,
  mongoSanitize: sanitizeInputs,
  sanitizeBody: sanitizeInputs,
  xss: xssMiddleware,
  hpp: hppMiddleware,
  preventPrototypePollution,
};
