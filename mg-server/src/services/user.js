"use strict";
const { Op } = require("sequelize");
const { USERS_ALL_KEY, USERS_TTL, MAX_ALL_USERS } = require("../constants/cache");
const cache = require("../utils/cache");
const AppError = require("../utils/appError");
const dbCon = require("../utils/db");
const Files = require("./storage/fileStorage");
const { revokeAllUserSessions } = require("../lib/session");
const { notifyAdminForceLogout } = require("../lib/sse");
const { rollbackQuietly } = require("../utils/transaction");
const { throwIfUploadFailed } = require("../utils/upload");
const { filterUserBody } = require("../utils/fieldFilter");
const { escapeLike } = require("../utils/sqlEscape");
const { defaultPaymentExpiry } = require("../utils/studentAccess");
const repo = require("../repositories/user");

async function invalidateUsersCache() {
  await Promise.all([
    cache.del(USERS_ALL_KEY),
    cache.del(`${USERS_ALL_KEY}:ex=admin`),
  ]).catch(() => {});
}

async function getAll({ excludeRoles = [] } = {}) {
  const suffix = excludeRoles.length ? `:ex=${[...excludeRoles].sort().join(",")}` : "";
  const cacheKey = `${USERS_ALL_KEY}${suffix}`;
  const cached = await cache.get(cacheKey);
  if (cached) return { users: cached, fromCache: true };

  const where = excludeRoles.length ? { role: { [Op.notIn]: excludeRoles } } : {};
  const users = await repo.findAll({
    where,
    order: [["sortControl", "ASC"], ["id", "ASC"]],
    limit: MAX_ALL_USERS,
  });
  await cache.set(cacheKey, users, USERS_TTL);
  return { users, fromCache: false };
}

async function listPaged(page = 1, limit = 20, search = "", role = "all", excludeId = null) {
  const where = {};
  if (excludeId) where.id = { [Op.ne]: excludeId };
  if (role !== "all") where.role = role;
  if (search) {
    const safeSearch = escapeLike(search);
    where[Op.or] = [
      { name: { [Op.like]: `%${safeSearch}%` } },
      { email: { [Op.like]: `%${safeSearch}%` } },
    ];
  }
  const { count, rows } = await repo.findAndCountAll({
    where,
    limit,
    offset: (page - 1) * limit,
    order: [["createdAt", "DESC"]],
    attributes: ["id", "name", "email", "role", "isPaid", "paymentExpiresAt", "groupId", "createdAt"],
  });
  return { users: rows, total: count };
}

function countByRole(role) {
  return repo.count({ where: { role } });
}

async function assertUniqueEmail(email, currentEmail) {
  if (!email || email === currentEmail) return;
  const existing = await repo.findByEmail(email);
  if (existing) throw new AppError("Այս էլ․ հասցեն արդեն գրանցված է համակարգում։", 400);
}

async function replaceAvatarIfProvided(user, files) {
  if (!files?.user_img) return;
  const img = await new Files(user, files.user_img).replace("user_img");
  throwIfUploadFailed(img);
  await user.createFile(img.table);
}

async function updateUser(id, body, files) {
  const user = await repo.findById(id);
  if (!user) throw new AppError("User not found.", 404);
  if (user.role === "admin") {
    throw new AppError("Cannot modify admin accounts.", 403);
  }
  if (body.role !== undefined && !["user", "student"].includes(body.role)) {
    throw new AppError("Invalid role.", 400);
  }
  await assertUniqueEmail(body.email, user.email);

  const previousRole = user.role;
  const previousIsPaid = Boolean(user.isPaid);
  const safeBody = filterUserBody(body, true);
  delete safeBody.has_paid;
  Object.assign(user, safeBody);

  const paidFlag = body.isPaid !== undefined ? body.isPaid : body.has_paid;
  if (paidFlag === true || paidFlag === "true") {
    user.isPaid = true;
    if (user.role === "user") user.role = "student";
    if (!body.paymentExpiresAt) user.paymentExpiresAt = defaultPaymentExpiry();
  } else if (paidFlag === false || paidFlag === "false") {
    user.isPaid = false;
    if (user.role !== "student") user.paymentExpiresAt = null;
  }

  if (body.role === "student" && previousRole !== "student") {
    if (!user.paymentExpiresAt || new Date(user.paymentExpiresAt).getTime() <= Date.now()) {
      user.paymentExpiresAt = defaultPaymentExpiry();
    }
  } else if (body.role === "user") {
    user.isPaid = false;
    user.paymentExpiresAt = null;
  }

  await repo.save(user);
  await replaceAvatarIfProvided(user, files);
  if (user.role !== previousRole || (previousIsPaid && !user.isPaid)) {
    await revokeAllUserSessions(user.id, "admin_action").catch(() => {});
    notifyAdminForceLogout(user.id);
  }
  await invalidateUsersCache();
  return user;
}

const SHORT_PROFILE_FIELDS = [
  "address",
  "experience",
  "specialization",
  "certificates",
  "education",
];

