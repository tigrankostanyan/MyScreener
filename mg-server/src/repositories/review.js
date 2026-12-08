"use strict";
const DB = require("../models");
const { Review } = DB.models;

module.exports = {
  findByUserId: (userId) => Review.findOne({ where: { user_id: userId } }),
  findById: (id) => Review.findByPk(id),
  create: (payload) => Review.create(payload),
  update: (review, payload) => review.update(payload),
  count: () => Review.count(),
  findAllWithUsers: ({ limit, offset } = {}) =>
    Review.findAll({
      limit,
      offset,
      include: [
        {
          association: "user",
          attributes: ["id", "name", "avatar"],
          required: false,
          include: [
            {
              association: "files",
              attributes: ["id", "name", "ext", "name_used"],
              required: false,
            },
          ],
        },
      ],
      order: [["id", "DESC"]],
    }),
};
