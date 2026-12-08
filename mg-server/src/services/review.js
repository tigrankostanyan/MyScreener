"use strict";
const AppError = require("../utils/appError");
const cache = require("../utils/cache");
const { REVIEWS_ALL_KEY } = require("../constants/cache");
const repo = require("../repositories/review");

function parseValidRating(raw) {
  const num = parseInt(raw, 10);
  if (!Number.isInteger(num) || num < 1 || num > 5) {
    throw new AppError("Գնահատականը պետք է լինի 1-ից 5 միջակայքում", 400);
  }
  return num;
}

const MAX_COMMENT_LENGTH = 1000;
const ALLOWED_TYPES = new Set(["Շրջանավարտ", "Ուսանող", "Ծնող"]);
const DEFAULT_LIMIT = 20;

function parseType(raw) {
  const t = typeof raw === "string" ? raw.trim() : "";
  return ALLOWED_TYPES.has(t) ? t : null;
}

function parseComment(raw) {
  const comment = String(raw || "").trim();
  if (comment.length > MAX_COMMENT_LENGTH) {
    throw new AppError(`Մեկնաբանությունը չպետք է գերազանցի ${MAX_COMMENT_LENGTH} նիշը`, 400);
  }
  return comment;
}

async function addReview(user, body) {
  const rating = parseValidRating(body?.rating);
  const comment = parseComment(body?.comment);
  if (!comment) throw new AppError("Մեկնաբանության տեքստը պարտադիր է", 400);

  const existing = await repo.findByUserId(user.id);
  if (existing) throw new AppError("Դուք արդեն մեկնաբանություն թողել եք", 400);

  let review;
  try {
    review = await repo.create({
      user_id: user.id,
      name: user.name,
      rating,
      comment,
      type: parseType(body?.type),
    });
  } catch (err) {
    if (err?.name === "SequelizeUniqueConstraintError") {
      throw new AppError("Դուք արդեն մեկնաբանություն թողել եք", 400);
    }
    throw err;
  }
  await cache.del(REVIEWS_ALL_KEY);
  return review;
}

async function listReviews({ page = 1, limit = DEFAULT_LIMIT } = {}) {
  // Only the default first page is cached; other pages are bounded DB reads.
  const cacheable = page === 1 && limit === DEFAULT_LIMIT;
  if (cacheable) {
    const cached = await cache.get(REVIEWS_ALL_KEY);
    if (cached) return { ...cached, fromCache: true };
  }
  const [total, reviews] = await Promise.all([
    repo.count(),
    repo.findAllWithUsers({ limit, offset: (page - 1) * limit }),
  ]);
  const result = { reviews, total, page, limit };
  if (cacheable) await cache.set(REVIEWS_ALL_KEY, result, 60);
  return { ...result, fromCache: false };
}

async function updateReview(id, userId, body) {
  const review = await repo.findById(id);
  if (!review) throw new AppError("Not found", 404);
  if (review.user_id !== userId) throw new AppError("Forbidden", 403);

  const payload = {};
  if (body?.rating !== undefined) payload.rating = parseValidRating(body.rating);
  if (body?.comment !== undefined) {
    const trimmed = parseComment(body.comment);
    if (!trimmed) throw new AppError("Մեկնաբանության տեքստը պարտադիր է", 400);
    payload.comment = trimmed;
  }

  await repo.update(review, payload);
  await cache.del(REVIEWS_ALL_KEY);
  return review;
}

module.exports = { addReview, listReviews, updateReview };
