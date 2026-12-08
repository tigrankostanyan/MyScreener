"use strict";
const catchAsync = require("../utils/catchAsync");
const userService = require("../services/user");

exports.getUsers = catchAsync(async (req, res) => {
  const { users, fromCache } = await userService.getAll({ excludeRoles: ["admin"] });
  res.status(200).json({
    status: "success",
    fromCache,
    time: `${Date.now() - req.time} ms`,
    users,
  });
});

exports.reorderUsers = catchAsync(async (req, res) => {
  await userService.reorder(req.body?.userIds);
  res.status(200).json({ status: "success" });
});

exports.updateUser = catchAsync(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body, req.files);
  res.status(200).json({ status: "success", time: `${Date.now() - req.time} ms`, user, reload: true });
});

exports.updateMe = catchAsync(async (req, res) => {
  const user = await userService.updateMe(req.user.id, req.body, req.files);
  res.status(200).json({ status: "success", time: `${Date.now() - req.time} ms`, user, reload: true });
});

exports.deleteUser = catchAsync(async (req, res) => {
  await userService.deleteUser(req.params.id);
  res.status(204).end();
});

exports.bulkDeleteUsers = catchAsync(async (req, res) => {
  const result = await userService.bulkDeleteUsers(req.body?.userIds);
  res.status(200).json({
    status: "success",
    deletedIds: result.deletedIds,
    deletedCount: result.deletedCount,
  });
});

exports.deleteAvatar = catchAsync(async (req, res) => {
  await userService.deleteAvatar(req.user.id);
  res.status(200).json({ status: "success", time: `${Date.now() - req.time} ms`, reload: true });
});

exports.resetTests = catchAsync(async (req, res) => {
  await userService.resetTests(req.user.id);
  res.status(200).json({ status: "success", message: "Թեստերի արդյունքները հաջողությամբ զրոյացվեցին" });
});

exports.resetGroups = catchAsync(async (req, res) => {
  await userService.resetGroups(req.user.id);
  res.status(200).json({ status: "success", message: "Խմբերի արդյունքները հաջողությամբ զրոյացվեցին" });
});
