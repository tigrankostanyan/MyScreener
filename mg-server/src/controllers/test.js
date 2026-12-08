"use strict";
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { parsePagination } = require("../utils/pagination");
const testService = require("../services/test");

exports.getTests = catchAsync(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const tests = await testService.listMetadataCached(page, limit);
  res.status(200).json({ tests });
});

exports.submitResult = catchAsync(async (req, res) => {
  const { testId, answers } = req.body || {};
  if (!testId || !answers || typeof answers !== "object") {
    throw new AppError("testId and answers are required", 400);
  }
  const frozen = await testService.consumeFrozenResult(req.user.id, testId);
  let payload;
  if (frozen) {
    payload = {
      testId,
      score: frozen.score,
      correct_count: frozen.correct_count,
      wrong_count: frozen.wrong_count,
      time_spent: frozen.time_spent,
      status: frozen.score >= 80 ? "passed" : "failed",
    };
  } else {
    const graded = await testService.gradeAnswers(testId, answers);
    const time_spent = await testService.consumeAttemptDuration(req.user.id, testId);
    payload = {
      testId,
      score: graded.score,
      correct_count: graded.correctCount,
      wrong_count: graded.wrongCount,
      time_spent,
      status: graded.passed ? "passed" : "failed",
    };
  }
  const result = await testService.saveResult(req.user.id, payload);
  res.status(201).json({ status: "success", saved: true, result });
});

exports.checkAnswers = catchAsync(async (req, res) => {
  const graded = await testService.gradeAnswers(req.params.id, req.body?.answers);
  await testService.freezeCheckResult(req.user.id, req.params.id, graded);
  res.status(200).json({ status: "success", results: graded.results });
});

exports.getTest = catchAsync(async (req, res) => {
  const isAdmin = req.user?.role === "admin";
  const { payload, fromCache } = await testService.getByIdCached(req.params.id, isAdmin);
  if (!isAdmin && req.user?.id) {
    await testService.recordAttemptStart(req.user.id, req.params.id);
  }
  res.status(200).json({
    status: "success",
    time: fromCache ? "0 ms" : `${Date.now() - req.time} ms`,
    test: payload,
  });
});

exports.addTest = catchAsync(async (req, res) => {
  const test = await testService.create(req.body);
  res.status(201).json({ status: "success", time: `${Date.now() - req.time} ms`, test });
});

exports.updateTest = catchAsync(async (req, res) => {
  const test = await testService.update(req.params.id, req.body);
  res.status(200).json({ status: "success", time: `${Date.now() - req.time} ms`, test });
});

exports.deleteTest = catchAsync(async (req, res) => {
  await testService.remove(req.params.id);
  res.status(204).end();
});
