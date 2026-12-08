"use strict";
const catchAsync = require("../utils/catchAsync");
const securityService = require("../services/security");

exports.reportViolation = catchAsync(async (req, res) => {
  const { blocked, count } = await securityService.handleViolation(req.body?.kind, req);
  const body = { status: blocked ? "blocked" : "recorded" };
  if (count !== null) body.count = count;
  res.status(blocked ? 403 : 202).json(body);
});
