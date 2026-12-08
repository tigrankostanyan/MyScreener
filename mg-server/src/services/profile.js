"use strict";
const repo = require("../repositories/profile");

function formatResult(r, attempts = 1) {
  return {
    id: r.id,
    testId: r.testId,
    groupId: r.groupId,
    testTitle: r.test?.title || "Անհայտ թեստ",
    groupTitle: r.group?.title || null,
    score: r.score,
    correctCount: r.correct_count,
    wrongCount: r.wrong_count,
    timeSpent: r.time_spent,
    status: r.status,
    attempts,
    createdAt: r.createdAt,
  };
}

async function getLatestResultsPerTest(userId) {
  const grouped = await repo.getLatestTestResultIds(userId);
  if (grouped.length === 0) return [];
  const latestIds = grouped.map((g) => Number(g.latestId)).filter(Number.isFinite);
  const attemptsById = new Map(
    grouped.map((g) => [Number(g.latestId), Number(g.attempts) || 1]),
  );
  const rows = await repo.findResultsByIds(latestIds);
  return rows.map((r) => formatResult(r, attemptsById.get(r.id) || 1));
}

async function getProfile(user) {
  const userId = user.id;
  const [statsRow, latestResults, progressRows, allGroups, feedback] = await Promise.all([
    repo.getResultStats(userId),
    getLatestResultsPerTest(userId),
    repo.findGroupProgress(userId),
    repo.findAllGroupsWithQuestionCount(),
    repo.findLatestReview(userId),
  ]);

  const totalTests = Number(statsRow?.totalTests) || 0;
  const passedTests = Number(statsRow?.passedTests) || 0;
  const avgScore = totalTests > 0 ? Math.round(Number(statsRow?.avgScore) || 0) : 0;

  const questionCountByGroup = new Map(
    allGroups.map((g) => [g.id, parseInt(g.get("questionCount") || 0, 10)]),
  );
  const completedRows = progressRows.filter(
    (p) => Object.keys(typeof p.answers === "object" && p.answers ? p.answers : {}).length > 0,
  );
  const totalGroups = allGroups.length;
  const completedGroups = completedRows.length;
  const progressPercent = totalGroups > 0 ? Math.round((completedGroups / totalGroups) * 100) : 0;

  const completedTopics = completedRows.map((p) => {
    const groupId = p.group?.id;
    const answeredCount = Object.keys(typeof p.answers === "object" && p.answers ? p.answers : {}).length;
    return {
      groupId,
      title: p.group?.title || "Անհայտ խումբ",
      number: p.group?.number ?? null,
      text: p.group?.text || null,
      answeredCount,
      totalQuestions: questionCountByGroup.get(groupId) || answeredCount,
    };
  });

  return {
    user,
    stats: {
      totalTests,
      passedTests,
      failedTests: totalTests - passedTests,
      avgScore,
      progressPercent,
      totalGroups,
      completedGroups,
    },
    results: latestResults,
    wrongAnswers: latestResults.filter((r) => r.wrongCount > 0),
    completedTopics,
    feedback: feedback
      ? {
          id: feedback.id,
          rating: feedback.rating,
          name: feedback.name,
          type: feedback.type,
          comment: feedback.comment,
          date: feedback.date,
        }
      : null,
  };
}

async function getWrongAnswers(userId) {
  const results = await repo.findWrongResults(userId);
  const testIds = [...new Set(results.map((r) => r.testId).filter(Boolean))];
  const counts = await repo.countQuestionsByTestIds(testIds);
  const countMap = new Map(counts.map((c) => [Number(c.row_id), Number(c.count) || 0]));

  return results
    .filter((r) => Boolean(r.testId))
    .map((r) => ({
      resultId: r.id,
      testId: r.testId,
      testTitle: r.test?.title,
      wrongCount: r.wrong_count,
      correctCount: r.correct_count,
      score: r.score,
      date: r.createdAt,
      questionCount: countMap.get(Number(r.testId)) || 0,
    }));
}

async function getProgress(userId) {
  const [progressRows, groups] = await Promise.all([
    repo.findGroupProgress(userId),
    repo.findAllGroupsWithQuestionCount(),
  ]);
  const progressByGroup = new Map(progressRows.map((p) => [p.groupId, p]));

  const progressData = groups.map((g) => {
    const prog = progressByGroup.get(g.id);
    const answers = prog && typeof prog.answers === "object" && prog.answers ? prog.answers : {};
    const answeredCount = Object.keys(answers).length;
    return {
      groupId: g.id,
      title: g.title,
      number: g.number,
      text: g.text || null,
      answeredCount,
      totalQuestions: parseInt(g.get("questionCount") || 0, 10),
      hasProgress: answeredCount > 0,
      updatedAt: prog?.updatedAt || null,
    };
  });

  const completedGroups = progressData.filter((g) => g.hasProgress).length;
  const totalGroups = groups.length;
  return {
    progressPercent: totalGroups > 0 ? Math.round((completedGroups / totalGroups) * 100) : 0,
    completedGroups,
    totalGroups,
    groups: progressData,
  };
}

module.exports = {
  getProfile,
  getLatestResultsPerTest,
  getWrongAnswers,
  getProgress,
};
