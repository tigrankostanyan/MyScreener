"use strict";
const catchAsync = require("../utils/catchAsync");
const questionService = require("../services/question");

module.exports = {
  addQuestion: catchAsync(async (req, res) => {
    const question = await questionService.add(req.body, req.files);
    res.status(201).json({ status: "success", time: `${Date.now() - req.time} ms`, question });
  }),
  getQuestions: catchAsync(async (req, res) => {
    const { questions } = await questionService.listNormalized();
    res.status(200).json({ status: "success", time: `${Date.now() - req.time}ms`, questions });
  }),
  getQuestion: catchAsync(async (req, res) => {
    const question = await questionService.getById(req.params.id);
    res.status(200).json({ status: "success", time: `${Date.now() - req.time} ms`, question });
  }),
  updateQuestion: catchAsync(async (req, res) => {
    const question = await questionService.update(req.params.id, req.body, req.files);
    res.status(200).json({ status: "success", time: `${Date.now() - req.time} ms`, question });
  }),
  deleteQuestion: catchAsync(async (req, res) => {
    await questionService.remove(req.params.id);
    res.status(200).json({ status: "success", message: "Հաջողությամբ ջնջվեց!" });
  }),
  deleteQuestionImage: catchAsync(async (req, res) => {
    await questionService.deleteImage(req.params.id);
    res.status(200).json({ status: "success", message: "Նկարը հաջողությամբ ջնջվեց" });
  }),
  reorderQuestions: catchAsync(async (req, res) => {
    const { tableName, rowId, questionIds } = req.body;
    await questionService.reorder(tableName, rowId, questionIds);
    res.status(200).json({ status: "success", message: "Հարցերի հերթականությունը պահպանվեց" });
  }),
};
