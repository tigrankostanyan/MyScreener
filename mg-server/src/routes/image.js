"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { authenticate, requireRole } = require("../middleware/authenticate");

router.delete("/:id", security.csrfProtection, authenticate, requireRole("admin"), ctrls.image.deleteImage);

module.exports = router;
