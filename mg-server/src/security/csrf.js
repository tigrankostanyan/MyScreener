"use strict";
const crypto = require("crypto");
const AppError = require("../utils/appError");
const { isHttpsRequest } = require("../constants/session");

const CSRF_COOKIE_NAME = "_csrf";
const CSRF_TOKEN_HEADER = "x-csrf-token";
const CSRF_SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const CSRF_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const CSRF_TOKEN_MAX_AGE_MS = 60 * 60 * 1000;
const SEP = ".";
const MIN_SECRET_LENGTH = 32;
const CSRF_KEY_LABEL = "mg-drive:csrf:v1";
const HEX_RE = /^[0-9a-f]+$/i;

function deriveCsrfKey(baseSecret) {
  return crypto.createHmac("sha256", baseSecret).update(CSRF_KEY_LABEL).digest();
}

function getCsrfSecret() {
  const dedicated = process.env.CSRF_SECRET;
  if (dedicated) {
    if (dedicated.length < MIN_SECRET_LENGTH) {
      throw new Error(`[CSRF] CSRF_SECRET must be at least ${MIN_SECRET_LENGTH} chars.`);
    }
    return dedicated;
  }
  const fallback = process.env.JWT_SECRET;
  if (!fallback || fallback.length < MIN_SECRET_LENGTH) {
    throw new Error(`[CSRF] Set CSRF_SECRET (min ${MIN_SECRET_LENGTH} chars).`);
  }
  return deriveCsrfKey(fallback);
}

function csrfBindingTag(sessionSig = "") {
  if (!sessionSig || typeof sessionSig !== "string") return "anon";
  return crypto.createHash("sha256").update(sessionSig).digest("hex").slice(0, 16);
}

function generateToken(sessionSig = "") {
  const secret = getCsrfSecret();
  const nonce = crypto.randomBytes(32).toString("hex");
  const issuedAt = Date.now().toString(36);
  const payload = `${nonce}${SEP}${issuedAt}`;
  const binding = csrfBindingTag(sessionSig);
  const hmac = crypto.createHmac("sha256", secret).update(`${payload}${SEP}${binding}`).digest("hex");
  return `${payload}${SEP}${hmac}`;
}

function verifyToken(token, sessionSig = "") {
  if (!token || typeof token !== "string") return { valid: false, reason: "missing" };
  const parts = token.split(SEP);
  if (parts.length !== 3) return { valid: false, reason: "malformed" };
  const [nonce, issuedAtB36, providedHmac] = parts;
  const binding = csrfBindingTag(sessionSig);
  let expectedHmac;
  try {
    expectedHmac = crypto
      .createHmac("sha256", getCsrfSecret())
      .update(`${nonce}${SEP}${issuedAtB36}${SEP}${binding}`)
      .digest("hex");
  } catch {
    return { valid: false, reason: "config_error" };
  }
  if (providedHmac.length !== expectedHmac.length || !HEX_RE.test(providedHmac)) {
    return { valid: false, reason: "invalid_signature" };
  }
  const match = crypto.timingSafeEqual(
    Buffer.from(expectedHmac, "hex"),
    Buffer.from(providedHmac, "hex"),
  );
  if (!match) return { valid: false, reason: "invalid_signature" };
  const issuedAt = parseInt(issuedAtB36, 36);
  if (Number.isNaN(issuedAt) || Date.now() - issuedAt > CSRF_TOKEN_MAX_AGE_MS) {
    return { valid: false, reason: "expired" };
  }
  return { valid: true };
}

function buildCookieOptions(req) {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    httpOnly: false,
    secure: isHttpsRequest(req),
    sameSite: isProduction ? "strict" : "lax",
    maxAge: CSRF_COOKIE_MAX_AGE_MS,
    path: "/",
  };
}

function setCsrfCookie(res, token, req) {
  res.cookie(CSRF_COOKIE_NAME, token, buildCookieOptions(req));
}

function generateCsrfToken(req, res, next) {
  if (res.locals.csrfToken) return next();
  const sessionSig = req.cookies?.session_sig || "";
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  if (existing && verifyToken(existing, sessionSig).valid) {
    res.locals.csrfToken = existing;
    return next();
  }
  const token = generateToken(sessionSig);
  setCsrfCookie(res, token, req);
  if (req.cookies) req.cookies[CSRF_COOKIE_NAME] = token;
  res.locals.csrfToken = token;
  next();
}

