"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { dumpUpload } = require("../middleware/upload");
const { authenticate, requireRole, requireStepUp } = require("../middleware/authenticate");

router.use(authenticate, requireRole("admin"));

router.get("/tables", ctrls.adminDb.listTables);
router.get("/export", requireStepUp(15, { requireMfa: true }), ctrls.adminDb.exportDatabase);
router.post(
  "/import",
  security.csrfProtection,
  requireStepUp(15, { requireMfa: true }),
  dumpUpload,
  ctrls.adminDb.importDatabase,
);

module.exports = router;
