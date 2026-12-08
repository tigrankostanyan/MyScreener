"use strict";
const catchAsync = require("../utils/catchAsync");
const { createSessionAndSetCookies } = require("../lib/session");
const { safeUserDTO } = require("../utils/userDto");
const mfaService = require("../services/mfa");

exports.status = catchAsync(async (req, res) => {
  res.status(200).json({
    status: "success",
    enabled: Boolean(req.user.mfaEnabledAt),
    enrolledAt: req.user.mfaEnabledAt || null,
  });
});

exports.enroll = catchAsync(async (req, res) => {
  const { secret, otpauthUri } = await mfaService.enroll(req.user, req);
  res.status(200).json({ status: "success", secret, otpauthUri });
});

exports.verify = catchAsync(async (req, res) => {
  const token = req.body?.token || req.body?.code;
  const { enrolledAt, recoveryCodes } = await mfaService.verify(req.user, token, req);
  res.status(200).json({ status: "success", enabled: true, enrolledAt, recoveryCodes });
});

exports.disable = catchAsync(async (req, res) => {
  await mfaService.disable(req.user, req.body?.password, req.body?.token || req.body?.code, req);
  res.status(200).json({ status: "success", enabled: false });
});

exports.challenge = catchAsync(async (req, res) => {
  const user = await mfaService.challenge(req.body, req);
  await createSessionAndSetCookies(user, req, res);
  res.status(200).json({ status: "success", user: safeUserDTO(user), reload: true });
});
