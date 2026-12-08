"use strict";
const crypto = require("crypto");
const AppError = require("../utils/appError");
const Email = require("../utils/Email");
const Validator = require("../utils/validation");
const { safePasswordCompare } = require("../utils/timingSafe");
const { hashPassword, needsRehash, passwordPolicyProblems } = require("../utils/password");
const sessionManager = require("../utils/sessionManager");
const { publicUrl } = require("../utils/publicUrl");
const { revokeAllUserSessions } = require("../lib/session");
const { notifyAdminForceLogout } = require("../lib/sse");
const { logSecurityEvent, EVENT } = require("../utils/securityLogger");
const { defaultPaymentExpiry } = require("../utils/studentAccess");
const authRepo = require("../repositories/auth");

const ADMIN_SIGNUP_ROLES = new Set(["user", "student"]);

function mapSequelizeAuthError(err) {
  if (err.name === "SequelizeUniqueConstraintError") {
    const field = err.errors?.[0]?.path;
    const msg =
      field === "phone"
        ? "Այս հեռախոսահամարն արդեն գրանցված է։"
        : "Այս էլ․ հասցեն արդեն գրանցված է։";
    return new AppError(msg, 409, field === "phone" ? "PHONE_EXISTS" : "EMAIL_EXISTS");
  }
  if (err.name === "SequelizeValidationError") {
    const messages = err.errors.map((e) => {
      if (e.path === "phone") return "Հեռախոսահամարը պետք է լինի 0-ով սկսվող 9 նիշ (օր․ 091234567)";
      if (e.path === "email") return "Էլ․ հասցեն սխալ է";
      return e.message;
    });
    return new AppError(messages.join(". "), 400, "VALIDATION_ERROR");
  }
  return err;
}

async function signUp(body) {
  new Validator(body)
    .required("email", "Email")
    .email("email")
    .required("password", "Password")
    .min("password", 8, "Password")
    .required("phone", "Phone")
    .phone("phone")
    .required("name", "Name")
    .validate();

  const problems = passwordPolicyProblems(body.password);
  if (problems.length > 0) throw new AppError(problems.join(". "), 400, "WEAK_PASSWORD");

  try {
    return await authRepo.createUser({
      name: body.name,
      email: body.email,
      phone: body.phone,
      password: body.password,
      role: "user",
    });
  } catch (err) {
    throw mapSequelizeAuthError(err);
  }
}

async function signUpByAdmin(body, adminUser, req) {
  const role = String(body.role || "").trim();
  const name = String(body.name || "").trim();
  const lastName = String(body.last_name || "").trim();
  const phone = String(body.phone || "").trim();
  const email = String(body.email || "").trim();
  const password = String(body.password || "").trim();

  if (!name || !phone || !email || !password || !role) {
    throw new AppError("Պարտադիր դաշտերը բաց են մնացել", 400);
  }
  if (!ADMIN_SIGNUP_ROLES.has(role)) {
    throw new AppError("Սխալ կարգավիճակ է ընտրվել", 400);
  }
  const problems = passwordPolicyProblems(password);
  if (problems.length > 0) throw new AppError(problems.join(". "), 400, "WEAK_PASSWORD");

  const existing = await authRepo.findByEmail(email);
  if (existing) throw new AppError("Այս էլ․ հասցեն արդեն գրանցված է։", 409, "EMAIL_EXISTS");

  try {
    const user = await authRepo.createUser({
      name: lastName ? `${name} ${lastName}` : name,
      phone,
      email,
      role,
      password,
      ...(role === "student" ? { paymentExpiresAt: defaultPaymentExpiry() } : {}),
    });
    logSecurityEvent(EVENT.LOGIN_SUCCESS, {
      userId: adminUser?.id,
      ip: req.ip,
      details: { method: "admin_signup", targetUser: user.id, targetEmail: email },
      req,
    });
    return user;
  } catch (err) {
    throw mapSequelizeAuthError(err);
  }
}

