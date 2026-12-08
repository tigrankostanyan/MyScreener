"use strict";
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const galleryService = require("../services/gallery");

module.exports = {
  getGalleries: catchAsync(async (req, res) => {
    const data = await galleryService.getAll();
    res.status(200).json({ status: "success", ...data, time: `${Date.now() - req.time} ms` });
  }),
  addGallery: catchAsync(async (req, res) => {
    if (!req.body?.title || !String(req.body.title).trim()) {
      throw new AppError("Վերնագիր դաշտը պարտադիր է", 400);
    }
    const item = await galleryService.create(req.body, req.files);
    res.status(201).json({ status: "success", item, time: `${Date.now() - req.time} ms` });
  }),
  updateGallery: catchAsync(async (req, res) => {
    const item = await galleryService.update(req.params.id, req.body, req.files);
    res.status(200).json({ status: "success", item, time: `${Date.now() - req.time} ms` });
  }),
  deleteGallery: catchAsync(async (req, res) => {
    await galleryService.delete(req.params.id);
    res.status(204).end();
  }),
};
