"use strict";
const catchAsync = require("../utils/catchAsync");
const { parsePagination } = require("../utils/pagination");
const groupService = require("../services/group");
const testService = require("../services/test");

exports.submitResult = catchAsync(async (req, res) => {
  const { groupId, answers } = req.body || {};
  const graded = await groupService.gradeGroupSubmission(groupId, answers);
  const time_spent = await groupService.consumeAttemptDuration(req.user.id, groupId);
  const result = await testService.saveResult(req.user.id, {
    groupId,
    ...graded,
    time_spent,
  });
  res.status(201).json({ status: "success", saved: true, result });
});

exports.saveProgress = catchAsync(async (req, res) => {
  await groupService.saveProgress(req.user.id, req.params.id, req.body?.answers);
  res.status(200).json({ status: "success" });
});

exports.getProgress = catchAsync(async (req, res) => {
  const answers = await groupService.getProgress(req.user.id, req.params.id);
  res.status(200).json({ status: "success", answers });
});

exports.resetResults = catchAsync(async (req, res) => {
  await testService.deleteGroupResults(req.user.id, req.params.id);
  res.status(200).json({ status: "success", message: "Results reset successfully" });
});

exports.getGroups = catchAsync(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const result = await groupService.listPaged(page, limit);
  const groups = result?.groups || [];
  const total = typeof result?.total === "number" ? result.total : 0;
  res.status(200).json({
    data: groups,
    meta: {
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 0,
      totalCount: total,
      fromCache: Boolean(result?.fromCache),
    },
  });
});

exports.getGroupMetadata = catchAsync(async (req, res) => {
  const groups = await groupService.listAllMetadata();
  res.status(200).json({ data: groups });
});

exports.getGroup = catchAsync(async (req, res) => {
  const isAdmin = req.user?.role === "admin";
  const group = await groupService.getById(req.params.id);
  const payload = isAdmin ? group : groupService.stripAnswers(group);
  if (!isAdmin && req.user?.id) {
    await groupService.recordAttemptStart(req.user.id, req.params.id);
  }
  res.status(200).json({ status: "success", time: `${Date.now() - req.time} ms`, group: payload });
});

exports.getGroupQuestions = catchAsync(async (req, res) => {
  const { page, limit } = parsePagination(req.query, { defaultLimit: 20, maxLimit: 300 });
  const isAdmin = req.user?.role === "admin";
  const { total, questions } = await groupService.getQuestions(req.params.id, page, limit, !isAdmin);
  if (!isAdmin && req.user?.id) {
    await groupService.recordAttemptStart(req.user.id, req.params.id);
  }
  res.status(200).json({ status: "success", data: { total, questions } });
});

exports.checkGroupAnswers = catchAsync(async (req, res) => {
  const { results } = await groupService.checkAnswers(req.params.id, req.body?.answers);
  res.status(200).json({ status: "success", results });
});

exports.addGroup = catchAsync(async (req, res) => {
  const group = await groupService.create(req.body);
  res.status(201).json({ status: "success", time: `${Date.now() - req.time} ms`, group });
});

exports.updateGroup = catchAsync(async (req, res) => {
  const group = await groupService.update(req.params.id, req.body);
  res.status(200).json({ status: "success", time: `${Date.now() - req.time} ms`, group });
});

exports.reorderGroups = catchAsync(async (req, res) => {
  await groupService.reorder(req.body?.groupIds);
  res.status(200).json({ status: "success" });
});

exports.deleteGroup = catchAsync(async (req, res) => {
  await groupService.remove(req.params.id);
  res.status(204).end();
});
