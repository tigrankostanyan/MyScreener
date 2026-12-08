"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { adminImageUpload } = require("../middleware/upload");
const { authenticate, requireRole } = require("../middleware/authenticate");

router
  .route("/")
  .get(ctrls.gallery.getGalleries)
  .post(security.csrfProtection, authenticate, requireRole("admin"), adminImageUpload, ctrls.gallery.addGallery);

router
  .route("/:id")
  .patch(security.csrfProtection, authenticate, requireRole("admin"), adminImageUpload, ctrls.gallery.updateGallery)
  .delete(security.csrfProtection, authenticate, requireRole("admin"), ctrls.gallery.deleteGallery);

module.exports = router;
