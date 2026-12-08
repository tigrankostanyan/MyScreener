"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { authenticate, requireRole } = require("../middleware/authenticate");

router.get("/", ctrls.faq.getFaqs);
router.post("/", security.csrfProtection, authenticate, requireRole("admin"), ctrls.faq.addFaq);
router.patch("/:id", security.csrfProtection, authenticate, requireRole("admin"), ctrls.faq.updateFaq);
router.delete("/:id", security.csrfProtection, authenticate, requireRole("admin"), ctrls.faq.deleteFaq);

module.exports = router;
