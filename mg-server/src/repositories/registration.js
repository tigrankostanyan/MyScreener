"use strict";
const DB = require("../models");
const { Registration } = DB.models;

module.exports = {
  create: (payload) => Registration.create(payload),
  findAll: (limit = 50) => Registration.findAll({ order: [["id", "DESC"]], limit }),
  findById: (id) => Registration.findByPk(id),
  save: (record) => record.save(),
  destroy: (record) => record.destroy(),
};
