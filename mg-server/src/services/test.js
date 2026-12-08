"use strict";
const cache = require("../utils/cache");
const redis = require("../utils/redisClient");
const metrics = require("../utils/metrics");
const AppError = require("../utils/appError");
const { runInTransaction } = require("../utils/transaction");
const repo = require("../repositories/test");
const {
  TESTS_PAGE_PREFIX,
  TESTS_ALL_METADATA_KEY,
  DASHBOARD_ANALYTICS_KEY,
} = require("../constants/cache");

const PASS_THRESHOLD_PERCENT = 80;
const MAX_RESULT_QUESTIONS = 100;
const MAX_RESULT_SECONDS = 4 * 60 * 60;
const ATTEMPT_KEY_PREFIX = "test-attempt:";
const GRADED_KEY_PREFIX = "test-graded:";
const FROZEN_GRADE_TTL_SECONDS = 900;

function pickTestPayload(body = {}, { partial = false } = {}) {
  const payload = {};
  if (body.title !== undefined) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title || title.length > 255) {
      throw new AppError("Invalid test title", 400);
    }
    payload.title = title;
  } else if (!partial) {
    throw new AppError("Test title is required", 400);
  }
  if (body.number !== undefined) {
    const num = Number(body.number);
    if (!Number.isInteger(num) || num < 0) {
      throw new AppError("Invalid test number", 400);
    }
    payload.number = num;
  }
  if (body.slug !== undefined) {
    if (typeof body.slug !== "string" || body.slug.length > 255) {
      throw new AppError("Invalid test slug", 400);
    }
    payload.slug = body.slug.trim();
  }
  return payload;
}

async function listPaged(page = 1, limit = 20) {
  const key = `${TESTS_PAGE_PREFIX}:page=${page}:limit=${limit}`;
  const cached = await cache.get(key);
  if (cached) return { tests: cached, fromCache: true };
  const rows = await repo.findAllPaged({ limit, offset: (page - 1) * limit });
  const tests = rows.map((r) => r.get({ plain: true }));
  await cache.set(key, tests, 20);
  return { tests, fromCache: false };
}

async function listMetadata(page = 1, limit = 20) {
  const rows = await repo.findAllMetadata({ limit, offset: (page - 1) * limit });
  return rows.map((r) => {
    const plain = r.get({ plain: true });
    return {
      id: plain.id,
      title: plain.title,
      number: plain.number,
      slug: plain.slug,
      questionCount: parseInt(plain.questionCount || 0, 10),
      timeLimit: 20,
    };
  });
}

async function listMetadataCached(page = 1, limit = 20) {
  let version = "1";
  try {
    const stored = await redis.get("tests:version");
    if (stored) {
      version = String(stored);
    } else {
      await redis.set("tests:version", "1");
    }
  } catch {
    // Fall back to uncached MySQL when Redis is unavailable.
  }
  const cacheKey = `tests:list:v${version}:p${page}:l${limit}`;
  const cached = await cache.get(cacheKey);
  if (cached) {
    metrics.trackCache(true);
    return cached;
  }
  metrics.trackCache(false);
  // Out-of-range pages return empty without scanning or caching.
  if (page > 1) {
    const totalKey = `tests:count:v${version}`;
    let total = await cache.get(totalKey);
    if (typeof total !== "number") {
      total = await repo.countAll();
      await cache.set(totalKey, total, 60);
    }
    if ((page - 1) * limit >= total) return [];
  }
  const tests = await listMetadata(page, limit);
  if (tests.length > 0) await cache.set(cacheKey, tests, 300);
  return tests;
}

