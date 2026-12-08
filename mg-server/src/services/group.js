const cache = require("../utils/cache");
const redis = require("../utils/redisClient");
const AppError = require("../utils/appError");
const dbCon = require("../utils/db");
const repo = require("../repositories/group");
const { normalizeReorderIds } = require("../utils/reorder");
const {
  rollbackQuietly,
  runInTransaction,
} = require("../utils/transaction");
const {
  GROUPS_PAGE_PREFIX,
  GROUPS_ALL_METADATA_KEY,
} = require("../constants/cache");

const STUDENT_QUESTION_FIELDS = [
  "id",
  "number",
  "question",
  "options",
  "image",
  "files",
];

function pickFields(data, fields) {
  const picked = {};
  for (const field of fields) {
    if (data[field] !== undefined) picked[field] = data[field];
  }
  return picked;
}

function stripQuestionFields(question, isStudent) {
  const data = question.get({ plain: true });
  if (!isStudent) return data;
  return pickFields(data, STUDENT_QUESTION_FIELDS);
}
async function listPaged(page = 1, limit = 20) {
  const key = `${GROUPS_PAGE_PREFIX}:v2:page=${page}:limit=${limit}`;
  const cached = await cache.get(key);
  if (cached && cached.groups && typeof cached.total === "number") {
    return { ...cached, fromCache: true };
  }
  const offset = (page - 1) * limit;
  const { count, rows } = await repo.findAndCountAllPaged({ limit, offset });
  const groups = rows.map((r) => {
    const plain = r.get({ plain: true });
    return {
      ...plain,
      questionCount: parseInt(plain.questionCount || 0, 10),
    };
  });
  const result = { groups, total: count };
  if (groups.length > 0) await cache.set(key, result, 20); // Short TTL; never cache empty pages
  return { ...result, fromCache: false };
}
async function listAdmin() {
  return repo.findAllAdmin();
}
async function listAllMetadata() {
  const key = GROUPS_ALL_METADATA_KEY;
  const cached = await cache.get(key);
  if (cached) return cached;
  const rows = await repo.findAllMetadataAll();
  const groups = rows.map((r) => {
    const plain = r.get({ plain: true });
    return {
      id: plain.id,
      title: plain.title,
      number: plain.number,
      sortControl: plain.sortControl,
      slug: plain.slug,
      text: plain.text,
      createdAt: plain.createdAt,
      updatedAt: plain.updatedAt,
      questionCount: parseInt(plain.questionCount || 0, 10),
    };
  });
  await cache.set(key, groups, 3600);
  return groups;
}
async function getById(id) {
  const group = await repo.findById(id);
  if (!group) throw new AppError("Group not found", 404);
  return group;
}
// Public-facing view: answers must never leave the server for non-admins.
function stripAnswers(group) {
  if (!group || !Array.isArray(group.questions)) return group;
  const base = typeof group.get === "function" ? group.get({ plain: true }) : group;
  return {
    ...base,
    questions: group.questions.map((q) => {
      const data = typeof q.get === "function" ? q.get({ plain: true }) : q;
      return pickFields(data, STUDENT_QUESTION_FIELDS);
    }),
  };
}
async function getQuestions(groupId, page = 1, limit = 20, isStudent = true) {
  const offset = (page - 1) * limit;
  const { count, rows } = await repo.findQuestionsPaged({
    groupId,
    limit,
    offset,
  });
  return {
    total: count,
    questions: rows.map((q) => stripQuestionFields(q, isStudent)),
  };
}
async function checkAnswers(groupId, answers) {
  const entries = Object.entries(answers || {})
    .map(([id, selected]) => ({ id: Number(id), selected: Number(selected) }))
    .filter((e) => Number.isFinite(e.id) && Number.isFinite(e.selected));
  if (!entries.length) return { results: [] };
  const ids = entries.map((e) => e.id);
  const rows = await repo.findQuestionsByIds(groupId, ids);
  const byId = new Map(rows.map((r) => [r.id, r.get({ plain: true })]));
  const results = entries.map(({ id, selected }) => {
    const question = byId.get(id);
    if (!question) return { id, found: false };
    return {
      id,
      found: true,
      correct: selected === question.correctAnswerIndex - 1,
      correctAnswerIndex: question.correctAnswerIndex,
      explanation: question.explanation || "",
    };
  });
  return { results };
}
const MAX_GROUP_ATTEMPT_SECONDS = 4 * 60 * 60;
const GROUP_ATTEMPT_PREFIX = "group-attempt:";
const MAX_PROGRESS_ENTRIES = 500;

