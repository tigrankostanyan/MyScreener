"use strict";
const crypto = require("crypto");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { safeUserDTO } = require("../utils/userDto");
const {
  createSessionAndSetCookies,
  clearSessionCookies,
  invalidateSession,
  revokeAllUserSessions,
} = require("../lib/session");
const { registerClient } = require("../lib/sse");
const { logSecurityEvent, EVENT } = require("../utils/securityLogger");
const authService = require("../services/auth");
const googleAuthService = require("../services/googleAuth");

function sendAuthResponse(res, req, { user, statusCode = 200 }) {
  res.status(statusCode).json({
    status: "success",
    time: `${Date.now() - req.time} ms`,
    user: safeUserDTO(user),
    reload: true,
  });
}

exports.safeUserDTO = safeUserDTO;

exports.getCsrfToken = (req, res) => {
  res.status(200).json({ status: "success", csrfToken: res.locals.csrfToken });
};

exports.streamSession = (req, res) => {
  registerClient(req.user.id, res, req);
};

exports.signUp = catchAsync(async (req, res) => {
  const user = await authService.signUp(req.body);
  await createSessionAndSetCookies(user, req, res);
  logSecurityEvent(EVENT.LOGIN_SUCCESS, {
    userId: user.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    details: { method: "signup" },
    req,
  });
  sendAuthResponse(res, req, { user, statusCode: 201 });
});

exports.signUpByAdmin = catchAsync(async (req, res) => {
  const user = await authService.signUpByAdmin(req.body, req.user, req);
  res.status(201).json({
    status: "success",
    time: `${Date.now() - req.time} ms`,
    user: safeUserDTO(user),
  });
});

exports.signIn = catchAsync(async (req, res) => {
  const result = await authService.signIn(req.body, req);
  if (result.mfaRequired) {
    return res.status(200).json({ status: "mfa_required", mfaToken: result.mfaToken });
  }
  await createSessionAndSetCookies(result.user, req, res);
  logSecurityEvent(EVENT.LOGIN_SUCCESS, {
    userId: result.user.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    details: { method: "password" },
    req,
  });
  sendAuthResponse(res, req, { user: result.user });
});

exports.googleAuth = catchAsync(async (req, res) => {
  const result = await googleAuthService.authenticateWithGoogle(req.body, req);
  if (result.mfaRequired) {
    return res.status(200).json({ status: "mfa_required", mfaToken: result.mfaToken });
  }
  await createSessionAndSetCookies(result.user, req, res);
  logSecurityEvent(EVENT.LOGIN_OAUTH_SUCCESS, {
    userId: result.user.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    details: { isNewUser: result.isNewUser },
    req,
  });
  res.status(result.isNewUser ? 201 : 200).json({
    status: "success",
    user: safeUserDTO(result.user),
  });
});

// Runs behind authenticate middleware so full session integrity is verified.
exports.refreshToken = catchAsync(async (req, res) => {
  res.status(200).json({ status: "success", user: safeUserDTO(req.user) });
});

exports.logOut = catchAsync(async (req, res) => {
  const sessionToken = req.cookies?.session_token;
  if (sessionToken) {
    const hash = crypto.createHash("sha256").update(sessionToken).digest("hex");
    await invalidateSession(hash, "manual_logout");
  }
  clearSessionCookies(res, req);
  logSecurityEvent(EVENT.LOGOUT, {
    userId: req.user?.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    req,
  });
  res.status(200).json({ status: "success", message: "Դուք դուրս եք եկել հաշվից" });
});

exports.logoutAll = catchAsync(async (req, res) => {
  await revokeAllUserSessions(req.user.id, "manual_logout").catch(() => {});
  clearSessionCookies(res, req);
  logSecurityEvent(EVENT.LOGOUT_ALL, {
    userId: req.user.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    req,
  });
  res.status(200).json({ status: "success", message: "Բոլոր սեսիաները դադարեցվել են" });
});

exports.getMe = catchAsync(async (req, res, next) => {
  const user = await authService.getCurrentUser(req.user.id);
  if (!user) {
    clearSessionCookies(res, req);
    return next(new AppError("User not found or disabled", 401));
  }
  res.status(200).json({ status: "success", user: safeUserDTO(user) });
});

exports.disableUser = catchAsync(async (req, res) => {
  await authService.disableUser(req.params.id, req.user, req);
  res.status(200).json({ status: "success", message: "User has been disabled" });
});

exports.forgotPassword = catchAsync(async (req, res) => {
  const message = await authService.forgotPassword(req.body?.email);
  res.status(200).json({ status: "success", message });
});

exports.resetPassword = catchAsync(async (req, res) => {
  await authService.resetPassword(req.params.token, req.body?.password, req);
  res.status(200).json({ status: "success", message: "Գաղտնաբառը հաջողությամբ վերականգնվեց" });
});

exports.updatePassword = catchAsync(async (req, res) => {
  const user = await authService.updatePassword(
    req.user.id,
    req.body?.passwordCurrent,
    req.body?.password,
    req,
  );
  await createSessionAndSetCookies(user, req, res);
  sendAuthResponse(res, req, { user });
});
