"use strict";
const catchAsync = require("../utils/catchAsync");
const programCardService = require("../services/programCard");

exports.getProgramCards = catchAsync(async (req, res) => {
  const { cards, fromCache } = await programCardService.list();
  res.status(200).json({ status: "success", fromCache, time: `${Date.now() - req.time} ms`, cards });
});

exports.createProgramCard = catchAsync(async (req, res) => {
  const card = await programCardService.create(req.body);
  res.status(201).json({ status: "success", card });
});

exports.updateProgramCard = catchAsync(async (req, res) => {
  const card = await programCardService.update(req.params.id, req.body);
  res.status(200).json({ status: "success", card });
});

exports.deleteProgramCard = catchAsync(async (req, res) => {
  await programCardService.remove(req.params.id);
  res.status(200).json({ status: "success" });
});
