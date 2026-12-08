"use strict";
const DB = require("../models");
const { bulkUpdateOrder } = require("../utils/reorder");
const {
  User,
  File,
  StudentGroup,
  OAuthSession,
  RefreshToken,
  TestResult,
  GroupProgress,
  Review,
} = DB.models;
const { Op } = DB.Sequelize;

const userIncludes = [
  { model: File, as: "files" },
  { model: StudentGroup, as: "studentGroup" },
];

module.exports = {
  findAll: ({ where = {}, order = [], limit } = {}) =>
    User.findAll({ where, order, include: userIncludes, ...(limit ? { limit } : {}) }),
  findAndCountAll: (options) => User.findAndCountAll(options),
  count: (options) => User.count(options),
  findById: (id) => User.findByPk(id, { include: userIncludes }),
  findByEmail: (email) => User.findOne({ where: { email } }),
  save: (user) => user.save(),
  findAvatarFileForUser: (userId) =>
    File.findOne({ where: { row_id: userId, name_used: "user_img" } }),
  destroyFileById: (id) => File.destroy({ where: { id }, individualHooks: true }),
  findAllIds: () =>
    User.findAll({ attributes: ["id"], where: { role: { [Op.notIn]: ["admin"] } } }),
  reorder: (ids, t) => bulkUpdateOrder(User, "sortControl", ids, t),
  findWithDeletedByIds: (ids) =>
    User.scope("withDeleted").findAll({ where: { id: ids }, attributes: ["id", "role"] }),
  findActiveSessionsForUsers: (userIds) =>
    OAuthSession.findAll({
      where: { userId: userIds },
      attributes: ["sessionTokenHash", "previousTokenHash"],
    }),
  hardDeleteCascade: async (targetIds, t) => {
    await OAuthSession.destroy({ where: { userId: targetIds }, transaction: t });
    await RefreshToken.destroy({ where: { userId: targetIds }, transaction: t });
    await TestResult.destroy({ where: { userId: targetIds }, transaction: t });
    await GroupProgress.destroy({ where: { userId: targetIds }, transaction: t });
    await Review.destroy({ where: { user_id: targetIds }, transaction: t });
    await File.destroy({
      where: { row_id: targetIds, name_used: "user_img" },
      individualHooks: true,
      transaction: t,
    });
    await User.scope("withDeleted").destroy({ where: { id: targetIds }, transaction: t });
  },
  resetUserTestResults: (userId) =>
    TestResult.destroy({ where: { userId, testId: { [Op.not]: null } } }),
  resetUserGroupResults: (userId) =>
    Promise.all([
      TestResult.destroy({ where: { userId, groupId: { [Op.not]: null } } }),
      GroupProgress.destroy({ where: { userId } }),
    ]),
};