function pickGroupPayload(body = {}, { partial = false } = {}) {
  const payload = {};
  if (body.title !== undefined) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title || title.length > 255) {
      throw new AppError("Invalid group title", 400);
    }
    payload.title = title;
  } else if (!partial) {
    throw new AppError("Group title is required", 400);
  }
  if (body.number !== undefined) {
    const num = Number(body.number);
    if (!Number.isInteger(num) || num < 0) {
      throw new AppError("Invalid group number", 400);
    }
    payload.number = num;
  }
  if (body.slug !== undefined) {
    if (typeof body.slug !== "string" || body.slug.length > 255) {
      throw new AppError("Invalid group slug", 400);
    }
    payload.slug = body.slug.trim();
  }
  if (body.text !== undefined) {
    if (body.text !== null && (typeof body.text !== "string" || body.text.length > 5000)) {
      throw new AppError("Invalid group text", 400);
    }
    payload.text = body.text === null ? null : body.text.trim();
  }
  return payload;
}

async function create(body) {
  const payload = pickGroupPayload(body);
  const maxSort = await repo.findMaxSortControl();
  const group = await repo.create({ ...payload, sortControl: maxSort + 1 });
  await cache.del(GROUPS_ALL_METADATA_KEY);
  return group;
}
async function update(id, body) {
  const payload = pickGroupPayload(body, { partial: true });
  const group = await repo.update(id, payload);
  if (!group) throw new AppError("Group not found", 404);
  await cache.del(GROUPS_ALL_METADATA_KEY);
  return group;
}
async function reorder(groupIds) {
  const ids = await normalizeReorderIds(groupIds, () => repo.findAllIds(), {
    empty: "groupIds must be a non-empty array",
    invalid: "Invalid group id in groupIds",
    duplicate: "groupIds must not contain duplicates",
    coverage: "groupIds must cover every existing group",
  });
  const t = await dbCon.con.transaction();
  try {
    await repo.reorder(ids, t);
    await t.commit();
    await cache.del(GROUPS_ALL_METADATA_KEY);
  } catch {
    await rollbackQuietly(t);
    throw new AppError("Reorder failed", 500);
  }
}
async function remove(id) {
  return runInTransaction(async (t) => {
    const deleted = await repo.destroyCascade(id, t);
    if (!deleted) throw new AppError("Group not found", 404);
    await t.commit();
    await cache.del(GROUPS_ALL_METADATA_KEY);
    return true;
  });
}
async function getProgress(userId, groupId) {
  const progress = await repo.findProgress(userId, groupId);
  return progress ? progress.answers : {};
}
async function saveProgress(userId, groupId, answers) {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
    throw new AppError("Invalid answers payload", 400);
  }
  const entries = Object.entries(answers);
  if (entries.length > MAX_PROGRESS_ENTRIES) {
    throw new AppError("Too many progress entries", 400);
  }
  const sanitized = {};
  for (const [key, value] of entries) {
    if (!/^[1-9]\d*$/.test(key) || !Number.isInteger(value) || value < 0 || value > 20) {
      throw new AppError("Invalid answers payload", 400);
    }
    sanitized[key] = value;
  }
  await repo.upsertProgress(userId, groupId, sanitized);
}
async function recordAttemptStart(userId, groupId) {
  if (!userId || !groupId) return;
  await redis
    .set(`${GROUP_ATTEMPT_PREFIX}${userId}:${groupId}`, String(Date.now()), {
      NX: true,
      EX: MAX_GROUP_ATTEMPT_SECONDS,
    })
    .catch(() => {});
}
async function consumeAttemptDuration(userId, groupId) {
  if (!userId || !groupId) return 0;
  const key = `${GROUP_ATTEMPT_PREFIX}${userId}:${groupId}`;
  try {
    const raw = await redis.get(key);
    await redis.del(key).catch(() => {});
    const startedAt = Number(raw);
    if (!Number.isFinite(startedAt) || startedAt <= 0) return 0;
    return Math.min(MAX_GROUP_ATTEMPT_SECONDS, Math.max(0, Math.round((Date.now() - startedAt) / 1000)));
  } catch {
    return 0;
  }
}
async function gradeGroupSubmission(groupId, answers) {
  if (!groupId || !answers || typeof answers !== "object") {
    throw new AppError("groupId and answers are required", 400);
  }
  const [{ results }, totalQuestions] = await Promise.all([
    checkAnswers(groupId, answers),
    repo.countQuestionsByGroup(groupId),
  ]);
  const validResults = results.filter((r) => r.found);
  const correctCount = validResults.filter((r) => r.correct).length;
  const wrongCount = validResults.length - correctCount;
  const denominator = totalQuestions > 0 ? totalQuestions : validResults.length;
  const score = denominator > 0 ? Math.round((correctCount / denominator) * 100) : 0;
  return {
    score,
    correct_count: correctCount,
    wrong_count: wrongCount,
    status: score >= 80 ? "passed" : "failed",
  };
}
module.exports = {
  listPaged,
  listAdmin,
  listAllMetadata,
  getById,
  stripAnswers,
  create,
  update,
  reorder,
  remove,
  getQuestions,
  checkAnswers,
  getProgress,
  saveProgress,
  recordAttemptStart,
  consumeAttemptDuration,
  gradeGroupSubmission,
};
