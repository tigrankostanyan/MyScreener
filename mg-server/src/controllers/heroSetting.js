"use strict";
const catchAsync = require("../utils/catchAsync");
const { createSingletonSettingService } = require("../services/singletonSetting");

const service = createSingletonSettingService({
  modelName: "HeroSetting",
  cacheKey: "hero-settings:data",
  textFields: [
    "title",
    "subtitle",
    "primary_button_text",
    "secondary_button_text",
    "stat_students_value",
    "stat_students_label",
    "stat_success_value",
    "stat_success_label",
    "stat_first_try_value",
    "stat_first_try_label",
    "stat_questions_value",
    "stat_questions_label",
    "stat_experience_value",
    "stat_experience_label",
  ],
  fileField: "hero_img",
  urlField: "background_image",
});

exports.getHeroSettings = catchAsync(async (req, res) => {
  const { data, fromCache } = await service.getSettings();
  res.status(200).json({ status: "success", fromCache, time: `${Date.now() - req.time} ms`, data });
});

exports.updateHeroSettings = catchAsync(async (req, res) => {
  const data = await service.updateSettings(req.body, req.files);
  res.status(200).json({ status: "success", data });
});

exports.deleteHeroImage = catchAsync(async (req, res) => {
  await service.deleteImage();
  res.status(204).end();
});
