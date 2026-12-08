"use strict";
const { Op } = require("sequelize");
const AppError = require("../utils/appError");
const cache = require("../utils/cache");
const {
  USERS_ALL_KEY,
  DASHBOARD_ANALYTICS_KEY,
  DASHBOARD_ANALYTICS_TTL,
} = require("../constants/cache");
const repo = require("../repositories/adminAnalytics");

function computeGrowthFromStats(count, sum, latestScore) {
  if (count <= 1 || latestScore == null) return 0;
  const avgPrev = (sum - latestScore) / (count - 1);
  return Number((latestScore - avgPrev).toFixed(1));
}

async function getDashboardAnalytics() {
  const cached = await cache.get(DASHBOARD_ANALYTICS_KEY);
  if (cached) return cached;

  const now = new Date();
  const rangeStart = new Date(now);
  rangeStart.setDate(rangeStart.getDate() - 6);
  rangeStart.setHours(0, 0, 0, 0);

  const [aggregated, [groupQuestionsCount, testQuestionsCount, hardQuestionsCount, signsQuestionsCount]] =
    await Promise.all([repo.getDailyTestStats(rangeStart), repo.getQuestionCategoryCounts()]);

  const byDay = new Map();
  for (const row of aggregated) {
    const key =
      typeof row.day === "string" ? row.day.slice(0, 10) : new Date(row.day).toISOString().slice(0, 10);
    byDay.set(key, { tests: Number(row.tests), passes: Number(row.passes) });
  }

  const activityData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const bucket = byDay.get(`${d.getFullYear()}-${mm}-${dd}`) || { tests: 0, passes: 0 };
    activityData.push({ date: `${dd}.${mm}`, tests: bucket.tests, passes: bucket.passes });
  }

  const categoryData = [
    { name: "Տեսական Խմբեր", value: groupQuestionsCount, color: "#6366F1" },
    { name: "Թեստեր", value: testQuestionsCount, color: "#10B981" },
    { name: "Բարդ Հարցեր", value: hardQuestionsCount, color: "#F59E0B" },
    { name: "Նշաններ & Գծանշում", value: signsQuestionsCount, color: "#EC4899" },
  ];

  const payload = { activityData, categoryData };
  await cache.set(DASHBOARD_ANALYTICS_KEY, payload, DASHBOARD_ANALYTICS_TTL);
  return payload;
}

function buildStudentRecord(s) {
  const file = s.files?.[0] || null;
  const cleanExt = file?.ext ? (file.ext.startsWith(".") ? file.ext.slice(1) : file.ext) : "";
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    phone: s.phone,
    avatar: file ? `/images/users/large/${file.name}.${cleanExt}` : null,
    groupId: s.groupId,
    groupTitle: s.studentGroup ? s.studentGroup.title : null,
    include_in_analytics: s.include_in_analytics !== false,
    attempts: 0,
    scores: [],
    testScores: [],
    groupScores: [],
    latestScore: 0,
    avgScore: 0,
    growth: 0,
    testGrowth: 0,
    groupGrowth: 0,
    status: "stagnant",
    totalCorrect: 0,
    totalWrong: 0,
    testAttempts: 0,
    groupAttempts: 0,
    recentResults: [],
  };
}

