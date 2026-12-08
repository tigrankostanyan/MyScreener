"use strict";
const catchAsync = require("../utils/catchAsync");
const { createSingletonSettingService } = require("../services/singletonSetting");

const service = createSingletonSettingService({
  modelName: "SiteSetting",
  cacheKey: "site-settings:data",
  fileField: "logo_img",
  urlField: "logo_url",
  uploadErrorMsg: "Լոգո վերբեռնելու սխալ",
  notFoundMsg: "Լոգոն չի գտնվել",
});

exports.getSiteSettings = catchAsync(async (req, res) => {
  const { data, fromCache } = await service.getSettings();
  res.status(200).json({ status: "success", fromCache, time: `${Date.now() - req.time} ms`, data });
});

exports.updateSiteSettings = catchAsync(async (req, res) => {
  const data = await service.updateSettings(req.body, req.files);
  res.status(200).json({ status: "success", data });
});

exports.deleteSiteLogo = catchAsync(async (req, res) => {
  await service.deleteImage();
  res.status(204).end();
});
