"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { authenticate, requireRole, requireStudentAccess } = require("../middleware/authenticate");
const { idempotencyGuard } = require("../middleware/idempotency");

router
  .route("/")
  .get(ctrls.group.getGroups)
  .post(security.csrfProtection, authenticate, requireRole("admin"), ctrls.group.addGroup);

router.get("/metadata", ctrls.group.getGroupMetadata);
router.post(
  "/submit",
  security.csrfProtection,
  authenticate,
  requireStudentAccess,
  idempotencyGuard(),
  ctrls.group.submitResult,
);
router.patch("/reorder", security.csrfProtection, authenticate, requireRole("admin"), ctrls.group.reorderGroups);

router.delete("/:id/results", security.csrfProtection, authenticate, requireStudentAccess, ctrls.group.resetResults);
router.get("/:id/progress", authenticate, requireStudentAccess, ctrls.group.getProgress);
router.post("/:id/progress", security.csrfProtection, authenticate, requireStudentAccess, ctrls.group.saveProgress);
router.get("/:id/questions", authenticate, requireStudentAccess, ctrls.group.getGroupQuestions);
router.post("/:id/check", security.csrfProtection, authenticate, requireStudentAccess, ctrls.group.checkGroupAnswers);

router
  .route("/:id")
  .get(authenticate, requireStudentAccess, ctrls.group.getGroup)
  .patch(security.csrfProtection, authenticate, requireRole("admin"), ctrls.group.updateGroup)
  .delete(security.csrfProtection, authenticate, requireRole("admin"), ctrls.group.deleteGroup);

module.exports = router;
