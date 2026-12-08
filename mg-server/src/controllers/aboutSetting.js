"use strict";
const catchAsync = require("../utils/catchAsync");
const { createSingletonSettingService } = require("../services/singletonSetting");

const service = createSingletonSettingService({
  modelName: "AboutSetting",
  cacheKey: "about-settings:data",
  textFields: ["title", "description"],
  fileField: "about_img",
  urlField: "image_url",
});

exports.getAboutSettings = catchAsync(async (req, res) => {
  const { data, fromCache } = await service.getSettings();
  res.status(200).json({ status: "success", fromCache, time: `${Date.now() - req.time} ms`, data });
});

exports.updateAboutSettings = catchAsync(async (req, res) => {
  const data = await service.updateSettings(req.body, req.files);
  res.status(200).json({ status: "success", data });
});

exports.deleteAboutImage = catchAsync(async (req, res) => {
  await service.deleteImage();
  res.status(204).end();
});