async function signIn(body, req) {
  new Validator(body).required("email").required("password").validate();
  const { email, password } = body;
  const user = await authRepo.findByEmail(email, true);
  const authErr = new AppError("Սխալ էլ․ հասցե կամ գաղտնաբառ", 401);
  const passwordValid = await safePasswordCompare(password, user ? user.password : null);

  if (!user || !passwordValid) {
    req.recordLoginFailure?.();
    logSecurityEvent(
      EVENT.LOGIN_FAILURE,
      {
        userId: user?.id,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
        details: { email, reason: !user ? "user_not_found" : "wrong_password" },
        req,
      },
      "warn",
    );
    throw authErr;
  }

  if (user.disabledAt) {
    logSecurityEvent(
      EVENT.LOGIN_FAILURE,
      { userId: user.id, ip: req.ip, details: { reason: "user_disabled" }, req },
      "warn",
    );
    throw authErr;
  }

  if (needsRehash(user.password)) {
    hashPassword(password)
      .then((hash) => authRepo.updateById(user.id, { password: hash }))
      .catch(() => {});
  }

  if (user.role === "admin" && user.mfaEnabledAt) {
    const mfaToken = sessionManager.createMfaChallengeToken(user);
    logSecurityEvent(EVENT.MFA_CHALLENGE_ISSUED, {
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
      details: { reason: "password_accepted" },
      req,
    });
    req.recordLoginSuccess?.();
    return { mfaRequired: true, mfaToken };
  }

  req.recordLoginSuccess?.();
  return { mfaRequired: false, user };
}

async function getCurrentUser(userId) {
  const user = await authRepo.findByIdWithRelations(userId);
  if (!user || user.disabledAt) return null;
  return user;
}

async function disableUser(targetId, actor, req) {
  const user = await authRepo.findById(targetId);
  if (!user) throw new AppError("User not found", 404);
  if (user.role === "admin") throw new AppError("Cannot disable admin users", 403);
  user.disabledAt = new Date();
  user.sessionVersion = (user.sessionVersion || 0) + 1;
  user.login_token = null;
  await authRepo.saveUser(user, { validate: false });
  await revokeAllUserSessions(user.id, "admin_action");
  notifyAdminForceLogout(user.id);
  logSecurityEvent(EVENT.USER_DISABLED, {
    userId: actor.id,
    ip: req.ip,
    details: { targetUser: user.id, targetEmail: user.email },
    req,
  });
}

const FORGOT_PASSWORD_GENERIC_MSG =
  "Եթե այս էլ. հասցեով գրանցում կա, ապա վերականգնման կոդը կուղարկվի։";

async function forgotPassword(email) {
  if (!email) throw new AppError("Խնդրում ենք տրամադրել ձեր էլ. փոստը։", 400);
  const user = await authRepo.findByEmail(email, true);
  if (!user) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return FORGOT_PASSWORD_GENERIC_MSG;
  }
  const resetToken = user.createPasswordResetToken();
  await authRepo.saveUser(user);
  try {
    const resetURL = publicUrl(`/resetPassword/${resetToken}`);
    await new Email(user, resetURL).sendPasswordReset();
    return FORGOT_PASSWORD_GENERIC_MSG;
  } catch {
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await authRepo.saveUser(user, { validate: false });
    throw new AppError("There was an error sending the email. Try again later!", 500);
  }
}

async function resetPassword(rawToken, newPassword, req) {
  const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
  const user = await authRepo.findByResetToken(hashedToken);
  if (!user) throw new AppError("Token is invalid or has expired", 401);
  const problems = passwordPolicyProblems(newPassword);
  if (problems.length > 0) throw new AppError(problems.join(". "), 400, "WEAK_PASSWORD");
  user.password = newPassword;
  user.passwordResetToken = null;
  user.passwordResetExpires = null;
  await authRepo.saveUser(user);
  await revokeAllUserSessions(user.id, "password_changed");
  logSecurityEvent(EVENT.PASSWORD_CHANGED, {
    userId: user.id,
    ip: req.ip,
    details: { method: "reset" },
    req,
  });
}

async function updatePassword(userId, passwordCurrent, newPassword, req) {
  const user = await authRepo.findById(userId, {
    attributes: ["id", "password", "login_token", "role", "sessionVersion"],
  });
  if (!user) throw new AppError("User not found", 404);
  if (!(await user.correctPassword(passwordCurrent))) {
    logSecurityEvent(
      EVENT.LOGIN_FAILURE,
      { userId: user.id, ip: req.ip, details: { reason: "wrong_current_password", action: "update_password" }, req },
      "warn",
    );
    throw new AppError("Ընթացիկ գաղտնաբառը սխալ է", 401);
  }
  const problems = passwordPolicyProblems(newPassword);
  if (problems.length > 0) throw new AppError(problems.join(". "), 400, "WEAK_PASSWORD");
  user.password = newPassword;
  await authRepo.saveUser(user);
  await revokeAllUserSessions(user.id, "password_changed");
  logSecurityEvent(EVENT.PASSWORD_CHANGED, {
    userId: user.id,
    ip: req.ip,
    details: { method: "user_update" },
    req,
  });
  return (await authRepo.findByIdWithRelations(user.id)) || user;
}

module.exports = {
  signUp,
  signUpByAdmin,
  signIn,
  getCurrentUser,
  disableUser,
  forgotPassword,
  resetPassword,
  updatePassword,
};
