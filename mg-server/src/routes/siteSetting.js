"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { adminImageUpload } = require("../middleware/upload");
const { authenticate, requireRole } = require("../middleware/authenticate");

router.get("/", ctrls.siteSetting.getSiteSettings);
router.put("/", security.csrfProtection, authenticate, requireRole("admin"), adminImageUpload, ctrls.siteSetting.updateSiteSettings);
router.delete("/logo", security.csrfProtection, authenticate, requireRole("admin"), ctrls.siteSetting.deleteSiteLogo);

module.exports = router;