function rotateCsrfCookie(res, req, sessionSig = "") {
  if (res.headersSent) return null;
  const token = generateToken(sessionSig);
  setCsrfCookie(res, token, req);
  if (req?.cookies) req.cookies[CSRF_COOKIE_NAME] = token;
  if (res.locals) res.locals.csrfToken = token;
  return token;
}

function normalizeOrigin(value) {
  return String(value || "").trim().replace(/\/+$/, "").toLowerCase();
}

function getAllowedOrigins(req) {
  const extraOrigins = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
  const allowed = [
    process.env.CLIENT_URL,
    process.env.ADMIN_URL,
    process.env.FRONTEND_URL,
    process.env.SERVER_URL,
    ...extraOrigins,
  ]
    .filter(Boolean)
    .map(normalizeOrigin);

  // Allow Host-derived origins only outside production.
  if (process.env.NODE_ENV !== "production") {
    const host = req.get?.("host");
    if (host) {
      allowed.push(`https://${host}`.toLowerCase(), `http://${host}`.toLowerCase());
    }
  }
  return allowed;
}

function checkTrustedOrigin(req) {
  const origin = req.get?.("origin");
  if (origin) {
    const normalized = normalizeOrigin(origin);
    if (normalized === "null") return { ok: false, reason: "opaque_origin" };
    if (!getAllowedOrigins(req).includes(normalized)) {
      if (
        process.env.NODE_ENV !== "production" &&
        (normalized.startsWith("http://localhost:") ||
          normalized === "http://localhost" ||
          normalized.startsWith("http://127.0.0.1:") ||
          normalized === "http://127.0.0.1")
      ) {
        return { ok: true };
      }
      return { ok: false, reason: "origin_not_allowed" };
    }
    return { ok: true };
  }
  if (req.get?.("sec-fetch-site") === "cross-site") {
    return { ok: false, reason: "cross_site_fetch" };
  }
  return { ok: true };
}

function csrfProtection(req, res, next) {
  if (CSRF_SAFE_METHODS.has(req.method)) return next();
  if (!checkTrustedOrigin(req).ok) {
    return next(
      new AppError("Request origin is not allowed. Please refresh the page.", 403, "CSRF_UNTRUSTED_ORIGIN"),
    );
  }
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const requestToken = req.headers[CSRF_TOKEN_HEADER] || req.body?._csrf;
  if (!cookieToken) {
    return next(new AppError("CSRF cookie missing. Please refresh the page.", 403, "CSRF_COOKIE_MISSING"));
  }
  if (!requestToken || typeof requestToken !== "string") {
    return next(new AppError("CSRF token missing in request. Please refresh the page.", 403, "CSRF_FORM_MISSING"));
  }
  const a = Buffer.from(cookieToken, "utf8");
  const b = Buffer.from(requestToken, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return next(new AppError("CSRF token mismatch. Please refresh the page.", 403, "CSRF_MISMATCH"));
  }
  const verification = verifyToken(cookieToken, req.cookies?.session_sig || "");
  if (!verification.valid) {
    const codeMap = {
      expired: "CSRF_EXPIRED",
      invalid_signature: "CSRF_INVALID",
      malformed: "CSRF_MALFORMED",
    };
    return next(
      new AppError("CSRF token invalid. Please refresh the page.", 403, codeMap[verification.reason] || "CSRF_INVALID"),
    );
  }
  next();
}

function csrfErrorHandler(err, req, res, next) {
  if (!err.code?.startsWith("CSRF")) return next(err);
  const newToken = generateToken(req.cookies?.session_sig || "");
  setCsrfCookie(res, newToken, req);
  res.status(403).json({
    status: "error",
    code: err.code,
    message: err.message,
    csrfToken: newToken,
  });
}

module.exports = {
  csrfProtection,
  csrfErrorHandler,
  generateCsrfToken,
  rotateCsrfCookie,
  generateToken,
  verifyToken,
  CSRF_COOKIE_NAME,
  CSRF_TOKEN_HEADER,
};