function validateAndSanitizeMeFields(safeBody) {
  if (safeBody.name !== undefined) {
    const name = typeof safeBody.name === "string" ? safeBody.name.trim() : "";
    if (!name || name.length > 120) {
      throw new AppError("Անունը պետք է լինի 1-ից 120 նիշ։", 400);
    }
    safeBody.name = name;
  }
  if (safeBody.age !== undefined && safeBody.age !== null && safeBody.age !== "") {
    const age = Number(safeBody.age);
    if (!Number.isInteger(age) || age < 14 || age > 120) {
      throw new AppError("Անվավեր տարիք։", 400);
    }
    safeBody.age = age;
  }
  if (safeBody.biography !== undefined && safeBody.biography !== null) {
    if (typeof safeBody.biography !== "string" || safeBody.biography.length > 2000) {
      throw new AppError("Կենսագրությունը չափազանց երկար է։", 400);
    }
    safeBody.biography = safeBody.biography.trim();
  }
  for (const field of SHORT_PROFILE_FIELDS) {
    if (safeBody[field] !== undefined && safeBody[field] !== null) {
      if (typeof safeBody[field] !== "string" || safeBody[field].length > 500) {
        throw new AppError("Դաշտի արժեքը չափազանց երկար է։", 400);
      }
      safeBody[field] = safeBody[field].trim();
    }
  }
}

async function updateMe(currentUserId, body = {}, files) {
  const user = await repo.findById(currentUserId);
  if (!user) throw new AppError("User not found.", 404);

  let emailChanged = false;
  if (body.email !== undefined) {
    const nextEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (nextEmail && nextEmail !== String(user.email || "").toLowerCase()) {
      if (!body.passwordCurrent || !(await user.correctPassword(String(body.passwordCurrent)))) {
        throw new AppError("Current password is required to change email.", 401);
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail) || nextEmail.length > 254) {
        throw new AppError("Invalid email address.", 400);
      }
      await assertUniqueEmail(nextEmail, user.email);
      user.email = nextEmail;
      emailChanged = true;
    }
  }

  const safeBody = filterUserBody(body, false);
  validateAndSanitizeMeFields(safeBody);
  Object.assign(user, safeBody);
  await repo.save(user);
  await replaceAvatarIfProvided(user, files);
  if (emailChanged) {
    await revokeAllUserSessions(user.id, "password_changed").catch(() => {});
  }
  await invalidateUsersCache();
  return user;
}

async function reorder(userIds) {
  if (!Array.isArray(userIds) || userIds.length === 0) {
    throw new AppError("userIds must be a non-empty array", 400);
  }
  const ids = userIds.map(Number);
  if (ids.some((id) => !Number.isInteger(id) || id < 1)) {
    throw new AppError("Invalid user id in userIds", 400);
  }
  if (new Set(ids).size !== ids.length) {
    throw new AppError("userIds must not contain duplicates", 400);
  }
  const existing = await repo.findAllIds();
  const existingIds = new Set(existing.map((r) => r.id));
  if (ids.some((id) => !existingIds.has(id))) {
    throw new AppError("userIds contains unknown user id", 400);
  }
  const sentSet = new Set(ids);
  const finalIds = [...ids, ...existing.map((r) => r.id).filter((id) => !sentSet.has(id))];

  const t = await dbCon.con.transaction();
  try {
    await repo.reorder(finalIds, t);
    await t.commit();
    await invalidateUsersCache();
  } catch {
    await rollbackQuietly(t);
    throw new AppError("Reorder failed", 500);
  }
}

async function hardDeleteUsers(rawIds, { requireAllFound = false } = {}) {
  const uniqueIds = [
    ...new Set(rawIds.map(Number).filter((id) => Number.isInteger(id) && id > 0)),
  ];
  if (uniqueIds.length === 0) {
    throw new AppError("Անհրաժեշտ է ընտրել առնվազն մեկ օգտվող։", 400);
  }
  const users = await repo.findWithDeletedByIds(uniqueIds);
  if (requireAllFound && users.length === 0) throw new AppError("User not found.", 404);
  if (users.length === 0) return { deletedIds: [], deletedCount: 0 };
  if (users.some((u) => u.role === "admin")) {
    throw new AppError("Ադմինիստրատորի հաշիվը հնարավոր չէ հեռացնել։", 403);
  }

  const targetIds = users.map((u) => u.id);

  const t = await dbCon.con.transaction();
  try {
    await repo.hardDeleteCascade(targetIds, t);
    await t.commit();
  } catch (err) {
    await rollbackQuietly(t);
    throw err;
  }

  for (const uid of targetIds) notifyAdminForceLogout(uid);
  await invalidateUsersCache();
  return { deletedIds: targetIds, deletedCount: targetIds.length };
}

async function deleteUser(id) {
  await hardDeleteUsers([id], { requireAllFound: true });
  return true;
}

async function bulkDeleteUsers(userIds) {
  if (!Array.isArray(userIds) || userIds.length === 0) {
    throw new AppError("userIds must be a non-empty array", 400);
  }
  return hardDeleteUsers(userIds);
}

async function deleteAvatar(currentUserId) {
  const user = await repo.findById(currentUserId);
  if (!user) throw new AppError("User not found.", 404);
  const file = await repo.findAvatarFileForUser(user.id);
  if (!file) throw new AppError("Avatar not found.", 404);
  await repo.destroyFileById(file.id);
  await invalidateUsersCache();
  return user;
}

function resetTests(userId) {
  return repo.resetUserTestResults(userId);
}

function resetGroups(userId) {
  return repo.resetUserGroupResults(userId);
}

module.exports = {
  getAll,
  listPaged,
  countByRole,
  updateUser,
  updateMe,
  deleteUser,
  bulkDeleteUsers,
  reorder,
  deleteAvatar,
  resetTests,
  resetGroups,
};
