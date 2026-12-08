const DB = require("../models");
const { bulkUpdateOrder } = require("../utils/reorder");
const { AdminMenuItem } = DB.models;

module.exports = {
  findAll: async () =>
    AdminMenuItem.findAll({
      order: [["sortControl", "ASC"]],
    }),

  findMaxSortControl: async () => {
    const row = await AdminMenuItem.findOne({
      attributes: [
        [DB.Sequelize.fn("MAX", DB.Sequelize.col("sortControl")), "max"],
      ],
      raw: true,
    });
    return row && typeof row.max === "number" ? row.max : 0;
  },

  findAllIds: async () => AdminMenuItem.findAll({ attributes: ["id"] }),

  reorder: (ids, t) => bulkUpdateOrder(AdminMenuItem, "sortControl", ids, t),

  create: async (payload) => AdminMenuItem.create(payload),

  bulkCreate: async (items) => AdminMenuItem.bulkCreate(items),
};