async function listAllMetadata() {
  const cached = await cache.get(TESTS_ALL_METADATA_KEY);
  if (cached) return cached;
  const rows = await repo.findAllMetadataAll();
  const tests = rows.map((r) => {
    const plain = r.get({ plain: true });
    return {
      id: plain.id,
      title: plain.title,
      number: plain.number,
      questionCount: parseInt(plain.questionCount || 0, 10),
      createdAt: plain.createdAt,
      updatedAt: plain.updatedAt,
      timeLimit: 20,
    };
  });
  await cache.set(TESTS_ALL_METADATA_KEY, tests, 3600);
  return tests;
}

function listAdmin() {
  return repo.findAllAdmin();
}

async function getById(id) {
  const test = await repo.findById(id);
  if (!test) throw new AppError("Թեստը չի գտնվել", 404);
  if (test.questions?.length > 0) {
    const hasNumbers = test.questions.every((q) => (Number(q.number) || 0) > 0);
    if (!hasNumbers) {
      test.questions.sort((a, b) => a.id - b.id);
      test.questions.forEach((q, idx) => { q.number = idx + 1; });
    }
  }
  return test;
}

function stripAnswers(test) {
  if (!test || !Array.isArray(test.questions)) return test;
  const base = typeof test.get === "function" ? test.get({ plain: true }) : test;
  return {
    ...base,
    questions: test.questions.map((q) => {
      const data = typeof q.get === "function" ? q.get({ plain: true }) : q;
      const { correctAnswerIndex, explanation, ...rest } = data;
      return rest;
    }),
  };
}

async function getByIdCached(id, isAdmin = false) {
  const cacheKey = `test:${id}:v1:${isAdmin ? "admin" : "public"}`;
  const cached = await cache.get(cacheKey);
  if (cached) {
    metrics.trackCache(true);
    return { payload: cached, fromCache: true };
  }
  metrics.trackCache(false);
  const test = await getById(id);
  const payload = isAdmin ? test : stripAnswers(test);
  await cache.set(cacheKey, payload, 60);
  return { payload, fromCache: false };
}

async function create(body) {
  const payload = pickTestPayload(body);
  const num = Number(payload.number || payload.title.match(/\d+/)?.[0] || 0);
  if (num > 0) {
    const existing = await repo.findByNumber(num);
    if (existing) throw new AppError("Այս համարով թեստ արդեն ավելացված է", 409);
  }
  const test = await repo.create(payload);
  await cache.del(TESTS_ALL_METADATA_KEY);
  await redis.incr("tests:version").catch(() => {});
  return test;
}

async function update(id, body) {
  const payload = pickTestPayload(body, { partial: true });
  const test = await repo.update(id, payload);
  if (!test) throw new AppError("Test not found", 404);
  await cache.del(TESTS_ALL_METADATA_KEY);
  await Promise.all([
    redis.incr("tests:version"),
    redis.del(`test:${id}:v1:public`),
    redis.del(`test:${id}:v1:admin`),
  ]).catch(() => {});
  return test;
}

async function remove(id) {
  return runInTransaction(async (t) => {
    const deleted = await repo.destroyCascade(id, t);
    if (!deleted) throw new AppError("Test not found", 404);
    await t.commit();
    await cache.del(TESTS_ALL_METADATA_KEY);
    await Promise.all([
      redis.incr("tests:version"),
      redis.del(`test:${id}:v1:public`),
      redis.del(`test:${id}:v1:admin`),
    ]).catch(() => {});
    return true;
  });
}

async function gradeAnswers(testId, answers) {
  const test = await getById(testId);
  const questions = test.questions || [];
  const given = answers && typeof answers === "object" ? answers : {};
  let correctCount = 0;
  let answeredCount = 0;
  const results = questions.map((q) => {
    const selected = given[q.id];
    const answered = Number.isInteger(selected);
    const correct = answered && selected === q.correctAnswerIndex - 1;
    if (answered) answeredCount += 1;
    if (correct) correctCount += 1;
    return {
      id: q.id,
      found: true,
      correct,
      ...(answered ? { correctAnswerIndex: q.correctAnswerIndex } : {}),
      explanation: answered ? q.explanation || "" : "",
    };
  });
  const total = questions.length;
  const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  return {
    results,
    correctCount,
    wrongCount: answeredCount - correctCount,
    score,
    passed: score >= PASS_THRESHOLD_PERCENT,
  };
}

