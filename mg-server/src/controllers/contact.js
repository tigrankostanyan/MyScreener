"use strict";
const catchAsync = require("../utils/catchAsync");
const contactService = require("../services/contact");

exports.getContacts = catchAsync(async (req, res) => {
  const { contact, fromCache } = await contactService.getContacts();
  res.status(200).json({
    status: "success",
    fromCache,
    time: `${Date.now() - req.time} ms`,
    contact,
  });
});

exports.updateContacts = catchAsync(async (req, res) => {
  const { contact, status, message } = await contactService.updateContacts(req.body);
  res.status(status).json({
    status: "success",
    time: `${Date.now() - req.time} ms`,
    message,
    contact,
  });
});

exports.createMessage = catchAsync(async (req, res) => {
  const item = await contactService.createMessage(req.body);
  res.status(201).json({ status: "success", item, time: `${Date.now() - req.time} ms` });
});

exports.getMessages = catchAsync(async (req, res) => {
  const items = await contactService.getMessages(req.query.limit);
  res.status(200).json({ status: "success", items, time: `${Date.now() - req.time} ms` });
});

exports.deleteMessage = catchAsync(async (req, res) => {
  await contactService.deleteMessage(req.params.id);
  res.status(204).end();
});

exports.subscribe = catchAsync(async (req, res) => {
  await contactService.subscribe(req.body?.email);
  res.status(200).json({
    status: "success",
    message: "Շնորհակալություն բաժանորդագրության համար։ Ստուգեք ձեր էլ․ փոստը։",
  });
});
