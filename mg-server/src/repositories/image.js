"use strict";
const DB = require("../models");
const { File } = DB.models;

module.exports = {
  findById: (id) => File.findOne({ where: { id } }),
  destroy: (file) => file.destroy(),
};
