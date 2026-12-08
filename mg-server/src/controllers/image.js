"use strict";
const catchAsync = require("../utils/catchAsync");
const imageService = require("../services/image");

exports.deleteImage = catchAsync(async (req, res) => {
  await imageService.removeById(req.params.id);
  res.status(200).json({ message: "Gallery and associated files deleted successfully!" });
});
