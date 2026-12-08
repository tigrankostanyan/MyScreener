"use strict";
const DB = require("../models");
const { Op } = DB.Sequelize;
const { User, StudentGroup, File } = DB.models;

const AUTH_USER_INCLUDE = [
  { model: StudentGroup, as: "studentGroup" },
  { model: File, as: "files" },
];

function findByEmail(email, withRelations = false) {
  return User.findOne({
    where: { email },
    ...(withRelations ? { include: AUTH_USER_INCLUDE } : {}),
  });
}

function findByGoogleId(googleId, withRelations = false) {
  return User.findOne({
    where: { googleId },
    ...(withRelations ? { include: AUTH_USER_INCLUDE } : {}),
  });
}

function findDeletedByEmailOrGoogleId(email, googleId) {
  return User.unscoped().findOne({
    where: {
      deleted: true,
      [Op.or]: [{ email }, { googleId }],
    },
    attributes: ["id", "deleted"],
  });
}

function findById(id, options = {}) {
  return User.findByPk(id, options);
}

function findByIdWithRelations(id) {
  return User.findByPk(id, { include: AUTH_USER_INCLUDE });
}

function findByResetToken(hashedToken) {
  return User.findOne({
    where: {
      passwordResetToken: hashedToken,
      passwordResetExpires: { [Op.gt]: Date.now() },
    },
  });
}

function createUser(payload) {
  return User.create(payload);
}

function updateById(id, values) {
  return User.update(values, { where: { id } });
}

function saveUser(user, options) {
  return user.save(options);
}

module.exports = {
  findByEmail,
  findByGoogleId,
  findDeletedByEmailOrGoogleId,
  findById,
  findByIdWithRelations,
  findByResetToken,
  createUser,
  updateById,
  saveUser,
};
