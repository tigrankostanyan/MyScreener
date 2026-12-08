"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { authenticate, requireRole, requireStudentAccess } = require("../middleware/authenticate");
const { idempotencyGuard } = require("../middleware/idempotency");

router
  .route("/")
  .get(ctrls.test.getTests)
  .post(security.csrfProtection, authenticate, requireRole("admin"), ctrls.test.addTest);

router.post(
  "/submit",
  security.csrfProtection,
  authenticate,
  requireStudentAccess,
  idempotencyGuard(),
  ctrls.test.submitResult,
);

router.post("/:id/check", security.csrfProtection, authenticate, requireStudentAccess, ctrls.test.checkAnswers);

router
  .route("/:id")
  .get(authenticate, requireStudentAccess, ctrls.test.getTest)
  .patch(security.csrfProtection, authenticate, requireRole("admin"), ctrls.test.updateTest)
  .delete(security.csrfProtection, authenticate, requireRole("admin"), ctrls.test.deleteTest);

module.exports = router;
