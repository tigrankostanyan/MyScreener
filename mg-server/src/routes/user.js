"use strict";
const router = require("express").Router();
const {
  loginLimiter,
  refreshLimiter,
  googleAuthLimiter,
  csrfTokenLimiter,
  signUpLimiter,
  resetPasswordLimiter,
  forgotPasswordLimiter,
  passwordUpdateLimiter,
  mfaManageLimiter,
} = require("../utils/limiter");
const { loginAttemptGuard } = require("../middleware/rateLimiter");
const security = require("../security");
const { avatarUpload, adminImageUpload } = require("../middleware/upload");
const ctrls = require("../controllers");
const { authenticate, requireRole, requireStepUp } = require("../middleware/authenticate");

router.get("/csrf-token", csrfTokenLimiter, security.generateCsrfToken, ctrls.auth.getCsrfToken);
router.post("/signUp", signUpLimiter, security.csrfProtection, ctrls.auth.signUp);
router.post(
  "/signIn",
  security.csrfProtection,
  loginLimiter,
  loginAttemptGuard("body.email"),
  ctrls.auth.signIn,
);
router.post("/auth/google", security.csrfProtection, googleAuthLimiter, ctrls.auth.googleAuth);
router.post("/forgotPassword", forgotPasswordLimiter, security.csrfProtection, ctrls.auth.forgotPassword);
router.post("/resetPassword/:token", resetPasswordLimiter, security.csrfProtection, ctrls.auth.resetPassword);
router.post("/token", security.csrfProtection, refreshLimiter, authenticate, ctrls.auth.refreshToken);

router.get("/me", authenticate, ctrls.auth.getMe);
router.patch("/updateMyPassword", security.csrfProtection, passwordUpdateLimiter, authenticate, ctrls.auth.updatePassword);
router.patch("/updateme", security.csrfProtection, authenticate, avatarUpload, ctrls.user.updateMe);
router.delete("/avatar", security.csrfProtection, authenticate, ctrls.user.deleteAvatar);
router.post("/logout", security.csrfProtection, authenticate, ctrls.auth.logOut);
router.post("/logout-all", security.csrfProtection, authenticate, ctrls.auth.logoutAll);
router.post("/reset-tests", security.csrfProtection, authenticate, ctrls.user.resetTests);
router.post("/reset-groups", security.csrfProtection, authenticate, ctrls.user.resetGroups);

router.get("/", authenticate, requireRole("admin"), ctrls.user.getUsers);
router.post("/signUpByAdmin", security.csrfProtection, authenticate, requireRole("admin"), ctrls.auth.signUpByAdmin);
router.patch("/reorder", security.csrfProtection, authenticate, requireRole("admin"), ctrls.user.reorderUsers);
router.post("/bulk-delete", security.csrfProtection, authenticate, requireRole("admin"), requireStepUp(15, { requireMfa: true }), ctrls.user.bulkDeleteUsers);
router.patch("/:id", security.csrfProtection, authenticate, requireRole("admin"), requireStepUp(15, { requireMfa: true }), adminImageUpload, ctrls.user.updateUser);
router.delete("/:id", security.csrfProtection, authenticate, requireRole("admin"), requireStepUp(15, { requireMfa: true }), ctrls.user.deleteUser);
router.post("/:id/disable", security.csrfProtection, authenticate, requireRole("admin"), requireStepUp(15, { requireMfa: true }), ctrls.auth.disableUser);

router.get("/mfa/status", authenticate, requireRole("admin"), ctrls.mfa.status);
router.post("/mfa/enroll", security.csrfProtection, authenticate, requireRole("admin"), ctrls.mfa.enroll);
router.post("/mfa/verify", security.csrfProtection, mfaManageLimiter, authenticate, requireRole("admin"), ctrls.mfa.verify);
router.post("/mfa/disable", security.csrfProtection, mfaManageLimiter, authenticate, requireRole("admin"), ctrls.mfa.disable);

module.exports = router;
