"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { authenticate } = require("../middleware/authenticate");
const { suspiciousSessionDetector } = require("../middleware/rateLimiter");
const { mfaChallengeLimiter } = require("../utils/limiter");

router.post(
  "/mfa/challenge",
  security.csrfProtection,
  mfaChallengeLimiter,
  ctrls.mfa.challenge,
);

router.get(
  "/sse/session",
  authenticate,
  suspiciousSessionDetector,
  ctrls.auth.streamSession,
);

module.exports = router;
