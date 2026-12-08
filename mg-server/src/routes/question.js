"use strict";
const router = require("express").Router();
const ctrls = require("../controllers");
const security = require("../security");
const { adminImageUpload } = require("../middleware/upload");
const { authenticate, requireRole } = require("../middleware/authenticate");

router.use(authenticate, requireRole("admin"));

router
  .route("/")
  .get(ctrls.question.getQuestions)
  .post(security.csrfProtection, adminImageUpload, ctrls.question.addQuestion);

router.post("/reorder", security.csrfProtection, ctrls.question.reorderQuestions);

router
  .route("/:id")
  .patch(security.csrfProtection, adminImageUpload, ctrls.question.updateQuestion)
  .delete(security.csrfProtection, ctrls.question.deleteQuestion);

router.delete("/:id/image", security.csrfProtection, ctrls.question.deleteQuestionImage);

module.exports = router;
