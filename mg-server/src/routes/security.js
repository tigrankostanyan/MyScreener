"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");

router.post("/violation", security.csrfProtection, ctrls.security.reportViolation);

module.exports = router;
