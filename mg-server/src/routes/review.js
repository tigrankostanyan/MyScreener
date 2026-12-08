"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { authenticate, requireRole } = require("../middleware/authenticate");
const { reviewLimiter } = require("../utils/limiter");

router.get("/", ctrls.review.getReviews);
router.post(
  "/",
  security.csrfProtection,
  reviewLimiter,
  authenticate,
  requireRole("student", "user"),
  ctrls.review.addReview,
);
router.patch("/:id", security.csrfProtection, authenticate, ctrls.review.updateReview);

module.exports = router;
