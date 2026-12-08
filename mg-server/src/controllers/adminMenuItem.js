"use strict";
const catchAsync = require("../utils/catchAsync");
const service = require("../services/adminMenuItem");

exports.getMenuItems = catchAsync(async (req, res) => {
  const items = await service.list();
  res.status(200).json({ data: items });
});

exports.reorderMenuItems = catchAsync(async (req, res) => {
  await service.reorder(req.body.ids);
  res.status(200).json({ status: "success" });
});