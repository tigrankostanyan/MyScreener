"use strict";
const catchAsync = require("../utils/catchAsync");
const { parsePagination } = require("../utils/pagination");
const studentGroupService = require("../services/studentGroup");

exports.getStudentGroups = catchAsync(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const result = await studentGroupService.listPaged(page, limit);
  const groups = result?.groups || [];
  const total = typeof result?.total === "number" ? result.total : 0;
  res.status(200).json({
    data: groups,
    meta: { page, limit, totalPages: Math.ceil(total / limit), totalCount: total },
  });
});

exports.getStudentGroup = catchAsync(async (req, res) => {
  const group = await studentGroupService.getById(req.params.id);
  res.status(200).json({ status: "success", group });
});

exports.createStudentGroup = catchAsync(async (req, res) => {
  const group = await studentGroupService.create(req.body);
  res.status(201).json({ status: "success", group });
});

exports.updateStudentGroup = catchAsync(async (req, res) => {
  const group = await studentGroupService.update(req.params.id, req.body);
  res.status(200).json({ status: "success", group });
});

exports.deleteStudentGroup = catchAsync(async (req, res) => {
  await studentGroupService.remove(req.params.id);
  res.status(200).json({ status: "success", message: "Student group deleted" });
});

exports.getGroupStudents = catchAsync(async (req, res) => {
  const { students, allStudents } = await studentGroupService.getStudents(req.params.id);
  res.status(200).json({ status: "success", students, allStudents });
});

exports.setGroupStudents = catchAsync(async (req, res) => {
  await studentGroupService.setStudents(req.params.id, req.body?.studentIds);
  res.status(200).json({ status: "success" });
});

exports.reorderStudentGroups = catchAsync(async (req, res) => {
  await studentGroupService.reorder(req.body?.groupIds);
  res.status(200).json({ status: "success" });
});
