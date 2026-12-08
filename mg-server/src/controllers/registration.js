"use strict";
const catchAsync = require("../utils/catchAsync");
const registrationService = require("../services/registration");

exports.createRegistration = catchAsync(async (req, res) => {
  const registerCourse = await registrationService.create(req.body);
  res.status(201).json({
    status: "success",
    registerCourse,
    time: `${Date.now() - req.time} ms`,
  });
});

exports.getRegistration = catchAsync(async (req, res) => {
  const registrations = await registrationService.list(req.query.limit);
  res.status(200).json({
    status: "success",
    time: `${Date.now() - req.time} ms`,
    registrations,
  });
});

exports.updateRegistration = catchAsync(async (req, res) => {
  const registration = await registrationService.update(req.params.id, req.body);
  res.status(200).json({
    status: "success",
    time: `${Date.now() - req.time} ms`,
    registration,
  });
});

exports.deleteRegistration = catchAsync(async (req, res) => {
  await registrationService.remove(req.params.id);
  res.status(200).json({ message: "Registration deleted successfully!" });
});
