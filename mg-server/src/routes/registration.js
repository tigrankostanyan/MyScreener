"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { authenticate, requireRole } = require("../middleware/authenticate");
const { idempotencyGuard } = require("../middleware/idempotency");
const { registrationLimiter } = require("../utils/limiter");

router
  .route("/")
  .post(
    security.csrfProtection,
    registrationLimiter,
    idempotencyGuard(),
    ctrls.registration.createRegistration,
  )
  .get(authenticate, requireRole("admin"), ctrls.registration.getRegistration);

router.delete("/:id", security.csrfProtection, authenticate, requireRole("admin"), ctrls.registration.deleteRegistration);

module.exports = router;
