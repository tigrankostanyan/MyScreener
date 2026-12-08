"use strict";
const { Op } = require("sequelize");

function getOAuthSession() {
  return require("../models").models.OAuthSession;
}

function invalidateAllForUser(userId, reason) {
  return getOAuthSession().invalidateAllForUser(userId, reason);
}

function getRecentlyInvalidatedHashes(userId) {
  return getOAuthSession().getRecentlyInvalidatedHashes(userId);
}

function createSession(payload) {
  return getOAuthSession().create(payload);
}

function findByTokenOrGrace(tokenHash, now = new Date()) {
  return getOAuthSession().findOne({
    where: {
      [Op.or]: [
        { sessionTokenHash: tokenHash },
        {
          previousTokenHash: tokenHash,
          previousValidUntil: { [Op.gt]: now },
        },
      ],
    },
  });
}

function hardDeleteByHash(tokenHash) {
  return getOAuthSession().destroy({
    where: {
      [Op.or]: [{ sessionTokenHash: tokenHash }, { previousTokenHash: tokenHash }],
    },
  });
}

function markInvalid(tokenHash, reason) {
  return getOAuthSession().update(
    {
      isValid: false,
      invalidatedAt: new Date(),
      invalidationReason: reason,
    },
    { where: { sessionTokenHash: tokenHash } },
  );
}

function cleanupOldSessions(dayMs = 24 * 60 * 60 * 1000) {
  return getOAuthSession().destroy({
    where: {
      [Op.or]: [
        { expiresAt: { [Op.lt]: new Date(Date.now() - dayMs) } },
        { isValid: false, invalidatedAt: { [Op.lt]: new Date(Date.now() - 30 * dayMs) } },
      ],
    },
  });
}

function touchActivity(tokenHash, now = new Date()) {
  return getOAuthSession().update(
    { lastUsedAt: now },
    { where: { sessionTokenHash: tokenHash, isValid: true } },
  );
}

function extendExpiry(tokenHash, expiresAt) {
  return getOAuthSession().update(
    { expiresAt },
    { where: { sessionTokenHash: tokenHash, isValid: true } },
  );
}

function rotateHashCAS(oldTokenHash, newHash, now, graceUntil, expiresAt) {
  return getOAuthSession().update(
    {
      sessionTokenHash: newHash,
      previousTokenHash: oldTokenHash,
      previousValidUntil: graceUntil,
      rotatedAt: now,
      lastUsedAt: now,
      expiresAt,
    },
    { where: { sessionTokenHash: oldTokenHash, isValid: true } },
  );
}

module.exports = {
  invalidateAllForUser,
  getRecentlyInvalidatedHashes,
  createSession,
  findByTokenOrGrace,
  hardDeleteByHash,
  markInvalid,
  cleanupOldSessions,
  touchActivity,
  extendExpiry,
  rotateHashCAS,
};
