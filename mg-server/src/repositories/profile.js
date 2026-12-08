"use strict";
const DB = require("../models");
const { TestResult, GroupProgress, Group, Test, Question, Review } = DB.models;
const { fn, col, literal, Op } = DB.Sequelize;

function getResultStats(userId) {
  return TestResult.findOne({
    where: { userId },
    attributes: [
      [fn("COUNT", col("id")), "totalTests"],
      [fn("SUM", literal("CASE WHEN status = 'passed' THEN 1 ELSE 0 END")), "passedTests"],
      [fn("AVG", col("score")), "avgScore"],
    ],
    raw: true,
  });
}

function getLatestTestResultIds(userId) {
  return TestResult.findAll({
    where: { userId, testId: { [Op.ne]: null } },
    attributes: [
      "testId",
      [fn("MAX", col("id")), "latestId"],
      [fn("COUNT", col("id")), "attempts"],
    ],
    group: ["testId"],
    raw: true,
  });
}

function findResultsByIds(ids) {
  return TestResult.findAll({
    where: { id: { [Op.in]: ids } },
    include: [
      { model: Test, as: "test", attributes: ["id", "title", "number"] },
      { model: Group, as: "group", attributes: ["id", "title", "number"] },
    ],
    order: [["createdAt", "DESC"]],
  });
}

function findWrongResults(userId) {
  return TestResult.findAll({
    where: { userId, wrong_count: { [Op.gt]: 0 } },
    include: [{ model: Test, as: "test", attributes: ["id", "title", "number"] }],
    order: [["createdAt", "DESC"]],
  });
}

// Single GROUP BY query replaces N+1 per-result question lookups.
function countQuestionsByTestIds(testIds) {
  if (!testIds.length) return Promise.resolve([]);
  return Question.findAll({
    where: { row_id: { [Op.in]: testIds }, table_name: "tests" },
    attributes: ["row_id", [fn("COUNT", col("id")), "count"]],
    group: ["row_id"],
    raw: true,
  });
}

function findGroupProgress(userId) {
  return GroupProgress.findAll({
    where: { userId },
    include: [{ model: Group, as: "group", attributes: ["id", "title", "number", "text"] }],
  });
}

function findLatestReview(userId) {
  return Review.findOne({ where: { user_id: userId }, order: [["date", "DESC"]] });
}

function findAllGroupsWithQuestionCount() {
  return Group.findAll({
    attributes: [
      "id",
      "title",
      "number",
      "text",
      "sortControl",
      [
        DB.Sequelize.literal(
          '(SELECT COUNT(*) FROM questions WHERE questions.row_id = groups.id AND questions.table_name = "groups")',
        ),
        "questionCount",
      ],
    ],
    order: [["sortControl", "ASC"], ["id", "ASC"]],
  });
}

module.exports = {
  getResultStats,
  getLatestTestResultIds,
  findResultsByIds,
  findWrongResults,
  countQuestionsByTestIds,
  findGroupProgress,
  findLatestReview,
  findAllGroupsWithQuestionCount,
};