async function getStudentAnalytics({ groupId, search, status, limit } = {}) {
  const students = await repo.findStudents({ groupId, search, limit });
  const studentIds = students.map((s) => s.id);
  const recentCutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [aggregates, recentResults] = await Promise.all([
    repo.findStudentResultAggregates(studentIds),
    repo.findRecentResultsForStudents(studentIds, recentCutoff),
  ]);

  const latestIds = [];
  for (const row of aggregates) {
    if (row.latestId) latestIds.push(Number(row.latestId));
    if (row.latestTestId) latestIds.push(Number(row.latestTestId));
    if (row.latestGroupId) latestIds.push(Number(row.latestGroupId));
  }
  const latestRows = await repo.findResultScoresByIds(Array.from(new Set(latestIds)));
  const scoreByResultId = new Map(latestRows.map((r) => [Number(r.id), Number(r.score) || 0]));

  // Map preserves SQL ORDER BY sortControl ASC, createdAt DESC (plain objects reorder integer keys).
  const studentMap = new Map(students.map((s) => [s.id, buildStudentRecord(s)]));
  const studentAggregates = new Map();

  for (const row of aggregates) {
    const s = studentMap.get(Number(row.userId));
    if (!s) continue;
    const attempts = Number(row.attempts) || 0;
    const scoreSum = Number(row.scoreSum) || 0;
    const testAttempts = Number(row.testAttempts) || 0;
    const testScoreSum = Number(row.testScoreSum) || 0;
    const groupAttempts = Number(row.groupAttempts) || 0;
    const groupScoreSum = Number(row.groupScoreSum) || 0;

    const latestScore = row.latestId ? (scoreByResultId.get(Number(row.latestId)) ?? 0) : 0;
    const latestTestScore = row.latestTestId ? scoreByResultId.get(Number(row.latestTestId)) : null;
    const latestGroupScore = row.latestGroupId ? scoreByResultId.get(Number(row.latestGroupId)) : null;

    s.attempts = attempts;
    s.totalCorrect = Number(row.totalCorrect) || 0;
    s.totalWrong = Number(row.totalWrong) || 0;
    s.testAttempts = testAttempts;
    s.groupAttempts = groupAttempts;
    s.latestScore = latestScore;
    s.avgScore = attempts > 0 ? Math.round(scoreSum / attempts) : 0;
    s.growth = computeGrowthFromStats(attempts, scoreSum, latestScore);
    s.testGrowth = computeGrowthFromStats(testAttempts, testScoreSum, latestTestScore);
    s.groupGrowth = computeGrowthFromStats(groupAttempts, groupScoreSum, latestGroupScore);

    if (s.latestScore < 50 || (s.attempts > 2 && s.growth < -5)) s.status = "risk";
    else if (s.growth > 3 || (s.latestScore >= 80 && s.growth >= 0)) s.status = "improving";
    else s.status = "stagnant";

    studentAggregates.set(s.id, {
      scoreSum,
      passes: Number(row.passes) || 0,
      testMistakes: Number(row.testMistakes) || 0,
      groupMistakes: Number(row.groupMistakes) || 0,
    });
  }

  for (const r of recentResults) {
    const s = studentMap.get(r.userId);
    if (!s) continue;
    s.recentResults.push({
      id: r.id,
      testId: r.testId,
      groupId: r.groupId,
      title: r.test
        ? r.test.title || `Թեստ ${r.test.number}`
        : r.group
          ? r.group.title || `Խումբ ${r.group.number}`
          : "Թեստ",
      type: r.testId ? "test" : "group",
      score: r.score,
      correct_count: r.correct_count,
      wrong_count: r.wrong_count,
      time_spent: r.time_spent,
      status: r.status,
      date: r.createdAt,
    });
  }

  let studentList = Array.from(studentMap.values());
  if (status && status !== "all") {
    studentList = studentList.filter((s) => s.status === status);
  }

  const activeStudents = studentList.filter((s) => s.include_in_analytics);
  const agg = {
    totalAttempts: 0,
    totalScoreSum: 0,
    totalMistakes: 0,
    totalPasses: 0,
    testAttempts: 0,
    testGrowthSum: 0,
    testGrowthCount: 0,
    testMistakes: 0,
    groupAttempts: 0,
    groupGrowthSum: 0,
    groupGrowthCount: 0,
    groupMistakes: 0,
  };

  for (const s of activeStudents) {
    const extra = studentAggregates.get(s.id);
    agg.totalAttempts += s.attempts;
    agg.totalMistakes += s.totalWrong;
    agg.testAttempts += s.testAttempts;
    agg.groupAttempts += s.groupAttempts;
    if (extra) {
      agg.totalScoreSum += extra.scoreSum;
      agg.totalPasses += extra.passes;
      agg.testMistakes += extra.testMistakes;
      agg.groupMistakes += extra.groupMistakes;
    }
    if (s.testAttempts > 1) {
      agg.testGrowthSum += s.testGrowth;
      agg.testGrowthCount++;
    }
    if (s.groupAttempts > 1) {
      agg.groupGrowthSum += s.groupGrowth;
      agg.groupGrowthCount++;
    }
  }

  const summary = {
    tests: {
      count: agg.testAttempts,
      avgGrowth: agg.testGrowthCount ? Number((agg.testGrowthSum / agg.testGrowthCount).toFixed(1)) : 0,
      mistakes: agg.testMistakes,
    },
    groups: {
      count: agg.groupAttempts,
      avgGrowth: agg.groupGrowthCount ? Number((agg.groupGrowthSum / agg.groupGrowthCount).toFixed(1)) : 0,
      mistakes: agg.groupMistakes,
    },
    overall: {
      attempts: agg.totalAttempts,
      avgScore: agg.totalAttempts ? Math.round(agg.totalScoreSum / agg.totalAttempts) : 0,
      mistakes: agg.totalMistakes,
      passRate: agg.totalAttempts ? Math.round((agg.totalPasses / agg.totalAttempts) * 100) : 0,
    },
    counts: {
      total: studentList.length,
      active: activeStudents.length,
      improving: activeStudents.filter((s) => s.status === "improving").length,
      risk: activeStudents.filter((s) => s.status === "risk").length,
      stagnant: activeStudents.filter((s) => s.status === "stagnant").length,
    },
  };

  return { students: studentList, summary };
}

async function toggleStudentAnalytics(id, include) {
  const user = await repo.findUserById(id);
  if (!user) throw new AppError("Ուսանողը չի գտնվել", 404);
  user.include_in_analytics = typeof include === "boolean" ? include : !user.include_in_analytics;
  await user.save();
  await cache.del(USERS_ALL_KEY).catch(() => {});
  return { id: user.id, include_in_analytics: user.include_in_analytics };
}

async function bulkToggleStudentAnalytics({ include, groupId, userIds } = {}) {
  const where = { role: "student" };
  if (groupId && groupId !== "all") where.groupId = parseInt(groupId, 10);
  if (Array.isArray(userIds) && userIds.length > 0) where.id = { [Op.in]: userIds };
  const targetValue = typeof include === "boolean" ? include : false;
  await repo.bulkUpdateAnalyticsFlag(where, targetValue);
  await cache.del(USERS_ALL_KEY).catch(() => {});
  return targetValue;
}

module.exports = {
  getDashboardAnalytics,
  getStudentAnalytics,
  toggleStudentAnalytics,
  bulkToggleStudentAnalytics,
};
