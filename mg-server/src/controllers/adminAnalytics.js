"use strict";
const catchAsync = require("../utils/catchAsync");
const analyticsService = require("../services/adminAnalytics");

exports.getDashboardAnalytics = catchAsync(async (req, res) => {
  const data = await analyticsService.getDashboardAnalytics();
  res.status(200).json({ status: "success", data });
});

exports.getStudentAnalytics = catchAsync(async (req, res) => {
  const data = await analyticsService.getStudentAnalytics(req.query);
  res.status(200).json({ status: "success", data });
});

exports.toggleStudentAnalytics = catchAsync(async (req, res) => {
  const data = await analyticsService.toggleStudentAnalytics(req.params.id, req.body?.include);
  res.status(200).json({ status: "success", data });
});

exports.bulkToggleStudentAnalytics = catchAsync(async (req, res) => {
  const include = await analyticsService.bulkToggleStudentAnalytics(req.body);
  res.status(200).json({ status: "success", message: "Կարգավիճակները թարմացվեցին", include });
});
