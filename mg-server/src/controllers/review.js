"use strict";
const catchAsync = require("../utils/catchAsync");
const reviewService = require("../services/review");
const { parsePagination } = require("../utils/pagination");

exports.addReview = catchAsync(async (req, res) => {
  const review = await reviewService.addReview(req.user, req.body);
  res.status(201).json({ status: "success", data: { review } });
});

exports.getReviews = catchAsync(async (req, res) => {
  const { page, limit } = parsePagination(req.query, { defaultLimit: 20, maxLimit: 50 });
  const { reviews, total, fromCache } = await reviewService.listReviews({ page, limit });
  res.status(200).json({ status: "success", fromCache, data: { reviews, total, page, limit } });
});

exports.updateReview = catchAsync(async (req, res) => {
  const review = await reviewService.updateReview(req.params.id, req.user.id, req.body);
  res.status(200).json({ status: "success", data: { review } });
});
