"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { authenticate, requireRole } = require("../middleware/authenticate");

router.use(authenticate, requireRole("admin"));

router.get("/", ctrls.adminAnalytics.getDashboardAnalytics);
router.get("/students", ctrls.adminAnalytics.getStudentAnalytics);
router.patch(
  "/students/:id/toggle",
  security.csrfProtection,
  ctrls.adminAnalytics.toggleStudentAnalytics,
);
router.post(
  "/students/bulk-toggle",
  security.csrfProtection,
  ctrls.adminAnalytics.bulkToggleStudentAnalytics,
);

module.exports = router;
