"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { adminImageUpload } = require("../middleware/upload");
const { authenticate, requireRole } = require("../middleware/authenticate");

router.get("/", ctrls.heroSetting.getHeroSettings);
router.put("/", security.csrfProtection, authenticate, requireRole("admin"), adminImageUpload, ctrls.heroSetting.updateHeroSettings);
router.delete("/image", security.csrfProtection, authenticate, requireRole("admin"), ctrls.heroSetting.deleteHeroImage);

module.exports = router;
