"use strict";
const AppError = require("../utils/appError");
const repo = require("../repositories/image");

async function removeById(id) {
  const file = await repo.findById(id);
  if (!file) throw new AppError("Image not found.", 404);
  await repo.destroy(file);
}

module.exports = { removeById };
