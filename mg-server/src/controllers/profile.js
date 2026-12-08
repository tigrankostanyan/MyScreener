"use strict";
const catchAsync = require("../utils/catchAsync");
const { safeUserDTO } = require("../utils/userDto");
const profileService = require("../services/profile");

exports.getProfile = catchAsync(async (req, res) => {
  const data = await profileService.getProfile(safeUserDTO(req.user));
  res.status(200).json({ status: "success", data });
});

exports.getResults = catchAsync(async (req, res) => {
  const data = await profileService.getLatestResultsPerTest(req.user.id);
  res.status(200).json({ status: "success", data });
});

exports.getWrongAnswers = catchAsync(async (req, res) => {
  const data = await profileService.getWrongAnswers(req.user.id);
  res.status(200).json({ status: "success", data });
});

exports.getProgress = catchAsync(async (req, res) => {
  const data = await profileService.getProgress(req.user.id);
  res.status(200).json({ status: "success", data });
});
