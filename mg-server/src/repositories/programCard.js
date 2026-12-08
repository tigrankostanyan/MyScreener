"use strict";
const DB = require("../models");
const { ProgramCard } = DB.models;

module.exports = {
  findAllOrdered: () => ProgramCard.findAll({ order: [["sortControl", "ASC"], ["id", "ASC"]] }),
  findById: (id) => ProgramCard.findByPk(id),
  maxSortControl: () => ProgramCard.max("sortControl"),
  create: (payload) => ProgramCard.create(payload),
  update: (card, payload) => card.update(payload),
  destroy: (card) => card.destroy(),
};
