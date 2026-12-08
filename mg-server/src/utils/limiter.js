"use strict";
const rateLimit = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");
const { logSecurityEvent, EVENT } = require("./securityLogger");
const redis = require("./redisClient");
const { recordAbuse } = require("../middleware/ipBlacklist");

const isProduction = process.env.NODE_ENV === "production";
const isDev = !isProduction;

function makeRateLimitStore(prefix) {
  if (!isProduction) return undefined;
  const store = new RedisStore({
    prefix,
    sendCommand: async (...args) => {
      await redis.waitUntilReady();
      return redis.sendCommand(args);
    },
  });
  store.incrementScriptSha.catch(() => {});
  store.getScriptSha.catch(() => {});
  return store;
}

function retryAfterSeconds(options) {
  return Math.max(1, Math.ceil(options.windowMs / 1000));
}

function buildLimiter({
  windowMs,
  max,
  message,
  keyPrefix,
  error = "rate_limit_exceeded",
  event = EVENT.RATE_LIMIT_HIT,
  details = {},
  failClosed = false,
  skipSuccessfulRequests = false,
}) {
  const prefixSlug = String(keyPrefix || error || "default")
    .replace(/[^a-z0-9]+/gi, "_")
    .slice(0, 40);
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests,
    passOnStoreError: failClosed ? false : isProduction,
    store: makeRateLimitStore(`rl:${prefixSlug}:${max}:${windowMs}:`),
    handler: (req, res, next, options) => {
      logSecurityEvent(
        event,
        {
          ip: req.ip,
          userAgent: req.headers["user-agent"],
          details: { route: req.originalUrl, limit: options.max, windowMs: options.windowMs, ...details },
          req,
        },
        "warn",
      );
      recordAbuse(req.ip, `rate_limit:${req.originalUrl}`).catch(() => {});
      res.status(429).json({
        status: "fail",
        error,
        message,
        retryAfter: retryAfterSeconds(options),
      });
    },
  });
}

module.exports = {
  buildLimiter,
  loginLimiter: buildLimiter({
    keyPrefix: "login",
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: "Մուտքի չափազանց շատ փորձեր են կատարվել, խնդրում ենք կրկին փորձել մեկ ժամից։",
    failClosed: true,
    skipSuccessfulRequests: true,
  }),
  refreshLimiter: buildLimiter({
    keyPrefix: "refresh",
    windowMs: 60 * 1000,
    max: 30,
    message: "Չափազանց շատ հարցումներ են ուղարկվել, խնդրում ենք կրկին փորձել ավելի ուշ։",
  }),
  googleAuthLimiter: buildLimiter({
    keyPrefix: "google_auth",
    windowMs: 60 * 60 * 1000,
    max: isDev ? 200 : 20,
    message: "Մուտքի չափազանց շատ փորձեր են կատարվել, խնդրում ենք կրկին փորձել ավելի ուշ։",
    failClosed: true,
  }),
  mfaChallengeLimiter: buildLimiter({
    keyPrefix: "mfa",
    windowMs: 15 * 60 * 1000,
    max: 10,
    error: "mfa_rate_limit",
    message: "Հաստատման չափազանց շատ փորձեր են կատարվել, խնդրում ենք կրկին փորձել ավելի ուշ։",
    details: { type: "mfa" },
    failClosed: true,
  }),
  mfaManageLimiter: buildLimiter({
    keyPrefix: "mfa_manage",
    windowMs: 15 * 60 * 1000,
    max: 10,
    error: "mfa_rate_limit",
    message: "Հաստատման չափազանց շատ փորձեր են կատարվել, խնդրում ենք կրկին փորձել ավելի ուշ։",
    details: { type: "mfa_manage" },
    failClosed: true,
  }),
  passwordUpdateLimiter: buildLimiter({
    keyPrefix: "password_update",
    windowMs: 15 * 60 * 1000,
    max: 10,
    error: "password_update_rate_limit",
    message: "Գաղտնաբառի փոփոխման չափազանց շատ փորձեր են կատարվել, խնդրում ենք կրկին փորձել ավելի ուշ։",
    failClosed: true,
  }),
  contactLimiter: buildLimiter({
    keyPrefix: "contact",
    windowMs: 60 * 60 * 1000,
    max: 10,
    message: "Այս IP-ից չափազանց շատ հաղորդագրություններ են ուղարկվել, խնդրում ենք կրկին փորձել մեկ ժամից։",
  }),
  registrationLimiter: buildLimiter({
    keyPrefix: "registration",
    windowMs: 60 * 60 * 1000,
    max: 10,
    message: "Այս IP-ից չափազանց շատ հայտեր են ուղարկվել, խնդրում ենք կրկին փորձել մեկ ժամից։",
  }),
  reviewLimiter: buildLimiter({
    keyPrefix: "review",
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: "Այս IP-ից չափազանց շատ կարծիքներ են ուղարկվել, խնդրում ենք կրկին փորձել ավելի ուշ։",
  }),
  csrfTokenLimiter: buildLimiter({
    keyPrefix: "csrf",
    windowMs: 60 * 1000,
    max: isDev ? 200 : 30,
    message: "Չափազանց շատ հարցումներ են ուղարկվել, խնդրում ենք մի պահ սպասել։",
  }),
  signUpLimiter: buildLimiter({
    keyPrefix: "signup",
    windowMs: 60 * 60 * 1000,
    max: 10,
    error: "signup_rate_limit",
    message: "Գրանցման չափազանց շատ փորձեր են կատարվել, խնդրում ենք կրկին փորձել մեկ ժամից։",
    failClosed: true,
  }),
  resetPasswordLimiter: buildLimiter({
    keyPrefix: "reset_password",
    windowMs: 60 * 60 * 1000,
    max: 20,
    error: "reset_password_rate_limit",
    message: "Գաղտնաբառի վերականգնման չափազանց շատ փորձեր են կատարվել, խնդրում ենք կրկին փորձել մեկ ժամից։",
    failClosed: true,
  }),
  forgotPasswordLimiter: buildLimiter({
    keyPrefix: "forgot_password",
    windowMs: 60 * 60 * 1000,
    max: 10,
    error: "forgot_password_rate_limit",
    message: "Գաղտնաբառի վերականգնման չափազանց շատ հարցումներ են ուղարկվել, խնդրում ենք կրկին փորձել մեկ ժամից։",
    failClosed: true,
  }),
  apiLimiter: buildLimiter({
    keyPrefix: "api",
    windowMs: 60 * 60 * 1000,
    max: 5000,
    message: "Այս IP-ից չափազանց շատ հարցումներ են ուղարկվել, խնդրում ենք կրկին փորձել մեկ ժամից։",
  }),
};
