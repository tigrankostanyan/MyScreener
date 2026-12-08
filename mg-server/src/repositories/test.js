const DB = require("../models");
const { Test, Question, File } = DB.models;
module.exports = {
  findAllPaged: async ({ limit, offset }) =>
    Test.findAll({
      limit,
      offset,
      order: [["number", "ASC"]],
      attributes: ["id", "title", "number", "updatedAt"],
      include: [
        {
          model: Question,
          as: "questions",
          where: { table_name: "tests" },
          attributes: ["id", "question"],
          separate: true,
          order: [
            ["number", "ASC"],
            ["id", "ASC"],
          ],
          limit: 10,
          include: [
            {
              model: File,
              as: "files",
              attributes: ["id"],
              separate: true,
              limit: 5,
            },
          ],
        },
      ],
    }),
  countAll: async () => Test.count(),
  findAllMetadata: async ({ limit, offset }) =>
    Test.findAll({
      limit,
      offset,
      attributes: [
        "id",
        "title",
        "number",
        "slug",
        [
          DB.Sequelize.literal(
            '(SELECT COUNT(*) FROM questions WHERE questions.row_id = tests.id AND questions.table_name = "tests")',
          ),
          "questionCount",
        ],
      ],
      order: [["number", "ASC"]],
    }),
  findAllMetadataAll: async () =>
    Test.findAll({
      attributes: [
        "id",
        "title",
        "number",
        "createdAt",
        "updatedAt",
        [
          DB.Sequelize.literal(
            '(SELECT COUNT(*) FROM questions WHERE questions.row_id = tests.id AND questions.table_name = "tests")',
          ),
          "questionCount",
        ],
      ],
      order: [["number", "ASC"]],
    }),
  findAllAdmin: async () =>
    Test.findAll({
      include: [
        {
          model: Question,
          as: "questions",
          where: { table_name: "tests" },
          required: false,
        },
      ],
      order: [
        ["number", "ASC"],
        [{ model: Question, as: "questions" }, "number", "ASC"],
        [{ model: Question, as: "questions" }, "id", "ASC"],
      ],
    }),
  findById: async (id) =>
    Test.findByPk(id, {
      attributes: ["id", "title", "number", "slug"],
      include: [
        {
          model: Question,
          as: "questions",
          where: { table_name: "tests" },
          required: false,
          attributes: [
            "id",
            "question",
            "options",
            "correctAnswerIndex",
            "number",
          ],
          include: [
            {
              model: File,
              as: "files",
              attributes: ["id", "name", "ext", "name_used"],
            },
          ],
        },
      ],
      order: [
        [{ model: Question, as: "questions" }, "number", "ASC"],
        [{ model: Question, as: "questions" }, "id", "ASC"],
      ],
    }),
  findByNumber: async (number) => Test.findOne({ where: { number } }),
  create: async (payload) => Test.create(payload),
  update: async (id, body) => {
    const test = await Test.findByPk(id);
    if (!test) return null;
    await test.update(body);
    return test;
  },
  destroyCascade: async (id, t) => {
    const questions = await Question.findAll({
      where: { row_id: id, table_name: "tests" },
      transaction: t,
    });
    if (questions.length) {
      const ids = questions.map((q) => q.id);
      await File.destroy({
        where: { row_id: ids, table_name: "questions" },
        individualHooks: true,
        transaction: t,
      });
      await Question.destroy({ where: { id: ids }, transaction: t });
    }
    return Test.destroy({ where: { id }, transaction: t });
  },
  createResult: async (payload) => DB.models.TestResult.create(payload),
  findUserResults: async (userId) =>
    DB.models.TestResult.findAll({ where: { userId }, order: [["createdAt", "DESC"]] }),
  deleteGroupResults: async (userId, groupId) =>
    DB.models.TestResult.destroy({ where: { userId, groupId } }),
};