async function saveResult(userId, data) {
  const { testId, groupId, score, correct_count, wrong_count, time_spent } = data;
  const valid =
    Number.isInteger(correct_count) && correct_count >= 0 &&
    Number.isInteger(wrong_count) && wrong_count >= 0 &&
    correct_count + wrong_count <= MAX_RESULT_QUESTIONS &&
    Number.isFinite(score) && score >= 0 && score <= 100 &&
    Number.isFinite(time_spent) && time_spent >= 0 && time_spent <= MAX_RESULT_SECONDS;
  if (!valid) throw new AppError("Invalid test result", 400);
  const status = score >= PASS_THRESHOLD_PERCENT ? "passed" : "failed";
  const result = await repo.createResult({
    userId,
    testId,
    groupId,
    score,
    correct_count,
    wrong_count,
    time_spent,
    status,
  });
  await cache.del(DASHBOARD_ANALYTICS_KEY).catch(() => {});
  return result;
}

async function recordAttemptStart(userId, testId) {
  if (!userId || !testId) return;
  await redis
    .set(`${ATTEMPT_KEY_PREFIX}${userId}:${testId}`, String(Date.now()), {
      NX: true,
      EX: MAX_RESULT_SECONDS,
    })
    .catch(() => {});
}

async function readAttemptDuration(userId, testId) {
  if (!userId || !testId) return 0;
  try {
    const raw = await redis.get(`${ATTEMPT_KEY_PREFIX}${userId}:${testId}`);
    const startedAt = Number(raw);
    if (!Number.isFinite(startedAt) || startedAt <= 0) return 0;
    return Math.min(MAX_RESULT_SECONDS, Math.max(0, Math.round((Date.now() - startedAt) / 1000)));
  } catch {
    return 0;
  }
}

async function freezeCheckResult(userId, testId, graded) {
  if (!userId || !testId || !graded) return;
  const time_spent = await readAttemptDuration(userId, testId);
  const snapshot = {
    score: graded.score,
    correct_count: graded.correctCount,
    wrong_count: graded.wrongCount,
    time_spent,
  };
  await redis
    .set(`${GRADED_KEY_PREFIX}${userId}:${testId}`, JSON.stringify(snapshot), {
      NX: true,
      EX: FROZEN_GRADE_TTL_SECONDS,
    })
    .catch(() => {});
}

async function consumeFrozenResult(userId, testId) {
  if (!userId || !testId) return null;
  const key = `${GRADED_KEY_PREFIX}${userId}:${testId}`;
  try {
    const raw = await redis.get(key);
    if (!raw) return null;
    await redis.del(key).catch(() => {});
    await redis.del(`${ATTEMPT_KEY_PREFIX}${userId}:${testId}`).catch(() => {});
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function consumeAttemptDuration(userId, testId) {
  const duration = await readAttemptDuration(userId, testId);
  await redis.del(`${ATTEMPT_KEY_PREFIX}${userId}:${testId}`).catch(() => {});
  return duration;
}

function getUserResults(userId) {
  if (!userId) return Promise.resolve([]);
  return repo.findUserResults(userId);
}

function deleteGroupResults(userId, groupId) {
  return repo.deleteGroupResults(userId, groupId);
}

module.exports = {
  listPaged,
  listMetadata,
  listMetadataCached,
  listAllMetadata,
  listAdmin,
  getById,
  getByIdCached,
  stripAnswers,
  gradeAnswers,
  create,
  update,
  remove,
  saveResult,
  recordAttemptStart,
  freezeCheckResult,
  consumeFrozenResult,
  consumeAttemptDuration,
  getUserResults,
  deleteGroupResults,
};
