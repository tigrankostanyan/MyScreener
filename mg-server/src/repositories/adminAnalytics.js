"use strict";
const DB = require("../models");
const { escapeLikeSearch } = require("../utils/sqlEscape");
const { Op, fn, col, literal } = DB.Sequelize;
const { TestResult, Question, User, StudentGroup, Test, Group, File } = DB.models;

const DEFAULT_STUDENT_LIMIT = 500;
const MAX_STUDENT_LIMIT = 1000;
const CATEGORY_BACKFILL_BATCH = 200;

function getDailyTestStats(rangeStart) {
  return TestResult.findAll({
    attributes: [
      [literal("DATE(createdAt)"), "day"],
      [fn("COUNT", col("id")), "tests"],
      [fn("SUM", literal("CASE WHEN status = 'passed' THEN 1 ELSE 0 END")), "passes"],
    ],
    where: { createdAt: { [Op.gte]: rangeStart } },
    group: [literal("DATE(createdAt)")],
    raw: true,
  });
}

async function backfillNullQuestionCategories() {
  for (;;) {
    const rows = await Question.findAll({
      where: { category: null },
      attributes: ["id", "question"],
      limit: CATEGORY_BACKFILL_BATCH,
      raw: true,
    });
    if (!rows.length) break;
    const byCategory = new Map();
    for (const row of rows) {
      const cat = Question.deriveCategory(row.question);
      const bucket = byCategory.get(cat) || [];
      bucket.push(row.id);
      byCategory.set(cat, bucket);
    }
    for (const [cat, ids] of byCategory) {
      await Question.update({ category: cat }, { where: { id: { [Op.in]: ids } }, hooks: false });
    }
    if (rows.length < CATEGORY_BACKFILL_BATCH) break;
  }
}

async function getQuestionCategoryCounts() {
  let rows = await Question.findAll({
    attributes: ["table_name", "category", [fn("COUNT", col("id")), "count"]],
    group: ["table_name", "category"],
    raw: true,
  });

  if (rows.some((r) => r.category == null)) {
    await backfillNullQuestionCategories();
    rows = await Question.findAll({
      attributes: ["table_name", "category", [fn("COUNT", col("id")), "count"]],
      group: ["table_name", "category"],
      raw: true,
    });
  }

  let groupQuestionsCount = 0;
  let testQuestionsCount = 0;
  let hardQuestionsCount = 0;
  let signsQuestionsCount = 0;

  for (const row of rows) {
    const count = Number(row.count) || 0;
    if (row.table_name === "groups") groupQuestionsCount += count;
    if (row.table_name === "tests") testQuestionsCount += count;
    if (row.category === "intersection") hardQuestionsCount += count;
    if (row.category === "signs") signsQuestionsCount += count;
  }

  return [groupQuestionsCount, testQuestionsCount, hardQuestionsCount, signsQuestionsCount];
}

function findStudents({ groupId, search, limit } = {}) {
  const where = { role: "student" };
  if (groupId && groupId !== "all") {
    const parsedGroup = parseInt(groupId, 10);
    if (Number.isInteger(parsedGroup) && parsedGroup > 0) where.groupId = parsedGroup;
  }
  if (typeof search === "string" && search.trim()) {
    const pattern = escapeLikeSearch(search.trim());
    where[Op.or] = [
      { name: { [Op.like]: pattern } },
      { email: { [Op.like]: pattern } },
      { phone: { [Op.like]: pattern } },
    ];
  }
  const safeLimit = Math.min(
    MAX_STUDENT_LIMIT,
    Math.max(1, Number(limit) || DEFAULT_STUDENT_LIMIT),
  );
  return User.findAll({
    where,
    attributes: ["id", "name", "email", "phone", "groupId", "include_in_analytics", "createdAt"],
    include: [
      { model: StudentGroup, as: "studentGroup", attributes: ["id", "title"] },
      {
        model: File,
        as: "files",
        required: false,
        where: { name_used: "user_img" },
        attributes: ["name", "ext", "name_used"],
      },
    ],
    order: [
      ["sortControl", "ASC"],
      ["createdAt", "DESC"],
    ],
    limit: safeLimit,
  });
}

function findStudentResultAggregates(studentIds) {
  if (!studentIds.length) return Promise.resolve([]);
  return TestResult.findAll({
    where: { userId: { [Op.in]: studentIds } },
    attributes: [
      "userId",
      [fn("COUNT", col("id")), "attempts"],
      [fn("SUM", col("score")), "scoreSum"],
      [fn("SUM", fn("COALESCE", col("correct_count"), 0)), "totalCorrect"],
      [fn("SUM", fn("COALESCE", col("wrong_count"), 0)), "totalWrong"],
      [fn("SUM", literal("CASE WHEN status = 'passed' THEN 1 ELSE 0 END")), "passes"],
      [fn("MAX", col("id")), "latestId"],
      [fn("SUM", literal("CASE WHEN testId IS NOT NULL THEN 1 ELSE 0 END")), "testAttempts"],
      [fn("SUM", literal("CASE WHEN testId IS NOT NULL THEN score ELSE 0 END")), "testScoreSum"],
      [
        fn("SUM", literal("CASE WHEN testId IS NOT NULL THEN COALESCE(wrong_count, 0) ELSE 0 END")),
        "testMistakes",
      ],
      [fn("MAX", literal("CASE WHEN testId IS NOT NULL THEN id ELSE NULL END")), "latestTestId"],
      [fn("SUM", literal("CASE WHEN groupId IS NOT NULL THEN 1 ELSE 0 END")), "groupAttempts"],
      [fn("SUM", literal("CASE WHEN groupId IS NOT NULL THEN score ELSE 0 END")), "groupScoreSum"],
      [
        fn("SUM", literal("CASE WHEN groupId IS NOT NULL THEN COALESCE(wrong_count, 0) ELSE 0 END")),
        "groupMistakes",
      ],
      [fn("MAX", literal("CASE WHEN groupId IS NOT NULL THEN id ELSE NULL END")), "latestGroupId"],
    ],
    group: ["userId"],
    raw: true,
  });
}

function findResultScoresByIds(ids) {
  if (!ids.length) return Promise.resolve([]);
  return TestResult.findAll({
    where: { id: { [Op.in]: ids } },
    attributes: ["id", "score"],
    raw: true,
  });
}

function findRecentResultsForStudents(studentIds, recentCutoff) {
  if (!studentIds.length) return Promise.resolve([]);
  return TestResult.findAll({
    where: {
      userId: { [Op.in]: studentIds },
      createdAt: { [Op.gte]: recentCutoff },
    },
    include: [
      { model: Test, as: "test", attributes: ["id", "title", "number"] },
      { model: Group, as: "group", attributes: ["id", "title", "number"] },
    ],
    order: [["createdAt", "DESC"]],
  });
}

function findUserById(id) {
  return User.findByPk(id);
}

function bulkUpdateAnalyticsFlag(where, include) {
  return User.update({ include_in_analytics: include }, { where });
}

module.exports = {
  getDailyTestStats,
  getQuestionCategoryCounts,
  findStudents,
  findStudentResultAggregates,
  findResultScoresByIds,
  findRecentResultsForStudents,
  findUserById,
  bulkUpdateAnalyticsFlag,
};
