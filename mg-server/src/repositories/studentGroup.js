const DB = require("../models");
const { StudentGroup, User } = DB.models;
const { bulkUpdateOrder } = require("../utils/reorder");

const studentCountQueryOptions = {
  order: [
    ["sortControl", "ASC"],
    ["id", "ASC"],
  ],
  attributes: {
    include: [[DB.Sequelize.fn("COUNT", DB.Sequelize.col("students.id")), "studentCount"]],
  },
  include: [
    {
      model: User,
      as: "students",
      attributes: [],
      required: false,
      where: { deleted: false },
    },
  ],
  group: ["student_groups.id"],
  subQuery: false,
};

module.exports = {
  countAll: async () => StudentGroup.count(),
  findAllPaged: async ({ limit, offset }) =>
    StudentGroup.findAll({
      ...studentCountQueryOptions,
      limit,
      offset,
    }),
  findAll: async () => StudentGroup.findAll(studentCountQueryOptions),
  findMaxSortControl: async () => {
    const row = await StudentGroup.findOne({
      attributes: [
        [DB.Sequelize.fn("MAX", DB.Sequelize.col("sortControl")), "max"],
      ],
      raw: true,
    });
    return row && typeof row.max === "number" ? row.max : 0;
  },
  findAllIds: async () => StudentGroup.findAll({ attributes: ["id"] }),
  reorder: (ids, t) => bulkUpdateOrder(StudentGroup, "sortControl", ids, t),
  findById: async (id) =>
    StudentGroup.findByPk(id, {
      attributes: [
        "id",
        "title",
        "grantStudentAccess",
        "activeFrom",
        "activeUntil",
        "date",
      ],
    }),
  create: async (payload) => StudentGroup.create(payload),
  findByTitle: async (title, excludeId) => {
    const where = {
      [DB.Sequelize.Op.and]: [
        DB.Sequelize.where(
          DB.Sequelize.fn("LOWER", DB.Sequelize.col("title")),
          title.trim().toLowerCase(),
        ),
      ],
    };
    if (excludeId) where[DB.Sequelize.Op.and].push({ id: { [DB.Sequelize.Op.ne]: excludeId } });
    return StudentGroup.findOne({ where });
  },
  update: async (id, body) => {
    const group = await StudentGroup.findByPk(id);
    if (!group) return null;
    await group.update(body);
    return group;
  },
  remove: async (id, transaction) =>
    StudentGroup.destroy({ where: { id }, ...(transaction ? { transaction } : {}) }),
  findStudents: async (groupId) =>
    User.findAll({
      where: { role: "student", groupId, deleted: false },
      attributes: ["id", "name", "email", "phone"],
    }),
  findAllStudents: async () =>
    User.findAll({
      where: { role: "student", deleted: false },
      attributes: ["id", "name", "email", "phone", "groupId"],
      order: [["name", "ASC"]],
    }),
  replaceStudents: async (groupId, studentIds) => {
    const t = await DB.con.transaction();
    try {
      await User.update(
        { groupId: null },
        { where: { groupId, deleted: false }, transaction: t },
      );
      if (studentIds.length) {
        await User.update(
          { groupId },
          {
            where: { id: studentIds, role: "student", deleted: false },
            transaction: t,
          },
        );
      }
      await t.commit();
      return true;
    } catch (e) {
      await t.rollback();
      throw e;
    }
  },
  backfillStudentPaymentExpiry: async (groupId, expiresAt) =>
    User.update(
      { paymentExpiresAt: expiresAt },
      { where: { groupId, role: "student", deleted: false, paymentExpiresAt: null } },
    ),
};
