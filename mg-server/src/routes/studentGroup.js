"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { authenticate, requireRole } = require("../middleware/authenticate");

router.use(authenticate, requireRole("admin"));

router
  .route("/")
  .get(ctrls.studentGroup.getStudentGroups)
  .post(security.csrfProtection, ctrls.studentGroup.createStudentGroup);

router.get("/:id/students", ctrls.studentGroup.getGroupStudents);
router.post("/:id/students", security.csrfProtection, ctrls.studentGroup.setGroupStudents);
router.patch("/reorder", security.csrfProtection, ctrls.studentGroup.reorderStudentGroups);

router
  .route("/:id")
  .get(ctrls.studentGroup.getStudentGroup)
  .patch(security.csrfProtection, ctrls.studentGroup.updateStudentGroup)
  .delete(security.csrfProtection, ctrls.studentGroup.deleteStudentGroup);

module.exports = router;
