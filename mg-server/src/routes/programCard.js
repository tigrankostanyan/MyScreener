"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { authenticate, requireRole } = require("../middleware/authenticate");

router.get("/", ctrls.programCard.getProgramCards);
router.post("/", security.csrfProtection, authenticate, requireRole("admin"), ctrls.programCard.createProgramCard);
router.patch("/:id", security.csrfProtection, authenticate, requireRole("admin"), ctrls.programCard.updateProgramCard);
router.delete("/:id", security.csrfProtection, authenticate, requireRole("admin"), ctrls.programCard.deleteProgramCard);

module.exports = router;
